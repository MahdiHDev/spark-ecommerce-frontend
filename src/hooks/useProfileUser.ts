"use client";

import { getUserInfo } from "@/services/auth.services";
import type { ProfileUser } from "@/types/profile.types";
import { useEffect, useState } from "react";

export const AUTH_STATE_CHANGED_EVENT = "spark:auth-state-changed";

export function useProfileUser() {
    const [user, setUser] = useState<ProfileUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        async function loadUser() {
            setIsLoading(true);
            try {
                const userInfo = await getUserInfo();
                if (isMounted) {
                    setUser(userInfo);
                }
            } catch (error: unknown) {
                console.error("Failed to load profile:", error);
                if (isMounted) {
                    setUser(null);
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        const handleAuthStateChanged = () => {
            void loadUser();
        };

        void loadUser();
        window.addEventListener(
            AUTH_STATE_CHANGED_EVENT,
            handleAuthStateChanged,
        );

        return () => {
            isMounted = false;
            window.removeEventListener(
                AUTH_STATE_CHANGED_EVENT,
                handleAuthStateChanged,
            );
        };
    }, []);

    return { user, isLoading, clearUser: () => setUser(null) };
}
