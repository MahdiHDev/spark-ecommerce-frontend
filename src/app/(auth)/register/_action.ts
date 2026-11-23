"use server";

import { httpClient } from "@/lib/axios/httpClient";
import {
    registerSchema,
    type RegisterFormValues,
} from "@/zod/auth.validation";
import { isAxiosError } from "axios";

type RegisterActionResult =
    | { success: true; message: string; email: string }
    | { success: false; message: string };

export async function registerAction(
    payload: RegisterFormValues,
): Promise<RegisterActionResult> {
    const parsedPayload = registerSchema.safeParse(payload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message:
                parsedPayload.error.issues[0]?.message ??
                "Invalid registration details.",
        };
    }

    try {
        const response = await httpClient.post<unknown>("/auth/register", {
            name: parsedPayload.data.name,
            email: parsedPayload.data.email,
            password: parsedPayload.data.password,
        });

        return {
            success: true,
            message: response.message,
            email: parsedPayload.data.email,
        };
    } catch (error) {
        if (isAxiosError<{ message?: unknown }>(error)) {
            const message = error.response?.data?.message;

            if (typeof message === "string") {
                return { success: false, message };
            }

            return {
                success: false,
                message: error.response
                    ? "Unable to create your account."
                    : "Unable to connect. Please try again.",
            };
        }

        throw error;
    }
}