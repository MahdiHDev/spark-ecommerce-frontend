"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

export type CartOption = {
    name: string;
    value: string;
};

export type StoreCartItem = {
    id: string;
    cartId?: string;
    variantId: string;
    quantity: number;
    image: string | null;
    variant: {
        id: string;
        sku: string;
        price: number;
        compareAtPrice: number | null;
        stockQuantity: number;
        product: {
            id: string;
            name: string;
            slug: string;
        };
        options: CartOption[];
    };
};

export type StoreCart = {
    id?: string;
    items: StoreCartItem[];
    subtotal: number;
};

export type CartItemInput = Omit<StoreCartItem, "id" | "cartId">;

function throwCartError(error: unknown, fallback: string): never {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        throw new Error(error.response.data.message);
    }
    if (error instanceof Error) {
        throw error;
    }
    throw new Error(fallback);
}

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
        (value.cartId === undefined || typeof value.cartId === "string") &&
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

function parseCart(value: unknown): StoreCart {
    if (
        !isRecord(value) ||
        !Array.isArray(value.items) ||
        !value.items.every(isCartItem) ||
        typeof value.subtotal !== "number"
    ) {
        throw new Error("The cart response has an invalid format.");
    }

    return {
        ...(typeof value.id === "string" ? { id: value.id } : {}),
        items: value.items,
        subtotal: value.subtotal,
    };
}

export async function getStoreCart(): Promise<StoreCart> {
    try {
        const response = await httpClient.get<unknown>("/cart");
        return parseCart(response.data);
    } catch (error) {
        throwCartError(error, "Unable to load your cart.");
    }
}

export async function addStoreCartItem(
    variantId: string,
    quantity: number,
): Promise<StoreCart> {
    try {
        const response = await httpClient.post<unknown>("/cart/items", {
            variantId,
            quantity,
        });
        return parseCart(response.data);
    } catch (error) {
        throwCartError(error, "Unable to add this item to your cart.");
    }
}

export async function updateStoreCartItem(
    itemId: string,
    quantity: number,
): Promise<StoreCart> {
    try {
        const response = await httpClient.patch<unknown>(
            `/cart/items/${encodeURIComponent(itemId)}`,
            { quantity },
        );
        return parseCart(response.data);
    } catch (error) {
        throwCartError(error, "Unable to update this cart item.");
    }
}

export async function removeStoreCartItem(
    itemId: string,
): Promise<StoreCart> {
    try {
        const response = await httpClient.delete<unknown>(
            `/cart/items/${encodeURIComponent(itemId)}`,
        );
        return parseCart(response.data);
    } catch (error) {
        throwCartError(error, "Unable to remove this cart item.");
    }
}

export async function clearStoreCart(): Promise<StoreCart> {
    try {
        const response = await httpClient.delete<unknown>("/cart");
        return parseCart(response.data);
    } catch (error) {
        throwCartError(error, "Unable to clear your cart.");
    }
}
