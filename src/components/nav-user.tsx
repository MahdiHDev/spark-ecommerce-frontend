"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar";
import { getInitials } from "@/lib/getInitials";
import { logoutAction } from "@/services/auth.services";
import type { ProfileUser } from "@/types/profile.types";
import {
    ChevronsUpDownIcon,
    LogOutIcon,
    Settings,
    ShoppingBag,
    UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function NavUser({
    user,
    isLoading,
    clearUser,
}: {
    user: ProfileUser | null;
    isLoading: boolean;
    clearUser: () => void;
}) {
    const { isMobile } = useSidebar();
    const router = useRouter();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const displayName =
        user?.name?.trim() || (isLoading ? "Loading account..." : "My Account");
    const initials = user?.name?.trim() ? getInitials(user.name) : "U";

    const handleLogout = async () => {
        setLogoutError("");
        setIsLoggingOut(true);

        try {
            await logoutAction();
            clearUser();
            router.replace("/");
            router.refresh();
        } catch (error) {
            console.error("Failed to log out:", error);
            setLogoutError("Unable to log out. Please try again.");
        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <SidebarMenuButton
                                size="lg"
                                className="aria-expanded:bg-muted"
                            />
                        }
                    >
                        <Avatar>
                            <AvatarFallback>
                                {user?.name?.trim() ? initials : <UserRound />}
                            </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-medium">
                                {displayName}
                            </span>
                            {user?.email && (
                                <span className="truncate text-xs">
                                    {user.email}
                                </span>
                            )}
                        </div>
                        <ChevronsUpDownIcon className="ml-auto size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-[200px] p-2"
                        side={isMobile ? "bottom" : "right"}
                        align="end"
                        sideOffset={4}
                    >
                        {isLoading ? (
                            <DropdownMenuLabel>
                                Loading account...
                            </DropdownMenuLabel>
                        ) : user ? (
                            <>
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel className="p-0 font-normal">
                                        <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                            <Avatar>
                                                <AvatarFallback>
                                                    {user.name?.trim() ? (
                                                        initials
                                                    ) : (
                                                        <UserRound />
                                                    )}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="grid flex-1 text-left text-sm leading-tight">
                                                <span className="truncate font-medium">
                                                    {displayName}
                                                </span>
                                                {user.email && (
                                                    <span className="truncate text-xs">
                                                        {user.email}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </DropdownMenuLabel>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    <DropdownMenuItem>
                                        <Link
                                            href="/profile"
                                            className="flex w-full items-center gap-2"
                                        >
                                            <UserRound />
                                            Profile
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem>
                                        <Link
                                            href="dashboard/settings"
                                            className="flex w-full items-center gap-2"
                                        >
                                            <Settings />
                                            Settings
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem>
                                        <Link
                                            href="/orders"
                                            className="flex w-full items-center gap-2"
                                        >
                                            <ShoppingBag />
                                            View Orders
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    disabled={isLoggingOut}
                                    onClick={handleLogout}
                                    className="text-destructive focus:text-destructive"
                                >
                                    <LogOutIcon />
                                    {isLoggingOut
                                        ? "Logging out..."
                                        : "Log out"}
                                </DropdownMenuItem>
                                {logoutError && (
                                    <DropdownMenuLabel
                                        role="alert"
                                        className="whitespace-normal text-destructive"
                                    >
                                        {logoutError}
                                    </DropdownMenuLabel>
                                )}
                            </>
                        ) : (
                            <DropdownMenuLabel>
                                Account unavailable
                            </DropdownMenuLabel>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
