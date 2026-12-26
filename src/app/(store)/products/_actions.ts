"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { PaginationMeta } from "@/types/api.types";
import type { ProductDetails } from "@/app/(dashboard)/dashboard/products/_actions";
import { isAxiosError } from "axios";

export type StoreProduct = {
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
    brand: { id: string; name: string; slug: string } | null;
    category: { id: string; name: string; slug: string };
    image: string | null;
    minPrice: number;
    maxPrice: number;
    compareAtPrice?: number | null;
    inStock: boolean;
    isSingleVariant: boolean;
    variantCount: number;
    defaultVariantId: string | null;
};

export async function getStoreProductBySlug(
    slug: string,
): Promise<ProductDetails> {
    if (!slug.trim()) {
        throw new Error("Product slug is required.");
    }

    const response = await httpClient.get<ProductDetails>(
        `/product/slug/${encodeURIComponent(slug)}`,
    );
    if (!response.data) {
        throw new Error("The product response did not include product data.");
    }

    return response.data;
}

export type StoreProductQuery = {
    searchTerm: string;
    categorySlug: string;
    minPrice: string;
    maxPrice: string;
    page: number;
    limit: number;
    sortBy: "name" | "createdAt" | "price";
    sortOrder: "asc" | "desc";
};

export async function getStoreProducts(
    query: StoreProductQuery,
): Promise<{ products: StoreProduct[]; meta: PaginationMeta }> {
    if (!Number.isInteger(query.page) || query.page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(query.limit) || query.limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const params: Record<string, string | number> = {
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
    };

    const searchTerm = query.searchTerm.trim();
    if (searchTerm) params.searchTerm = searchTerm;
    if (query.categorySlug) {
        params["category.slug"] = query.categorySlug;
    }
    if (query.minPrice.trim()) {
        const minPrice = Number(query.minPrice);
        if (!Number.isFinite(minPrice) || minPrice < 0) {
            throw new Error("Minimum price must be a non-negative number.");
        }
        params.minPrice = minPrice;
    }
    if (query.maxPrice.trim()) {
        const maxPrice = Number(query.maxPrice);
        if (!Number.isFinite(maxPrice) || maxPrice < 0) {
            throw new Error("Maximum price must be a non-negative number.");
        }
        params.maxPrice = maxPrice;
    }
    if (
        typeof params.minPrice === "number" &&
        typeof params.maxPrice === "number" &&
        params.minPrice > params.maxPrice
    ) {
        throw new Error("Minimum price cannot exceed maximum price.");
    }

    try {
        const response = await httpClient.get<StoreProduct[]>("/product", {
            params,
        });

        if (!response.meta) {
            throw new Error(
                "The products response did not include pagination data.",
            );
        }

        const products = await Promise.all(
            response.data.map(async (product) => {
                if (product.compareAtPrice !== undefined) {
                    return product;
                }

                const details = await getStoreProductBySlug(product.slug);
                const defaultVariant =
                    details.variants.find(
                        (variant) => variant.id === product.defaultVariantId,
                    ) ??
                    [...details.variants].sort(
                        (first, second) =>
                            first.position - second.position,
                    )[0];

                return {
                    ...product,
                    compareAtPrice: defaultVariant?.compareAtPrice ?? null,
                };
            }),
        );

        return { products, meta: response.meta };
    } catch (error) {
        if (
            isAxiosError<{ message?: unknown }>(error) &&
            typeof error.response?.data?.message === "string"
        ) {
            throw new Error(error.response.data.message);
        }
        if (error instanceof Error) throw error;
        throw new Error("Unable to load products.");
    }
}
