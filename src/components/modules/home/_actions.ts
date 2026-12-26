"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

type CollectionProductsResponse = {
    name: string;
    description: string | null;
    products: {
        product: {
            id: string;
            name: string;
            slug: string;
            images: {
                url: string;
            }[];
            variants: {
                price: string | number;
            }[];
        };
    }[];
};

export type NewArrivalProduct = {
    id: string;
    name: string;
    slug: string;
    image: string | null;
    minPrice: number | null;
    maxPrice: number | null;
};

export type CollectionProduct = NewArrivalProduct;
export type ShoeProduct = CollectionProduct;

export type HomeCollection = {
    name: string;
    description: string | null;
    products: CollectionProduct[];
};

export type ShoeCollection = HomeCollection;

async function getCollection(
    slug: string,
    errorMessage: string,
): Promise<HomeCollection> {
    try {
        const response = await httpClient.get<CollectionProductsResponse>(
            `/collections/slug/${slug}`,
        );

        const { name, description, products } = response.data;

        return {
            name,
            description,
            products: products.map(({ product }) => {
                const prices = product.variants
                    .map((variant) => Number(variant.price))
                    .filter(Number.isFinite)
                    .sort((first, second) => first - second);

                return {
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    image:
                        product.images.find((image) => image.url)?.url ?? null,
                    minPrice: prices[0] ?? null,
                    maxPrice: prices.at(-1) ?? null,
                };
            }),
        };
    } catch (error) {
        if (
            isAxiosError<{ message?: unknown }>(error) &&
            typeof error.response?.data?.message === "string"
        ) {
            throw new Error(error.response.data.message);
        }
        if (error instanceof Error) {
            throw error;
        }
        throw new Error(errorMessage);
    }
}

export async function getNewArrivals(): Promise<NewArrivalProduct[]> {
    const collection = await getCollection(
        "new-arrivals",
        "Unable to load new arrivals.",
    );
    return collection.products;
}

export async function getShoes(): Promise<ShoeCollection> {
    return getCollection("shoes", "Unable to load shoes.");
}

export async function getSeasonalCollection(): Promise<HomeCollection> {
    return getCollection(
        "seasonal-collections",
        "Unable to load the seasonal collection.",
    );
}
