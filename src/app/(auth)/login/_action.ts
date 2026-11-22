"use server";

import { loginSchema, type LoginFormValues } from "@/zod/auth.validation";
import { httpClient } from "@/lib/axios/httpClient";
import { setTokenInCookies } from "@/lib/tokenUtils";
import { isAxiosError } from "axios";

interface LoginResponseData {
    accessToken?: string;
    refreshToken?: string;
    token?: string;
}

type LoginActionResult =
    | { success: true; message: string }
    | { success: false; message: string };

export async function loginAction(
    payload: LoginFormValues,
): Promise<LoginActionResult> {
    const parsedPayload = loginSchema.safeParse(payload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message: parsedPayload.error.issues[0]?.message ?? "Invalid login details.",
        };
    }

    try {
        const response = await httpClient.post<LoginResponseData>(
            "/auth/login",
            parsedPayload.data,
        );
        const { accessToken, refreshToken, token } = response.data;

        if (!accessToken || !refreshToken) {
            return {
                success: false,
                message: "The login response did not include authentication tokens.",
            };
        }

        await setTokenInCookies("accessToken", accessToken);
        await setTokenInCookies("refreshToken", refreshToken);

        if (token) {
            await setTokenInCookies("better-auth.session_token", token);
        }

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
                    ? "Invalid email or password."
                    : "Unable to connect. Please try again.",
            };
        }

        throw error;
    }
}