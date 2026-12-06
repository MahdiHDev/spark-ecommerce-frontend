"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { PaginationMeta } from "@/types/api.types";
import { isAxiosError } from "axios";
import { isOrderStatus, type OrderStatus } from "./order.types";

export type OrderFilters = {
    searchTerm: string;
    status: OrderStatus | "";
    userId: string;
};

export type AdminOrder = {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    subtotal: string;
    discountTotal: string;
    shippingFee: string;
    tax: string;
    grandTotal: string;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostalCode: string | null;
    shippingCountry: string;
    createdAt: string;
    user: {
        id: string;
        name: string;
        email: string;
    } | null;
    items: {
        id: string;
        productName: string;
        sku: string;
        unitPrice: string;
        quantity: number;
        totalPrice: string;
        image: string | null;
    }[];
    payments: {
        id: string;
        method: string;
        provider: string | null;
        transactionId: string | null;
        amount: string;
        status: string;
        paidAt: string | null;
    }[];
};

function getOrderActionError(error: unknown): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    if (error instanceof Error) return error;
    return new Error("Unable to complete the order request.");
}

export async function getOrders(
    page: number,
    limit: number,
    filters: OrderFilters,
): Promise<{ orders: AdminOrder[]; meta: PaginationMeta }> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }
    if (filters.status && !isOrderStatus(filters.status)) {
        throw new Error("Choose a valid order status.");
    }

    const params: Record<string, unknown> = { page, limit };
    const searchTerm = filters.searchTerm.trim();
    const userId = filters.userId.trim();
    if (searchTerm) params.searchTerm = searchTerm;
    if (filters.status) params.status = filters.status;
    if (userId) params.userId = userId;

    try {
        const response = await httpClient.get<AdminOrder[]>("/admin/orders", {
            params,
        });

        if (!response.meta) {
            throw new Error("The orders response did not include pagination data.");
        }

        return { orders: response.data, meta: response.meta };
    } catch (error) {
        throw getOrderActionError(error);
    }
}

export async function updateOrderStatus(
    id: string,
    status: OrderStatus,
): Promise<AdminOrder> {
    if (!id.trim()) {
        throw new Error("Order ID is required.");
    }
    if (!isOrderStatus(status)) {
        throw new Error("Choose a valid order status.");
    }

    try {
        const response = await httpClient.patch<AdminOrder>(
            `/admin/orders/${encodeURIComponent(id)}/status`,
            { status },
        );

        if (!response.data) {
            throw new Error("The updated order response did not include order data.");
        }

        return response.data;
    } catch (error) {
        throw getOrderActionError(error);
    }
}
