"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { createCouponSchema, updateCouponSchema } from "@/zod/coupon.validation";
import { isAxiosError } from "axios";
import type { z } from "zod";

export type Coupon = {
    id: string;
    code: string;
    description: string | null;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: string;
    minOrderAmount: string | null;
    maxDiscountAmount: string | null;
    usageLimit: number | null;
    usagePerUser: number | null;
    usedCount: number;
    startsAt: string;
    expiresAt: string;
    isActive: boolean;
    isDeleted: boolean;
    deletedAt: string | null;
    createdAt: string;
    updatedAt: string;
};

function getCouponError(error: unknown, fallback: string): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }
    return error instanceof Error ? error : new Error(fallback);
}

function validationError(error: z.ZodError): Error {
    return new Error(
        error.issues[0]?.message ?? "Please check the coupon details.",
    );
}

function toApiPayload(
    coupon: CreateCouponPayload | UpdateCouponPayload,
): Record<string, unknown> {
    return {
        ...("code" in coupon && coupon.code !== undefined
            ? { code: coupon.code }
            : {}),
        ...("description" in coupon && coupon.description !== undefined
            ? { description: coupon.description }
            : {}),
        ...("discountType" in coupon && coupon.discountType !== undefined
            ? { discountType: coupon.discountType }
            : {}),
        ...("discountValue" in coupon && coupon.discountValue !== undefined
            ? { discountValue: String(coupon.discountValue) }
            : {}),
        ...("minOrderAmount" in coupon &&
        coupon.minOrderAmount !== undefined
            ? {
                  minOrderAmount:
                      coupon.minOrderAmount === null
                          ? null
                          : String(coupon.minOrderAmount),
              }
            : {}),
        ...("maxDiscountAmount" in coupon &&
        coupon.maxDiscountAmount !== undefined
            ? {
                  maxDiscountAmount:
                      coupon.maxDiscountAmount === null
                          ? null
                          : String(coupon.maxDiscountAmount),
              }
            : {}),
        ...("usageLimit" in coupon && coupon.usageLimit !== undefined
            ? {
                  usageLimit:
                      coupon.usageLimit === null
                          ? null
                          : String(coupon.usageLimit),
              }
            : {}),
        ...("usagePerUser" in coupon && coupon.usagePerUser !== undefined
            ? {
                  usagePerUser:
                      coupon.usagePerUser === null
                          ? null
                          : String(coupon.usagePerUser),
              }
            : {}),
        ...("startsAt" in coupon && coupon.startsAt !== undefined
            ? { startsAt: coupon.startsAt.toISOString() }
            : {}),
        ...("expiresAt" in coupon && coupon.expiresAt !== undefined
            ? { expiresAt: coupon.expiresAt.toISOString() }
            : {}),
        ...("isActive" in coupon && coupon.isActive !== undefined
            ? { isActive: coupon.isActive }
            : {}),
    };
}

export async function getCoupons(): Promise<Coupon[]> {
    try {
        const response = await httpClient.get<Coupon[]>("/coupons/");
        if (!Array.isArray(response.data)) {
            throw new Error("The coupons response has an invalid format.");
        }
        return response.data;
    } catch (error) {
        throw getCouponError(error, "Unable to load coupons.");
    }
}

export async function getDeletedCoupons(): Promise<Coupon[]> {
    try {
        const response = await httpClient.get<Coupon[]>("/coupons/deleted");
        if (!Array.isArray(response.data)) {
            throw new Error("The deleted coupons response has an invalid format.");
        }
        return response.data;
    } catch (error) {
        throw getCouponError(error, "Unable to load deleted coupons.");
    }
}

export async function createCoupon(payload: unknown): Promise<Coupon> {
    const parsed = createCouponSchema.safeParse(payload);
    if (!parsed.success) {
        throw validationError(parsed.error);
    }

    try {
        const response = await httpClient.post<Coupon>(
            "/coupons/",
            toApiPayload(parsed.data),
        );
        if (!response.data?.id) {
            throw new Error("The created coupon response is invalid.");
        }
        return response.data;
    } catch (error) {
        throw getCouponError(error, "Unable to create coupon.");
    }
}

export async function updateCoupon(
    id: string,
    payload: unknown,
): Promise<Coupon> {
    if (!id.trim()) {
        throw new Error("Coupon ID is required.");
    }
    const parsed = updateCouponSchema.safeParse(payload);
    if (!parsed.success) {
        throw validationError(parsed.error);
    }

    try {
        const response = await httpClient.patch<Coupon>(
            `/coupons/${encodeURIComponent(id)}`,
            toApiPayload(parsed.data),
        );
        if (!response.data?.id) {
            throw new Error("The updated coupon response is invalid.");
        }
        return response.data;
    } catch (error) {
        throw getCouponError(error, "Unable to update coupon.");
    }
}

export async function deleteCoupon(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Coupon ID is required.");
    }
    try {
        await httpClient.delete<unknown>(
            `/coupons/${encodeURIComponent(id)}`,
        );
    } catch (error) {
        throw getCouponError(error, "Unable to delete coupon.");
    }
}

export async function restoreCoupon(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Coupon ID is required.");
    }
    try {
        await httpClient.patch<unknown>(
            `/coupons/restore/${encodeURIComponent(id)}`,
            {},
        );
    } catch (error) {
        throw getCouponError(error, "Unable to restore coupon.");
    }
}

type CreateCouponPayload = z.infer<typeof createCouponSchema>;
type UpdateCouponPayload = z.infer<typeof updateCouponSchema>;
