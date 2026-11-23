"use server";

import { httpClient } from "@/lib/axios/httpClient";
import {
    verifyEmailSchema,
    type VerifyEmailFormValues,
} from "@/zod/auth.validation";
import { isAxiosError } from "axios";

type VerifyEmailActionResult =
    | { success: true; message: string }
    | { success: false; message: string };

export async function verifyEmailAction(
    payload: VerifyEmailFormValues,
): Promise<VerifyEmailActionResult> {
    const parsedPayload = verifyEmailSchema.safeParse(payload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message:
                parsedPayload.error.issues[0]?.message ??
                "Invalid verification details.",
        };
    }

    try {
        const response = await httpClient.post<unknown>(
            "/auth/verify-email",
            parsedPayload.data,
        );

        return { success: true, message: response.message };
    } catch (error) {
        if (isAxiosError<{ message?: unknown }>(error)) {
            const message = error.response?.data?.message;

            if (typeof message === "string") {
                return { success: false, message };
            }

            return {
                success: false,
                message: error.response
                    ? "Unable to verify your email."
                    : "Unable to connect. Please try again.",
            };
        }

        throw error;
    }
}
