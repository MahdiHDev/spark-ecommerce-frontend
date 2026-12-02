"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";
import type { PaginationMeta } from "@/types/api.types";

const CATEGORIES_ENDPOINT = "/categories";

type CategoryReference = Pick<CategoryListItem, "id" | "name" | "slug">;

export type CategoryListItem = {
    id: string;
    name: string;
    slug: string;
    createdAt?: string;
    deletedAt?: string | null;
    imageUrl?: string | null;
    parentId?: string | null;
    parent?: CategoryReference | null;
    children?: CategoryListItem[];
};

export type CategoryDetails = CategoryListItem & {
    img?: {
        uri: string | null;
        publicId: string | null;
        name: string | null;
        type: string | null;
    };
};

function getCategoryError(error: unknown): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    if (error instanceof Error) return error;
    return new Error("Unable to save the category.");
}

function getCategoryFormData(formData: FormData): FormData {
    const name = formData.get("name");
    const slug = formData.get("slug");
    const parentId = formData.get("parentId");
    const categoryImg = formData.get("categoryImg");

    if (typeof name !== "string" || !name.trim()) {
        throw new Error("Category name is required.");
    }
    if (typeof slug !== "string" || !slug.trim()) {
        throw new Error("Category slug is required.");
    }
    if (parentId !== null && typeof parentId !== "string") {
        throw new Error("Parent category is invalid.");
    }
    if (categoryImg !== null && typeof categoryImg === "string") {
        throw new Error("Category image must be an image file.");
    }
    if (
        categoryImg &&
        typeof categoryImg !== "string" &&
        !categoryImg.type.startsWith("image/")
    ) {
        throw new Error("Choose a valid image file.");
    }

    const payload = new FormData();
    payload.append(
        "data",
        JSON.stringify({
            name: name.trim(),
            slug: slug.trim(),
            parentId: parentId ?? "",
        }),
    );
    if (
        categoryImg &&
        typeof categoryImg !== "string" &&
        categoryImg.name !== "" &&
        categoryImg.size > 0
    ) {
        payload.append("categoryImg", categoryImg);
    }

    return payload;
}

export async function getCategories(
    page: number,
    limit: number,
): Promise<{
    categories: CategoryListItem[];
    meta: PaginationMeta;
}> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const response = await httpClient.get<CategoryListItem[]>(
        `${CATEGORIES_ENDPOINT}/`,
        { params: { page, limit } },
    );

    if (!response.meta) {
        throw new Error("The categories response did not include pagination data.");
    }

    return { categories: response.data, meta: response.meta };
}

export async function getDeletedCategories(
    page: number,
    limit: number,
): Promise<{
    categories: CategoryListItem[];
    meta: PaginationMeta;
}> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const response = await httpClient.get<CategoryListItem[]>(
        `${CATEGORIES_ENDPOINT}/deleted`,
        { params: { page, limit } },
    );

    if (!response.meta) {
        throw new Error(
            "The deleted categories response did not include pagination data.",
        );
    }

    return { categories: response.data, meta: response.meta };
}

export async function getCategoryById(id: string): Promise<CategoryDetails> {
    if (!id.trim()) {
        throw new Error("Category ID is required.");
    }

    const response = await httpClient.get<CategoryDetails>(
        `${CATEGORIES_ENDPOINT}/${encodeURIComponent(id)}`,
    );
    return response.data;
}

export async function createCategory(formData: FormData): Promise<void> {
    try {
        await httpClient.post<unknown>(
            `${CATEGORIES_ENDPOINT}/`,
            getCategoryFormData(formData),
        );
    } catch (error) {
        throw getCategoryError(error);
    }
}

export async function updateCategory(
    id: string,
    formData: FormData,
): Promise<void> {
    if (!id.trim()) {
        throw new Error("Category ID is required.");
    }

    try {
        await httpClient.patch<unknown>(
            `${CATEGORIES_ENDPOINT}/${encodeURIComponent(id)}`,
            getCategoryFormData(formData),
        );
    } catch (error) {
        throw getCategoryError(error);
    }
}

export async function deleteCategory(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Category ID is required.");
    }

    await httpClient.delete<unknown>(
        `${CATEGORIES_ENDPOINT}/${encodeURIComponent(id)}`,
    );
}

export async function restoreCategory(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Category ID is required.");
    }

    try {
        await httpClient.patch<unknown>(
            `${CATEGORIES_ENDPOINT}/restore/${encodeURIComponent(id)}`,
            undefined,
        );
    } catch (error) {
        throw getCategoryError(error);
    }
}
