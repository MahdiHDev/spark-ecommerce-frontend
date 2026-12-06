"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

const PAYMENT_METHODS = [
    "CASH_ON_DELIVERY",
    "CARD",
    "MOBILE_BANKING",
    "BANK_TRANSFER",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type CustomerOrderStatus =
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "REFUNDED";

export type CustomerOrder = {
    id: string;
    orderNumber: string;
    userId: string;
    status: CustomerOrderStatus;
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
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    items: {
        id: string;
        orderId: string;
        variantId: string;
        productName: string;
        sku: string;
        unitPrice: string;
        quantity: number;
        totalPrice: string;
        isDeleted: boolean;
        createdAt: string;
        updatedAt: string;
        deletedAt: string | null;
        image: string | null;
    }[];
    payments: {
        id: string;
        orderId: string;
        method: PaymentMethod;
        provider: string | null;
        transactionId: string | null;
        amount: string;
        status: string;
        paidAt: string | null;
        isDeleted: boolean;
        createdAt: string;
        updatedAt: string;
    }[];
};

function getOrderError(error: unknown, fallback: string): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    return error instanceof Error ? error : new Error(fallback);
}

function assertOrderId(id: string): void {
    if (!id.trim()) {
        throw new Error("Order ID is required.");
    }
}

export async function getCustomerOrders(): Promise<CustomerOrder[]> {
    try {
        const response = await httpClient.get<CustomerOrder[]>("/orders");
        if (!Array.isArray(response.data)) {
            throw new Error("The orders response has an invalid format.");
        }
        return response.data;
    } catch (error) {
        throw getOrderError(error, "Unable to load your orders.");
    }
}

export async function getCustomerOrder(id: string): Promise<CustomerOrder> {
    assertOrderId(id);
    try {
        const response = await httpClient.get<CustomerOrder>(
            `/orders/${encodeURIComponent(id)}`,
        );
        if (!response.data) {
            throw new Error("The order response did not include order data.");
        }
        return response.data;
    } catch (error) {
        throw getOrderError(error, "Unable to load order details.");
    }
}

export async function cancelCustomerOrder(
    id: string,
): Promise<CustomerOrder> {
    assertOrderId(id);
    try {
        const response = await httpClient.patch<CustomerOrder>(
            `/orders/${encodeURIComponent(id)}/cancel`,
            {},
        );
        if (!response.data) {
            throw new Error("The cancelled order response is empty.");
        }
        return response.data;
    } catch (error) {
        throw getOrderError(error, "Unable to cancel this order.");
    }
}

export async function createCustomerOrder(
    paymentMethod: PaymentMethod,
): Promise<CustomerOrder> {
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
        throw new Error("Choose a valid payment method.");
    }

    try {
        const response = await httpClient.post<CustomerOrder>("/orders", {
            paymentMethod,
        });
        if (!response.data) {
            throw new Error("The order response did not include order data.");
        }
        return response.data;
    } catch (error) {
        throw getOrderError(error, "Unable to place your order.");
    }
}
