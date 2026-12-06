"use client";

import {
    addStoreCartItem,
    clearStoreCart,
    getStoreCart,
    removeStoreCartItem,
    updateStoreCartItem,
    type CartItemInput,
    type StoreCart,
    type StoreCartItem,
} from "@/app/(store)/cart/_actions";
import { useProfileUser } from "@/hooks/useProfileUser";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    startTransition,
    type ReactNode,
} from "react";

const GUEST_CART_KEY = "spark-guest-cart-v1";
const CART_SYNC_PLAN_KEY = "spark-cart-sync-plan-v1";

type CartSyncPlanItem = {
    variantId: string;
    baseQuantity: number;
    targetQuantity: number;
};

type CartContextValue = {
    items: StoreCartItem[];
    subtotal: number;
    itemCount: number;
    isLoading: boolean;
    isMutating: boolean;
    error: string;
    addItem: (item: CartItemInput) => Promise<void>;
    updateQuantity: (itemId: string, quantity: number) => Promise<void>;
    removeItem: (itemId: string) => Promise<void>;
    clearCart: () => Promise<void>;
    retry: () => void;
    clearError: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isCartItem(value: unknown): value is StoreCartItem {
    if (!isRecord(value) || !isRecord(value.variant)) return false;

    const variant = value.variant;
    if (!isRecord(variant.product) || !Array.isArray(variant.options)) {
        return false;
    }

    return (
        typeof value.id === "string" &&
        typeof value.variantId === "string" &&
        typeof value.quantity === "number" &&
        Number.isInteger(value.quantity) &&
        value.quantity > 0 &&
        (typeof value.image === "string" || value.image === null) &&
        typeof variant.id === "string" &&
        typeof variant.sku === "string" &&
        typeof variant.price === "number" &&
        (typeof variant.compareAtPrice === "number" ||
            variant.compareAtPrice === null) &&
        typeof variant.stockQuantity === "number" &&
        typeof variant.product.id === "string" &&
        typeof variant.product.name === "string" &&
        typeof variant.product.slug === "string" &&
        variant.options.every(
            (option) =>
                isRecord(option) &&
                typeof option.name === "string" &&
                typeof option.value === "string",
        )
    );
}

function readGuestCart(): StoreCartItem[] {
    const stored = window.localStorage.getItem(GUEST_CART_KEY);
    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isCartItem)) {
        throw new Error("Saved cart data is invalid. Clear it and try again.");
    }

    return parsed;
}

function writeGuestCart(items: StoreCartItem[]): void {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

function readSyncPlan(): CartSyncPlanItem[] | null {
    const stored = window.localStorage.getItem(CART_SYNC_PLAN_KEY);
    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);
    if (
        !Array.isArray(parsed) ||
        !parsed.every(
            (item) =>
                isRecord(item) &&
                typeof item.variantId === "string" &&
                typeof item.baseQuantity === "number" &&
                Number.isInteger(item.baseQuantity) &&
                item.baseQuantity >= 0 &&
                typeof item.targetQuantity === "number" &&
                Number.isInteger(item.targetQuantity) &&
                item.targetQuantity >= 0,
        )
    ) {
        throw new Error("Saved cart sync data is invalid. Please try again.");
    }

    return parsed;
}

function writeSyncPlan(plan: CartSyncPlanItem[]): void {
    window.localStorage.setItem(CART_SYNC_PLAN_KEY, JSON.stringify(plan));
}

function updateSyncPlan(
    variantId: string,
    guestQuantity: number | null,
): void {
    const plan = readSyncPlan();
    if (!plan) return;

    writeSyncPlan(
        plan.map((item) =>
            item.variantId === variantId
                ? {
                      ...item,
                      targetQuantity:
                          item.baseQuantity + (guestQuantity ?? 0),
                  }
                : item,
        ),
    );
}

function getGuestSubtotal(items: StoreCartItem[]): number {
    return items.reduce(
        (total, item) => total + item.variant.price * item.quantity,
        0,
    );
}

function toGuestCart(items: StoreCartItem[]): StoreCart {
    return { items, subtotal: getGuestSubtotal(items) };
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "Unable to update your cart.";
}

