"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { PaginationMeta } from "@/types/api.types";
import { createBrandSchema, updateBrandSchema } from "@/zod/brand.validation";
import { isAxiosError } from "axios";

export type Brand = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    logoUrl: string | null;
    createdAt: string;
    deletedAt?: string | null;
    products?: number;
};

export type BrandActionState = {
    status: "idle" | "success" | "error";
    message: string;
    fieldErrors?: Partial<Record<"name" | "slug" | "description", string[]>>;
};

export async function getBrands(
    page: number,
    limit: number,
): Promise<{ brands: Brand[]; meta: PaginationMeta }> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const response = await httpClient.get<Brand[]>("/brands/", {
        params: { page, limit },
    });

    if (!response.meta) {
        throw new Error("The brands response did not include pagination data.");
    }

    return { brands: response.data, meta: response.meta };
}

export async function getDeletedBrands(
    page: number,
    limit: number,
): Promise<{ brands: Brand[]; meta: PaginationMeta }> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const response = await httpClient.get<Brand[]>("/brands/deleted", {
        params: { page, limit },
    });

    if (!response.meta) {
        throw new Error("The deleted brands response did not include pagination data.");
    }

    return { brands: response.data, meta: response.meta };
}

export async function getBrandById(id: string): Promise<Brand> {
    if (!id.trim()) {
        throw new Error("Brand ID is required.");
    }

    const response = await httpClient.get<Brand>(
        `/brands/${encodeURIComponent(id)}`,
    );
    return response.data;
}

export async function deleteBrand(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Brand ID is required.");
    }

    await httpClient.delete<unknown>(
        `/brands/${encodeURIComponent(id)}`,
    );
}

export async function restoreBrand(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Brand ID is required.");
    }

    try {
        await httpClient.patch<unknown>(
            `/brands/restore/${encodeURIComponent(id)}`,
            undefined,
        );
    } catch (error) {
        const actionError = getActionError(error);
        throw new Error(actionError.message);
    }
}

function getActionError(error: unknown): BrandActionState {
    if (isAxiosError<{ message?: unknown }>(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string") {
            return { status: "error", message };
        }

        return {
            status: "error",
            message: error.response
                ? "Unable to save the brand."
                : "Unable to connect. Please try again.",
        };
    }

    if (error instanceof Error) {
        return { status: "error", message: error.message };
    }

    throw error;
}

function getBrandFieldErrors(error: {
    flatten: () => {
        fieldErrors: Partial<Record<"name" | "slug" | "description", string[]>>;
    };
}): BrandActionState["fieldErrors"] {
    return error.flatten().fieldErrors;
}

export async function createBrand(
    previousState: BrandActionState,
    formData: FormData,
): Promise<BrandActionState> {
    void previousState;
    const parsedPayload = createBrandSchema.safeParse({
        name: formData.get("name"),
        slug: formData.get("slug"),
        description: formData.get("description") ?? "",
    });
    const brandLogo = formData.get("brandLogo");

    if (!parsedPayload.success) {
        return {
            status: "error",
            message: "Please correct the highlighted fields.",
            fieldErrors: getBrandFieldErrors(parsedPayload.error),
        };
    }
    if (brandLogo !== null && typeof brandLogo === "string") {
        return {
            status: "error",
            message: "Brand logo must be an image file.",
        };
    }

    const payload = new FormData();
    payload.append(
        "data",
        JSON.stringify({
            name: parsedPayload.data.name,
            slug: parsedPayload.data.slug,
            description: parsedPayload.data.description,
        }),
    );
    if (brandLogo && typeof brandLogo !== "string" && brandLogo.size > 0) {
        payload.append("brandLogo", brandLogo);
    }

    console.log("Payload for creating brand:", payload);
    try {
        await httpClient.post<Brand>("/brands/", payload);
        return { status: "success", message: "Brand created successfully." };
    } catch (error) {
        return getActionError(error);
    }
}

export async function updateBrand(
    previousState: BrandActionState,
    formData: FormData,
): Promise<BrandActionState> {
    void previousState;
    const id = formData.get("brandId");

    if (typeof id !== "string" || !id.trim()) {
        return { status: "error", message: "Brand ID is required." };
    }
    const parsedPayload = updateBrandSchema.safeParse({
        name: formData.get("name") ?? undefined,
        slug: formData.get("slug") ?? undefined,
        description: formData.get("description") ?? undefined,
    });
    const brandLogo = formData.get("brandLogo");

    if (!parsedPayload.success) {
        return {
            status: "error",
            message: "Please correct the highlighted fields.",
            fieldErrors: getBrandFieldErrors(parsedPayload.error),
        };
    }
    if (brandLogo !== null && typeof brandLogo === "string") {
        return {
            status: "error",
            message: "Brand logo must be an image file.",
        };
    }

    const data = {
        ...(parsedPayload.data.name !== undefined && {
            name: parsedPayload.data.name,
        }),
        ...(parsedPayload.data.slug !== undefined && {
            slug: parsedPayload.data.slug,
        }),
        ...(parsedPayload.data.description !== undefined && {
            description: parsedPayload.data.description,
        }),
    };
    const payload = new FormData();
    payload.append("data", JSON.stringify(data));
    if (brandLogo && typeof brandLogo !== "string" && brandLogo.size > 0) {
        payload.append("brandLogo", brandLogo);
    }

    try {
        await httpClient.patch<Brand>(
            `/brands/${encodeURIComponent(id)}`,
            payload,
        );
        return { status: "success", message: "Brand updated successfully." };
    } catch (error) {
        return getActionError(error);
    }
}
