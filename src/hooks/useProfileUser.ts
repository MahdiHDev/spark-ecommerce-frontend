"use client";

import { getUserInfo } from "@/services/auth.services";
import type { ProfileUser } from "@/types/profile.types";
import { useEffect, useState } from "react";

export function useProfileUser() {
    const [user, setUser] = useState<ProfileUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        getUserInfo()
            .then((userInfo) => {
                if (isMounted) {
                    setUser(userInfo);
                }
            })
            .catch((error: unknown) => {
                console.error("Failed to load profile:", error);
                if (isMounted) {
                    setUser(null);
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    return { user, isLoading, clearUser: () => setUser(null) };
}
