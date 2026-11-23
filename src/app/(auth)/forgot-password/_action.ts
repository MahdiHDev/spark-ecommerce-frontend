"use server";

import { httpClient } from "@/lib/axios/httpClient";
import {
    forgotPasswordSchema,
    resetPasswordSchema,
    type ForgotPasswordFormValues,
    type ResetPasswordFormValues,
} from "@/zod/auth.validation";
import { isAxiosError } from "axios";

type AuthActionResult =
    | { success: true; message: string }
    | { success: false; message: string };

function getErrorMessage(error: unknown, fallback: string): string {
    if (isAxiosError<{ message?: unknown }>(error)) {
        const message = error.response?.data?.message;

        if (typeof message === "string") {
            return message;
        }

        return error.response
            ? fallback
            : "Unable to connect. Please try again.";
    }

    throw error;
}

export async function requestPasswordResetAction(
    payload: ForgotPasswordFormValues,
): Promise<AuthActionResult> {
    const parsedPayload = forgotPasswordSchema.safeParse(payload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message:
                parsedPayload.error.issues[0]?.message ??
                "Enter a valid email address.",
        };
    }

    try {
        const response = await httpClient.post<unknown>(
            "/auth/forget-password",
            parsedPayload.data,
        );

        return { success: true, message: response.message };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Unable to send a reset code."),
        };
    }
}

export async function resetPasswordAction(
    payload: ResetPasswordFormValues,
): Promise<AuthActionResult> {
    const parsedPayload = resetPasswordSchema.safeParse(payload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message:
                parsedPayload.error.issues[0]?.message ??
                "Enter valid password reset details.",
        };
    }

    try {
        const response = await httpClient.post<unknown>(
            "/auth/reset-password",
            parsedPayload.data,
        );

        return { success: true, message: response.message };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Unable to reset your password."),
        };
    }
}
