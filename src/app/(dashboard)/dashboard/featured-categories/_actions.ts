"use server";

import type { CategoryListItem } from "@/app/(dashboard)/dashboard/categories/_actions";
import { getCategories } from "@/app/(dashboard)/dashboard/categories/_actions";
import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

const FEATURED_CATEGORIES_ENDPOINT = "/categories/featured";

export type FeaturedCategory = {
    id: string;
    categoryId?: string;
    position: number;
    name: string;
    slug: string;
    imageUrl: string | null;
};

function getFeaturedCategoryError(
    error: unknown,
    fallbackMessage: string,
): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    return error instanceof Error ? error : new Error(fallbackMessage);
}

function flattenCategories(
    categories: CategoryListItem[],
    depth = 0,
): { id: string; name: string; depth: number }[] {
    return categories.flatMap((category) => [
        { id: category.id, name: category.name, depth },
        ...(category.children?.length
            ? flattenCategories(category.children, depth + 1)
            : []),
    ]);
}

export async function getAllCategoryOptions(): Promise<
    { id: string; name: string; depth: number }[]
> {
    try {
        const firstPage = await getCategories(1, 100);
        const remainingPages = await Promise.all(
            Array.from(
                { length: Math.max(0, firstPage.meta.totalPages - 1) },
                (_, index) => getCategories(index + 2, 100),
            ),
        );

        return flattenCategories([
            ...firstPage.categories,
            ...remainingPages.flatMap(({ categories }) => categories),
        ]);
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to load available categories.",
        );
    }
}

export async function getFeaturedCategories(): Promise<FeaturedCategory[]> {
    try {
        const response = await httpClient.get<FeaturedCategory[]>(
            FEATURED_CATEGORIES_ENDPOINT,
        );
        return response.data;
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to load featured categories.",
        );
    }
}

export async function getDeletedFeaturedCategories(): Promise<
    FeaturedCategory[]
> {
    try {
        const response = await httpClient.get<FeaturedCategory[]>(
            `${FEATURED_CATEGORIES_ENDPOINT}/deleted`,
        );
        return response.data;
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to load deleted featured categories.",
        );
    }
}

export async function addFeaturedCategories(
    categoryIds: string[],
): Promise<void> {
    if (
        categoryIds.length === 0 ||
        categoryIds.some((id) => !id.trim()) ||
        new Set(categoryIds).size !== categoryIds.length
    ) {
        throw new Error("Select one or more valid categories.");
    }

    try {
        await httpClient.post<unknown>(FEATURED_CATEGORIES_ENDPOINT, {
            categoryId: categoryIds,
        });
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to add featured categories.",
        );
    }
}

export async function updateFeaturedCategoryPositions(
    positions: number[],
): Promise<void> {
    if (
        positions.some(
            (position) => !Number.isInteger(position) || position < 0,
        )
    ) {
        throw new Error(
            "Featured category positions must be non-negative integers.",
        );
    }

    try {
        await httpClient.patch<unknown>(
            `${FEATURED_CATEGORIES_ENDPOINT}/positions`,
            { positions },
        );
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to save featured category order.",
        );
    }
}

export async function deleteFeaturedCategory(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Featured category ID is required.");
    }

    try {
        await httpClient.delete<unknown>(
            `${FEATURED_CATEGORIES_ENDPOINT}/${encodeURIComponent(id)}`,
        );
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to remove the featured category.",
        );
    }
}

export async function restoreFeaturedCategory(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Featured category ID is required.");
    }

    try {
        await httpClient.patch<unknown>(
            `/categories/restore/featured/${encodeURIComponent(id)}`,
            undefined,
        );
    } catch (error) {
        throw getFeaturedCategoryError(
            error,
            "Unable to restore the featured category.",
        );
    }
}
