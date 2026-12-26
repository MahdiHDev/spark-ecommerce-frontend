"use client";

import { useCart } from "@/components/cart/CartProvider";
import {
    AlertCircle,
    Minus,
    Plus,
    ShoppingBag,
    Trash2,
    X,
} from "lucide-react";
import Link from "next/link";

type CartDrawerProps = {
    isOpen: boolean;
    onClose: () => void;
};

function formatPrice(price: number): string {
    return `৳ ${price.toLocaleString("en-BD")}`;
}

export function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
    const {
        items,
        subtotal,
        itemCount,
        isLoading,
        isMutating,
        error,
        updateQuantity,
        removeItem,
        clearCart,
        retry,
        clearError,
    } = useCart();

    const runAction = (
        action: Promise<void>,
        actionName: string,
    ) => {
        void action.catch((caught: unknown) => {
            console.error(`${actionName} failed:`, caught);
        });
    };

    return (
        <div
            className={`fixed inset-0 z-[100] ${
                isOpen ? "visible" : "invisible pointer-events-none"
            }`}
        >
            <button
                type="button"
                aria-label="Close cart"
                onClick={onClose}
                className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${
                    isOpen ? "opacity-100" : "opacity-0"
                }`}
            />

            <aside
                aria-label="Shopping cart"
                aria-modal="true"
                role="dialog"
                className={`absolute right-0 top-0 flex h-full w-[90%] max-w-md flex-col bg-white text-zinc-900 shadow-2xl transition-transform duration-300 ease-in-out ${
                    isOpen ? "translate-x-0" : "translate-x-full"
                }`}
            >
                <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-zinc-200 px-6">
                    <div className="flex items-center gap-2">
                        <ShoppingBag size={21} />
                        <h2 className="text-lg font-semibold">Shopping Bag</h2>
                        <span className="text-sm text-zinc-400">
                            ({itemCount} {itemCount === 1 ? "item" : "items"})
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close cart"
                        className="rounded-full p-2 transition hover:bg-zinc-100"
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5">
                    {isLoading && (
                        <p role="status" className="mb-4 text-sm text-zinc-500">
                            Updating your cart…
                        </p>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                        >
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <p>{error}</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        clearError();
                                        retry();
                                    }}
                                    className="mt-1 font-semibold underline underline-offset-2"
                                >
                                    Try again
                                </button>
                            </div>
                        </div>
                    )}

                    {items.length === 0 && !isLoading ? (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                            <ShoppingBag
                                size={48}
                                strokeWidth={1}
                                className="text-zinc-300"
                            />
                            <h3 className="mt-5 text-lg font-semibold">
                                Your bag is empty
                            </h3>
                            <p className="mt-2 text-sm text-zinc-500">
                                Looks like you haven&apos;t added anything yet.
                            </p>
                            <Link
                                href="/products"
                                onClick={onClose}
                                className="mt-6 rounded-full bg-primary px-8 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                            >
                                Continue Shopping
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {items.map((item) => (
                                <article
                                    key={item.id}
                                    className="flex gap-4 border-b border-zinc-100 pb-6"
                                >
                                    <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-md bg-zinc-100">
                                        {item.image ? (
                                            // eslint-disable-next-line @next/next/no-img-element -- Cart images are hosted by the API.
                                            <img
                                                src={item.image}
                                                alt={item.variant.product.name}
                                                loading="lazy"
                                                decoding="async"
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            <ShoppingBag
                                                aria-hidden="true"
                                                className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-zinc-300"
                                            />
                                        )}
                                    </div>

                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <div className="flex justify-between gap-2">
                                            <Link
                                                href={`/products/${encodeURIComponent(item.variant.product.slug)}`}
                                                onClick={onClose}
                                                className="text-sm font-semibold leading-5 hover:underline"
                                            >
                                                {item.variant.product.name}
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    runAction(
                                                        removeItem(item.id),
                                                        "Removing cart item",
                                                    )
                                                }
                                                disabled={isLoading || isMutating}
                                                aria-label={`Remove ${item.variant.product.name}`}
                                                className="h-fit text-zinc-400 transition hover:text-red-500 disabled:opacity-50"
                                            >
                                                <Trash2 size={17} />
                                            </button>
                                        </div>

                                        <p className="mt-2 text-xs text-zinc-500">
                                            {item.variant.options.length > 0
                                                ? item.variant.options
                                                      .map(
                                                          (option) =>
                                                              `${option.name}: ${option.value}`,
                                                      )
                                                      .join(" / ")
                                                : `SKU: ${item.variant.sku}`}
                                        </p>

                                        <p className="mt-2 text-sm font-semibold">
                                            {formatPrice(item.variant.price)}
                                        </p>

                                        <div className="mt-auto flex items-center justify-between pt-3">
                                            <div className="flex items-center rounded-full border border-zinc-200">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        runAction(
                                                            updateQuantity(
                                                                item.id,
                                                                item.quantity -
                                                                    1,
                                                            ),
                                                            "Updating cart item",
                                                        )
                                                    }
                                                    disabled={
                                                        isLoading ||
                                                        isMutating ||
                                                        item.quantity <= 1
                                                    }
                                                    aria-label="Decrease quantity"
                                                    className="p-2 transition hover:text-orange-500 disabled:opacity-40"
                                                >
                                                    <Minus size={13} />
                                                </button>
                                                <span className="min-w-6 text-center text-xs font-medium">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        runAction(
                                                            updateQuantity(
                                                                item.id,
                                                                item.quantity +
                                                                    1,
                                                            ),
                                                            "Updating cart item",
                                                        )
                                                    }
                                                    disabled={
                                                        isLoading ||
                                                        isMutating ||
                                                        item.quantity >=
                                                            item.variant
                                                                .stockQuantity
                                                    }
                                                    aria-label="Increase quantity"
                                                    className="p-2 transition hover:text-orange-500 disabled:opacity-40"
                                                >
                                                    <Plus size={13} />
                                                </button>
                                            </div>
                                            <span className="text-sm font-semibold">
                                                {formatPrice(
                                                    item.variant.price *
                                                        item.quantity,
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>

                {items.length > 0 && (
                    <div className="shrink-0 border-t border-zinc-200 bg-white px-6 py-5">
                        <div className="flex justify-between text-sm">
                            <span className="text-zinc-500">Subtotal</span>
                            <span className="font-semibold">
                                {formatPrice(subtotal)}
                            </span>
                        </div>
                        <p className="mt-2 text-xs text-zinc-400">
                            Shipping and taxes calculated at checkout.
                        </p>
                        <Link
                            href="/checkout"
                            onClick={onClose}
                            className="mt-5 flex h-12 items-center justify-center rounded-full bg-orange-500 text-sm font-semibold text-white transition hover:bg-orange-600"
                        >
                            Proceed to Checkout
                        </Link>
                        <button
                            type="button"
                            disabled={isLoading || isMutating}
                            onClick={() =>
                                runAction(clearCart(), "Clearing cart")
                            }
                            className="mt-3 w-full text-center text-sm font-medium text-zinc-500 transition hover:text-black disabled:opacity-50"
                        >
                            Clear cart
                        </button>
                    </div>
                )}
            </aside>
        </div>
    );
}
