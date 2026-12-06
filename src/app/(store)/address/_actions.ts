"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

export type CustomerAddress = {
    id: string;
    userId: string;
    fullName: string;
    phone: string;
    address1: string;
    address2: string | null;
    city: string;
    upozila: string;
    district: string;
    country: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
};

export type AddressPayload = Omit<
    CustomerAddress,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
>;

function getAddressError(error: unknown, fallback: string): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    return error instanceof Error ? error : new Error(fallback);
}

export async function getCustomerAddress(): Promise<CustomerAddress | null> {
    try {
        const response = await httpClient.get<CustomerAddress>("/address");
        if (!response.data) {
            throw new Error("The address response did not include address data.");
        }
        return response.data;
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
            return null;
        }
        throw getAddressError(error, "Unable to load your address.");
    }
}

export async function createCustomerAddress(
    payload: AddressPayload,
): Promise<CustomerAddress> {
    try {
        const response = await httpClient.post<CustomerAddress>(
            "/address",
            payload,
        );
        if (!response.data) {
            throw new Error("The created address response is empty.");
        }
        return response.data;
    } catch (error) {
        throw getAddressError(error, "Unable to save your address.");
    }
}

export async function updateCustomerAddress(
    payload: Partial<AddressPayload>,
): Promise<CustomerAddress> {
    try {
        const response = await httpClient.patch<CustomerAddress>(
            "/address",
            payload,
        );
        if (!response.data) {
            throw new Error("The updated address response is empty.");
        }
        return response.data;
    } catch (error) {
        throw getAddressError(error, "Unable to update your address.");
    }
}

export async function deleteCustomerAddress(): Promise<void> {
    try {
        await httpClient.delete<unknown>("/address");
    } catch (error) {
        throw getAddressError(error, "Unable to delete your address.");
    }
}