export function CartProvider({ children }: { children: ReactNode }) {
    const { user, isLoading: isUserLoading } = useProfileUser();
    const [cart, setCart] = useState<StoreCart>({ items: [], subtotal: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [isMutating, setIsMutating] = useState(false);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        if (isUserLoading) return;

        let isCurrentRequest = true;

        async function initializeCart() {
            setIsLoading(true);
            setError("");

            try {
                if (!user) {
                    const items = readGuestCart();
                    if (!isCurrentRequest) return;
                    setCart(toGuestCart(items));
                    return;
                }

                const localItems = readGuestCart();
                if (localItems.length > 0) {
                    setCart(toGuestCart(localItems));
                }

                let remoteCart = await getStoreCart();
                if (!isCurrentRequest) return;

                let plan = readSyncPlan() ?? [];
                const currentQuantities = new Map(
                    remoteCart.items.map((item) => [
                        item.variantId,
                        item.quantity,
                    ]),
                );
                const localQuantities = new Map(
                    localItems.map((item) => [
                        item.variantId,
                        item.quantity,
                    ]),
                );
                plan = plan.map((plannedItem) => ({
                    ...plannedItem,
                    targetQuantity:
                        plannedItem.baseQuantity +
                        (localQuantities.get(plannedItem.variantId) ?? 0),
                }));
                for (const localItem of localItems) {
                    if (
                        plan.some(
                            (plannedItem) =>
                                plannedItem.variantId === localItem.variantId,
                        )
                    ) {
                        continue;
                    }
                    const baseQuantity =
                        currentQuantities.get(localItem.variantId) ?? 0;
                    plan.push({
                        variantId: localItem.variantId,
                        baseQuantity,
                        targetQuantity: baseQuantity + localItem.quantity,
                    });
                }

                if (plan.length > 0) {
                    writeSyncPlan(plan);
                    for (const plannedItem of plan) {
                        const existingItem = remoteCart.items.find(
                            (item) =>
                                item.variantId === plannedItem.variantId,
                        );
                        if (
                            existingItem &&
                            existingItem.quantity ===
                                plannedItem.targetQuantity
                        ) {
                            continue;
                        }

                        if (plannedItem.targetQuantity === 0) {
                            if (existingItem) {
                                remoteCart = await removeStoreCartItem(
                                    existingItem.id,
                                );
                            }
                            continue;
                        }

                        remoteCart = existingItem
                            ? await updateStoreCartItem(
                                  existingItem.id,
                                  plannedItem.targetQuantity,
                              )
                            : await addStoreCartItem(
                                  plannedItem.variantId,
                                  plannedItem.targetQuantity,
                              );
                        if (!isCurrentRequest) return;
                    }

                    window.localStorage.removeItem(GUEST_CART_KEY);
                    window.localStorage.removeItem(CART_SYNC_PLAN_KEY);
                }

                if (isCurrentRequest) setCart(remoteCart);
            } catch (caught) {
                if (isCurrentRequest) setError(getErrorMessage(caught));
            } finally {
                if (isCurrentRequest) setIsLoading(false);
            }
        }

        startTransition(async () => {
            await initializeCart();
        });
        return () => {
            isCurrentRequest = false;
        };
    }, [isUserLoading, user, retryKey]);

    const addItem = useCallback(
        async (item: CartItemInput) => {
            setError("");
            const hasPendingGuestItems =
                !!user &&
                !isUserLoading &&
                window.localStorage.getItem(GUEST_CART_KEY) !== null;
            if (!user || isUserLoading || hasPendingGuestItems) {
                try {
                    const currentItems = readGuestCart();
                    const existingItem = currentItems.find(
                        (cartItem) =>
                            cartItem.variantId === item.variantId,
                    );
                    const quantity =
                        (existingItem?.quantity ?? 0) + item.quantity;
                    if (quantity > item.variant.stockQuantity) {
                        throw new Error(
                            `Only ${item.variant.stockQuantity} item(s) are available.`,
                        );
                    }

                    const guestItem: StoreCartItem = {
                        id: `guest:${item.variantId}`,
                        ...item,
                        quantity,
                    };
                    const nextItems = existingItem
                        ? currentItems.map((cartItem) =>
                              cartItem.variantId === item.variantId
                                  ? guestItem
                                  : cartItem,
                          )
                        : [...currentItems, guestItem];
                    writeGuestCart(nextItems);
                    updateSyncPlan(item.variantId, quantity);
                    setCart(toGuestCart(nextItems));
                    if (user && !isUserLoading) {
                        setRetryKey((current) => current + 1);
                    }
                } catch (caught) {
                    setError(getErrorMessage(caught));
                    throw caught;
                }
                return;
            }

            setIsMutating(true);
            try {
                setCart(
                    await addStoreCartItem(item.variantId, item.quantity),
                );
            } catch (caught) {
                setError(getErrorMessage(caught));
                throw caught;
            } finally {
                setIsMutating(false);
            }
        },
        [isUserLoading, user],
    );

    const updateQuantity = useCallback(
        async (itemId: string, quantity: number) => {
            if (!Number.isInteger(quantity) || quantity < 1) {
                throw new Error("Cart quantity must be a positive integer.");
            }
            setError("");

            if (!user || isUserLoading || itemId.startsWith("guest:")) {
                try {
                    const currentItems = readGuestCart();
                    const item = currentItems.find(
                        (cartItem) => cartItem.id === itemId,
                    );
                    if (!item) throw new Error("Cart item not found.");
                    if (quantity > item.variant.stockQuantity) {
                        throw new Error(
                            `Only ${item.variant.stockQuantity} item(s) are available.`,
                        );
                    }
                    const nextItems = currentItems.map((cartItem) =>
                        cartItem.id === itemId
                            ? { ...cartItem, quantity }
                            : cartItem,
                    );
                    writeGuestCart(nextItems);
                    updateSyncPlan(item.variantId, quantity);
                    setCart(toGuestCart(nextItems));
                    if (user && !isUserLoading) {
                        setRetryKey((current) => current + 1);
                    }
                } catch (caught) {
                    setError(getErrorMessage(caught));
                    throw caught;
                }
                return;
            }

            setIsMutating(true);
            try {
                setCart(await updateStoreCartItem(itemId, quantity));
            } catch (caught) {
                setError(getErrorMessage(caught));
                throw caught;
            } finally {
                setIsMutating(false);
            }
        },
        [isUserLoading, user],
    );

    const removeItem = useCallback(
        async (itemId: string) => {
            setError("");
            if (!user || isUserLoading || itemId.startsWith("guest:")) {
                try {
                    const currentItems = readGuestCart();
                    const removedItem = currentItems.find(
                        (item) => item.id === itemId,
                    );
                    const nextItems = currentItems.filter(
                        (item) => item.id !== itemId,
                    );
                    writeGuestCart(nextItems);
                    if (removedItem) {
                        updateSyncPlan(removedItem.variantId, null);
                    }
                    setCart(toGuestCart(nextItems));
                    if (user && !isUserLoading) {
                        setRetryKey((current) => current + 1);
                    }
                } catch (caught) {
                    setError(getErrorMessage(caught));
                    throw caught;
                }
                return;
            }

            setIsMutating(true);
            try {
                setCart(await removeStoreCartItem(itemId));
            } catch (caught) {
                setError(getErrorMessage(caught));
                throw caught;
            } finally {
                setIsMutating(false);
            }
        },
        [isUserLoading, user],
    );

    const emptyCart = useCallback(async () => {
        setError("");
        if (!user || isUserLoading) {
            try {
                writeGuestCart([]);
                window.localStorage.removeItem(CART_SYNC_PLAN_KEY);
                setCart({ items: [], subtotal: 0 });
            } catch (caught) {
                setError(getErrorMessage(caught));
                throw caught;
            }
            return;
        }

        setIsMutating(true);
        try {
            const clearedCart = await clearStoreCart();
            writeGuestCart([]);
            window.localStorage.removeItem(CART_SYNC_PLAN_KEY);
            setCart(clearedCart);
        } catch (caught) {
            setError(getErrorMessage(caught));
            throw caught;
        } finally {
            setIsMutating(false);
        }
    }, [isUserLoading, user]);

    const contextValue = useMemo<CartContextValue>(
        () => ({
            items: cart.items,
            subtotal: cart.subtotal,
            itemCount: cart.items.reduce(
                (count, item) => count + item.quantity,
                0,
            ),
            isLoading,
            isMutating,
            error,
            addItem,
            updateQuantity,
            removeItem,
            clearCart: emptyCart,
            retry: () => setRetryKey((current) => current + 1),
            clearError: () => setError(""),
        }),
        [
            addItem,
            cart.items,
            cart.subtotal,
            emptyCart,
            error,
            isLoading,
            isMutating,
            removeItem,
            updateQuantity,
        ],
    );

    return (
        <CartContext.Provider value={contextValue}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart(): CartContextValue {
    const cart = useContext(CartContext);
    if (!cart) {
        throw new Error("useCart must be used within a CartProvider.");
    }
    return cart;
}
