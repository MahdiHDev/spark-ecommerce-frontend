"use server";

import { httpClient } from "@/lib/axios/httpClient";
import {
    changePasswordSchema,
    type ChangePasswordFormValues,
} from "@/zod/auth.validation";
import { isAxiosError } from "axios";

type ChangePasswordActionResult =
    | { success: true; message: string }
    | { success: false; message: string };

export async function changePasswordAction(
    payload: ChangePasswordFormValues,
): Promise<ChangePasswordActionResult> {
    const parsedPayload = changePasswordSchema.safeParse(payload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message:
                parsedPayload.error.issues[0]?.message ??
                "Enter valid password details.",
        };
    }

    try {
        const response = await httpClient.post<unknown>(
            "/auth/change-password",
            {
                currentPassword: parsedPayload.data.currentPassword,
                newPassword: parsedPayload.data.newPassword,
            },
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
                    ? "Unable to change your password."
                    : "Unable to connect. Please try again.",
            };
        }

        throw error;
    }
}
