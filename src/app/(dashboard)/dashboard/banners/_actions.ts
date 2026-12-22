"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { isAxiosError } from "axios";

export type BannerImage = {
    id: string;
    url: string;
    position: number;
};

function getBannerActionError(error: unknown): Error {
    if (isAxiosError<{ message?: unknown }>(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string") {
            return new Error(message);
        }

        return new Error(
            error.response
                ? "Unable to complete the banner request."
                : "Unable to connect. Please try again.",
        );
    }

    if (error instanceof Error) {
        return error;
    }

    return new Error("Unable to complete the banner request.");
}

export async function getBannerImages(): Promise<BannerImage[]> {
    try {
        const response = await httpClient.get<BannerImage[]>("/banners/");
        return response.data;
    } catch (error) {
        throw getBannerActionError(error);
    }
}

export async function uploadBannerImages(
    formData: FormData,
): Promise<BannerImage[]> {
    const files = formData.getAll("bannerImages");

    if (files.length === 0) {
        throw new Error("Choose at least one banner image to upload.");
    }

    if (
        files.some(
            (file) =>
                typeof file === "string" ||
                file.size === 0 ||
                !file.type.startsWith("image/"),
        )
    ) {
        throw new Error("Choose valid image files to upload.");
    }

    const payload = new FormData();
    for (const file of files) {
        if (typeof file !== "string") {
            payload.append("bannerImages", file, file.name);
        }
    }

    try {
        const response = await httpClient.post<BannerImage[]>(
            "/banners/",
            payload,
        );
        return response.data;
    } catch (error) {
        throw getBannerActionError(error);
    }
}

export async function updateBannerPositions(
    positions: number[],
): Promise<void> {
    if (
        positions.some(
            (position) => !Number.isInteger(position) || position < 0,
        )
    ) {
        throw new Error("Banner positions must be non-negative integers.");
    }

    try {
        await httpClient.patch<unknown>("/banners/positions", { positions });
    } catch (error) {
        throw getBannerActionError(error);
    }
}

export async function deleteBannerImage(id: string): Promise<void> {
    if (!id.trim()) {
        throw new Error("Banner image ID is required.");
    }

    try {
        await httpClient.delete<unknown>(
            `/banners/${encodeURIComponent(id)}`,
        );
    } catch (error) {
        throw getBannerActionError(error);
    }
}
