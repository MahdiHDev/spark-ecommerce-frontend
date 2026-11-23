"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { Category } from "@/lib/mock-categories";
import type { PaginationMeta } from "@/types/api.types";

export async function getCategories(
    page: number,
    limit: number,
): Promise<{
    categories: Category[];
    meta: PaginationMeta;
}> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const response = await httpClient.get<Category[]>("/categories/", {
        params: { page, limit },
    });

    if (!response.meta) {
        throw new Error("The categories response did not include pagination data.");
    }

    return { categories: response.data, meta: response.meta };
}

export async function deleteCategory(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Category ID is required.");
    }

    await httpClient.delete<unknown>(`/categories/${encodeURIComponent(id)}`);
}
