"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { PaginationMeta } from "@/types/api.types";
import {
    createProductSchema,
    updateProductSchema,
} from "@/zod/product.validation";
import { isAxiosError } from "axios";

export type ProductReference = {
    id: string;
    name: string;
    slug: string;
};

export type AdminProduct = {
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
    brand: ProductReference | null;
    category: ProductReference;
    image: string | null;
    minPrice: number;
    maxPrice: number;
    inStock: boolean;
    isSingleVariant: boolean;
    variantCount: number;
    defaultVariantId: string | null;
};

export type DeletedAdminProduct = AdminProduct & {
    deletedAt: string | null;
};

export type ProductDetails = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    categoryId: string;
    brandId: string | null;
    status: string;
    noVariants: boolean;
    hasVariants: boolean;
    imageAttribute: string | null;
    category: ProductReference;
    brand: { id: string; name: string } | null;
    images: {
        id: string;
        url: string;
        publicId: string;
        type: string;
        optionValueId: string | null;
        groupValue: string | null;
        position: number;
        name: string;
    }[];
    variants: {
        id: string;
        sku: string;
        price: number;
        compareAtPrice: number | null;
        stockQuantity: number;
        position: number;
        attributes: Record<string, string>;
    }[];
    productOptions: {
        id: string;
        name: string;
        productId: string;
        values: { id: string; value: string }[];
    }[];
    createdAt: string;
    updatedAt: string;
};

export type ProductFilters = {
    searchTerm: string;
    categorySlug: string;
    minPrice: string;
    maxPrice: string;
    color: string;
    size: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
};

export type ProductListQuery = ProductFilters & {
    page: number;
    limit: number;
};

export async function getProducts(
    query: ProductListQuery,
): Promise<{ products: AdminProduct[]; meta: PaginationMeta }> {
    if (!Number.isInteger(query.page) || query.page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(query.limit) || query.limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const params: Record<string, unknown> = {
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
    };

    if (query.searchTerm.trim()) params.searchTerm = query.searchTerm.trim();
    if (query.categorySlug) params["category.slug"] = query.categorySlug;
    if (query.minPrice) params.minPrice = query.minPrice;
    if (query.maxPrice) params.maxPrice = query.maxPrice;
    if (query.color.trim()) params["attributes[color]"] = query.color.trim();
    if (query.size.trim()) params["attributes[size]"] = query.size.trim();

    const response = await httpClient.get<AdminProduct[]>(
        "/product/admin/all",
        { params },
    );

    if (!response.meta) {
        throw new Error(
            "The products response did not include pagination data.",
        );
    }

    return { products: response.data, meta: response.meta };
}

export async function getDeletedProducts(
    page: number,
    limit: number,
): Promise<{ products: DeletedAdminProduct[]; meta: PaginationMeta }> {
    if (!Number.isInteger(page) || page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }

    const response = await httpClient.get<DeletedAdminProduct[]>(
        "/product/deleted",
        { params: { page, limit } },
    );

    if (!response.meta) {
        throw new Error(
            "The deleted products response did not include pagination data.",
        );
    }

    return { products: response.data, meta: response.meta };
}

export async function getProductById(id: string): Promise<ProductDetails> {
    if (!id.trim()) {
        throw new Error("Product ID is required.");
    }

    const response = await httpClient.get<ProductDetails>(
        `/product/${encodeURIComponent(id)}`,
    );
    if (!response.data) {
        throw new Error("The product response did not include product data.");
    }

    return response.data;
}

function parseProductPayload(value: FormDataEntryValue | null) {
    if (typeof value !== "string") {
        throw new Error("Product data is required.");
    }

    let payload: unknown;
    try {
        payload = JSON.parse(value);
    } catch {
        throw new Error("Product data must be valid JSON.");
    }

    const parsed = createProductSchema.safeParse(payload);
    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Product data is invalid.",
        );
    }

    return parsed.data;
}

function parseUpdateProductPayload(value: FormDataEntryValue | null) {
    if (typeof value !== "string") {
        throw new Error("Product data is required.");
    }

    let payload: unknown;
    try {
        payload = JSON.parse(value);
    } catch {
        throw new Error("Product data must be valid JSON.");
    }

    const parsed = updateProductSchema.safeParse(payload);
    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Product data is invalid.",
        );
    }

    return parsed.data;
}

function getOptionalImage(
    entry: FormDataEntryValue,
    fieldName: string,
): File | null {
    if (typeof entry === "string") {
        if (!entry.trim()) return null;
        throw new Error(`${fieldName} must be an image file.`);
    }
    if (!entry.name || entry.size === 0) return null;
    if (!entry.type.startsWith("image/")) {
        throw new Error(`${fieldName} must be an image file.`);
    }

    return entry;
}

function getProductActionError(error: unknown): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }
    if (error instanceof Error) return error;
    return new Error("Unable to save the product.");
}

export async function createProduct(formData: FormData): Promise<void> {
    const data = parseProductPayload(formData.get("data"));
    const payload = new FormData();
    payload.append("data", JSON.stringify(data));

    try {
        for (const entry of formData.getAll("productImages")) {
            const image = getOptionalImage(entry, "Product image");
            if (image) payload.append("productImages", image);
        }

        for (const option of data.options) {
            for (const value of option.values) {
                const fieldName = `optionImages:${option.name}:${value}`;
                for (const entry of formData.getAll(fieldName)) {
                    const image = getOptionalImage(entry, fieldName);
                    if (image) payload.append(fieldName, image);
                }
            }
        }

        await httpClient.post<unknown>("/product/", payload);
    } catch (error) {
        throw getProductActionError(error);
    }
}

export async function updateProduct(
    id: string,
    formData: FormData,
): Promise<void> {
    if (!id.trim()) {
        throw new Error("Product ID is required.");
    }

    const data = parseUpdateProductPayload(formData.get("data"));
    const payload = new FormData();
    payload.append("data", JSON.stringify(data));

    try {
        for (const entry of formData.getAll("productImages")) {
            const image = getOptionalImage(entry, "Product image");
            if (image) payload.append("productImages", image);
        }

        for (const option of data.options ?? []) {
            for (const value of option.values ?? []) {
                const fieldName = `optionImages:${option.name}:${value.value}`;
                for (const entry of formData.getAll(fieldName)) {
                    const image = getOptionalImage(entry, fieldName);
                    if (image) payload.append(fieldName, image);
                }
            }
        }

        await httpClient.patch<unknown>(
            `/product/${encodeURIComponent(id)}`,
            payload,
        );
    } catch (error) {
        throw getProductActionError(error);
    }
}

export async function deleteProduct(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Product ID is required.");
    }

    try {
        await httpClient.delete<unknown>(`/product/${encodeURIComponent(id)}`);
    } catch (error) {
        throw getProductActionError(error);
    }
}

export async function restoreProduct(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Product ID is required.");
    }

    try {
        await httpClient.patch<unknown>(
            `/product/restore/${encodeURIComponent(id)}`,
            undefined,
        );
    } catch (error) {
        throw getProductActionError(error);
    }
}
