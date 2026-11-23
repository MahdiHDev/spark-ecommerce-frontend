"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { usePathname } from "next/navigation";

type PendingRegistration = {
    email: string;
    password: string;
};

type AuthFlowContextValue = {
    pendingRegistration: PendingRegistration | null;
    setPendingRegistration: Dispatch<
        SetStateAction<PendingRegistration | null>
    >;
};

const AuthFlowContext = createContext<AuthFlowContextValue | null>(null);

export function AuthFlowProvider({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [pendingRegistration, setPendingRegistration] =
        useState<PendingRegistration | null>(null);

    useEffect(() => {
        if (pathname !== "/register" && pathname !== "/verify-otp") {
            setPendingRegistration(null);
        }
    }, [pathname]);

    return (
        <AuthFlowContext.Provider
            value={{ pendingRegistration, setPendingRegistration }}
        >
            {children}
        </AuthFlowContext.Provider>
    );
}

export function useAuthFlow() {
    const context = useContext(AuthFlowContext);

    if (!context) {
        throw new Error("useAuthFlow must be used within AuthFlowProvider.");
    }

    return context;
}
