"use server";

import { cookies } from "next/headers";

export async function setCookie(
    name: string,
    value: string,
    maxAgeInSeconds: number,
): Promise<void> {
    const cookieStore = await cookies();

    cookieStore.set(name, value, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: maxAgeInSeconds,
    });
}
