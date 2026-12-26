"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

export type ShippingSettings = {
    id: string;
    insideDhakaFee: string;
    outsideDhakaFee: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type ShippingFeePayload = Pick<
    ShippingSettings,
    "insideDhakaFee" | "outsideDhakaFee"
>;

function getShippingError(error: unknown, fallback: string): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    return error instanceof Error ? error : new Error(fallback);
}

function isValidFee(value: string): boolean {
    return (
        value.trim() !== "" &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0
    );
}

function isShippingSettings(value: unknown): value is ShippingSettings {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    return (
        "id" in value &&
        typeof value.id === "string" &&
        "insideDhakaFee" in value &&
        typeof value.insideDhakaFee === "string" &&
        "outsideDhakaFee" in value &&
        typeof value.outsideDhakaFee === "string" &&
        "isActive" in value &&
        typeof value.isActive === "boolean" &&
        "createdAt" in value &&
        typeof value.createdAt === "string" &&
        "updatedAt" in value &&
        typeof value.updatedAt === "string"
    );
}

export async function getShippingSettings(): Promise<ShippingSettings> {
    try {
        const response =
            await httpClient.get<ShippingSettings>("/shipping/");
        const settings = response.data;
        if (!isShippingSettings(settings)) {
            throw new Error("The shipping settings response is invalid.");
        }
        return settings;
    } catch (error) {
        throw getShippingError(error, "Unable to load shipping settings.");
    }
}

export async function updateShippingSettings(
    payload: ShippingFeePayload,
): Promise<ShippingSettings> {
    if (
        !payload ||
        typeof payload.insideDhakaFee !== "string" ||
        typeof payload.outsideDhakaFee !== "string" ||
        !isValidFee(payload.insideDhakaFee) ||
        !isValidFee(payload.outsideDhakaFee)
    ) {
        throw new Error("Enter valid, non-negative shipping fees.");
    }

    try {
        const response = await httpClient.patch<ShippingSettings>(
            "/shipping/",
            {
                insideDhakaFee: payload.insideDhakaFee.trim(),
                outsideDhakaFee: payload.outsideDhakaFee.trim(),
            },
        );
        if (!isShippingSettings(response.data)) {
            throw new Error("The updated shipping settings response is invalid.");
        }
        return response.data;
    } catch (error) {
        throw getShippingError(error, "Unable to update shipping settings.");
    }
}
