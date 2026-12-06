"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { PaginationMeta } from "@/types/api.types";
import { isAxiosError } from "axios";

export type CollectionFilters = {
    searchTerm: string;
    isActive: "" | "true" | "false";
    sortBy: "name" | "createdAt";
    sortOrder: "asc" | "desc";
};

export type CollectionRecord = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    isActive: boolean;
    createdAt: string;
    _count: {
        products: number;
    };
};

export type CollectionDetails = CollectionRecord & {
    products: {
        productId: string;
        product: {
            id: string;
            name: string;
            slug: string;
            status: string;
            images: { url: string }[];
        };
    }[];
};

export type CollectionPayload = {
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    isActive: boolean;
};

function getCollectionActionError(error: unknown): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    if (error instanceof Error) return error;
    return new Error("Unable to complete the collection request.");
}

export async function getCollections(
    page: number,
    limit: number,
    filters: CollectionFilters,
): Promise<{ collections: CollectionRecord[]; meta: PaginationMeta }> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }
    if (!["", "true", "false"].includes(filters.isActive)) {
        throw new Error("Choose a valid collection status.");
    }
    if (!["name", "createdAt"].includes(filters.sortBy)) {
        throw new Error("Choose a valid collection sort field.");
    }
    if (!["asc", "desc"].includes(filters.sortOrder)) {
        throw new Error("Choose a valid sort order.");
    }

    const params: Record<string, unknown> = {
        page,
        limit,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
    };
    const searchTerm = filters.searchTerm.trim();
    if (searchTerm) params.searchTerm = searchTerm;
    if (filters.isActive) params.isActive = filters.isActive;

    try {
        const response = await httpClient.get<CollectionRecord[]>(
            "/collections/admin/all",
            { params },
        );

        if (!response.meta) {
            throw new Error(
                "The collections response did not include pagination data.",
            );
        }

        return { collections: response.data, meta: response.meta };
    } catch (error) {
        throw getCollectionActionError(error);
    }
}

export async function getCollectionById(id: string): Promise<CollectionDetails> {
    if (!id.trim()) {
        throw new Error("Collection ID is required.");
    }

    try {
        const response = await httpClient.get<CollectionDetails>(
            `/collections/admin/${encodeURIComponent(id)}`,
        );
        return response.data;
    } catch (error) {
        throw getCollectionActionError(error);
    }
}

export async function createCollection(
    payload: CollectionPayload,
): Promise<void> {
    if (!payload.name.trim() || !payload.slug.trim()) {
        throw new Error("Collection name and slug are required.");
    }

    try {
        await httpClient.post<CollectionRecord>("/collections/", {
            ...payload,
            name: payload.name.trim(),
            slug: payload.slug.trim(),
        });
    } catch (error) {
        throw getCollectionActionError(error);
    }
}

export async function updateCollection(
    id: string,
    payload: Partial<CollectionPayload>,
): Promise<void> {
    if (!id.trim()) {
        throw new Error("Collection ID is required.");
    }
    if (Object.keys(payload).length === 0) {
        throw new Error("Update at least one collection field.");
    }
    if (payload.name !== undefined && !payload.name.trim()) {
        throw new Error("Collection name is required.");
    }
    if (payload.slug !== undefined && !payload.slug.trim()) {
        throw new Error("Collection slug is required.");
    }

    try {
        await httpClient.patch<CollectionRecord>(
            `/collections/${encodeURIComponent(id)}`,
            {
                ...payload,
                ...(payload.name !== undefined
                    ? { name: payload.name.trim() }
                    : {}),
                ...(payload.slug !== undefined
                    ? { slug: payload.slug.trim() }
                    : {}),
            },
        );
    } catch (error) {
        throw getCollectionActionError(error);
    }
}

export async function deleteCollection(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Collection ID is required.");
    }

    try {
        await httpClient.delete<unknown>(
            `/collections/${encodeURIComponent(id)}`,
        );
    } catch (error) {
        throw getCollectionActionError(error);
    }
}

export async function addProductsToCollection(
    id: string,
    productIds: string[],
): Promise<void> {
    if (!id.trim()) {
        throw new Error("Collection ID is required.");
    }
    if (
        productIds.length === 0 ||
        productIds.some((productId) => !productId.trim())
    ) {
        throw new Error("Select at least one valid product.");
    }
    if (new Set(productIds).size !== productIds.length) {
        throw new Error("A product can only be selected once.");
    }

    try {
        await httpClient.post<CollectionDetails>(
            `/collections/${encodeURIComponent(id)}/products`,
            { productIds },
        );
    } catch (error) {
        throw getCollectionActionError(error);
    }
}

export async function removeProductFromCollection(
    id: string,
    productId: string,
): Promise<void> {
    if (!id.trim() || !productId.trim()) {
        throw new Error("Collection and product IDs are required.");
    }

    try {
        await httpClient.delete<unknown>(
            `/collections/${encodeURIComponent(id)}/products/${encodeURIComponent(productId)}`,
        );
    } catch (error) {
        throw getCollectionActionError(error);
    }
}
