import { envVariables } from "@/lib/env";
import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

interface AuthUser {
    userId: string;
    role: string;
    email: string;
}

interface RefreshedTokens {
    accessToken: string;
    refreshToken: string;
    token?: string;
}

const API_BASE_URL = envVariables.NEXT_PUBLIC_API_URL.replace(/\/+$/, "");

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function getTokenMaxAge(token: string): number {
    const payload = jwt.decode(token);

    if (
        typeof payload === "object" &&
        payload !== null &&
        typeof payload.exp === "number"
    ) {
        return Math.max(1, payload.exp - Math.floor(Date.now() / 1000));
    }

    return 60 * 60 * 24;
}

async function getUser(
    accessToken: string,
    sessionToken?: string,
): Promise<AuthUser | null> {
    const cookieHeader = [
        `accessToken=${accessToken}`,
        sessionToken ? `better-auth.session_token=${sessionToken}` : null,
    ]
        .filter(Boolean)
        .join("; ");

    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: { Cookie: cookieHeader },
            cache: "no-store",
        });

        if (!response.ok) {
            if (response.status !== 401 && response.status !== 403) {
                console.error(
                    "Failed to verify the login session:",
                    response.status,
                    response.statusText,
                );
            }
            return null;
        }

        const body: unknown = await response.json();
        if (!isRecord(body) || body.success !== true || !isRecord(body.data)) {
            return null;
        }

        const { userId, role, email } = body.data;
        if (
            typeof userId !== "string" ||
            typeof role !== "string" ||
            typeof email !== "string"
        ) {
            return null;
        }

        return { userId, role, email };
    } catch (error) {
        console.error("Failed to verify the login session:", error);
        return null;
    }
}

async function refreshTokens(
    refreshToken: string,
): Promise<RefreshedTokens | null> {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Cookie: `refreshToken=${refreshToken}`,
            },
            cache: "no-store",
        });

        if (!response.ok) {
            if (response.status !== 401 && response.status !== 403) {
                console.error(
                    "Failed to refresh the login session:",
                    response.status,
                    response.statusText,
                );
            }
            return null;
        }

        const body: unknown = await response.json();
        if (!isRecord(body) || body.success !== true || !isRecord(body.data)) {
            return null;
        }

        const { accessToken, refreshToken: nextRefreshToken, token } = body.data;
        if (typeof accessToken !== "string") {
            return null;
        }

        return {
            accessToken,
            refreshToken:
                typeof nextRefreshToken === "string"
                    ? nextRefreshToken
                    : refreshToken,
            ...(typeof token === "string" ? { token } : {}),
        };
    } catch (error) {
        console.error("Failed to refresh the login session:", error);
        return null;
    }
}

function setAuthCookies(
    response: NextResponse,
    tokens: RefreshedTokens | null,
): NextResponse {
    if (!tokens) {
        return response;
    }

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
        path: "/",
    };

    response.cookies.set("accessToken", tokens.accessToken, {
        ...cookieOptions,
        maxAge: getTokenMaxAge(tokens.accessToken),
    });
    response.cookies.set("refreshToken", tokens.refreshToken, {
        ...cookieOptions,
        maxAge: getTokenMaxAge(tokens.refreshToken),
    });

    if (tokens.token) {
        response.cookies.set("better-auth.session_token", tokens.token, {
            ...cookieOptions,
            maxAge: 60 * 60 * 24,
        });
    }

    return response;
}

function continueRequest(
    request: NextRequest,
    tokens: RefreshedTokens | null,
): NextResponse {
    const requestHeaders = new Headers(request.headers);
    if (tokens) {
        requestHeaders.set("x-token-refreshed", "1");
    }

    return setAuthCookies(
        NextResponse.next({ request: { headers: requestHeaders } }),
        tokens,
    );
}

function redirectToLogin(request: NextRequest): NextResponse {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
        "redirect",
        `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(loginUrl);
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
    const { pathname } = request.nextUrl;
    const isDashboardRoute =
        pathname === "/dashboard" || pathname.startsWith("/dashboard/");
    const isAuthRoute = pathname === "/login" || pathname === "/register";
    const accessToken = request.cookies.get("accessToken")?.value;
    const refreshToken = request.cookies.get("refreshToken")?.value;
    const sessionToken = request.cookies.get(
        "better-auth.session_token",
    )?.value;

    let user = accessToken
        ? await getUser(accessToken, sessionToken)
        : null;
    let refreshed: RefreshedTokens | null = null;

    if (!user && accessToken && refreshToken) {
        refreshed = await refreshTokens(refreshToken);
        if (refreshed) {
            user = await getUser(
                refreshed.accessToken,
                refreshed.token ?? sessionToken,
            );
        }
    }

    if (isDashboardRoute) {
        if (!user) {
            return setAuthCookies(redirectToLogin(request), refreshed);
        }

        if (user.role !== "ADMIN") {
            return setAuthCookies(
                NextResponse.redirect(new URL("/", request.url)),
                refreshed,
            );
        }
    }

    if (isAuthRoute && user) {
        const destination = user.role === "ADMIN" ? "/dashboard" : "/";
        return setAuthCookies(
            NextResponse.redirect(new URL(destination, request.url)),
            refreshed,
        );
    }

    return continueRequest(request, refreshed);
}

export const config = {
    matcher: ["/dashboard/:path*", "/login", "/register"],
};