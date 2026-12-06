"use client";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logoutAction } from "@/services/auth.services";
import { getInitials } from "@/lib/getInitials";
import {
    AUTH_STATE_CHANGED_EVENT,
    useProfileUser,
} from "@/hooks/useProfileUser";
import {
    LayoutDashboard,
    LogIn,
    LogOut,
    MapPin,
    Settings,
    ShoppingBag,
    UserPlus,
    UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function Profilemodel() {
    const router = useRouter();
    const { user, isLoading, clearUser } = useProfileUser();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    console.log(user);

    const displayName = user?.name?.trim() || "My Account";
    const initials = user?.name?.trim() ? getInitials(user.name) : "U";

    const handleLogout = async () => {
        setLogoutError("");
        setIsLoggingOut(true);

        try {
            await logoutAction();
            window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));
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
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        aria-label={
                            user
                                ? `Open account menu for ${displayName}`
                                : "Open account menu"
                        }
                        className={`size-10 shrink-0 rounded-full p-0 text-sm font-semibold   transition hover:text-zinc-300 ${
                            user
                                ? "bg-zinc-200 hover:bg-zinc-200 text-gray-500 hover:text-gray-500"
                                : ""
                        }`}
                    >
                        {user ? (
                            initials
                        ) : (
                            <UserRound
                                className="size-5 shrink-0"
                                strokeWidth={2}
                            />
                        )}
                    </Button>
                }
            />

            <DropdownMenuContent className="w-56 p-2" align="end" side="bottom">
                {isLoading ? (
                    <DropdownMenuGroup>
                        <DropdownMenuLabel>
                            Loading account...
                        </DropdownMenuLabel>
                    </DropdownMenuGroup>
                ) : user ? (
                    <>
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="flex flex-col gap-1">
                                <span className="font-semibold text-foreground">
                                    {displayName}
                                </span>
                                {user.email && (
                                    <span className="font-normal text-muted-foreground">
                                        {user.email}
                                    </span>
                                )}
                            </DropdownMenuLabel>

                            <DropdownMenuItem>
                                <Link
                                    href="/profile"
                                    className="flex w-full items-center gap-2"
                                >
                                    <UserRound className="size-4" />
                                    Profile
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                                <Link
                                    href="/settings"
                                    className="flex w-full items-center gap-2"
                                >
                                    <Settings className="size-4" />
                                    Settings
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                                <Link
                                    href="/address"
                                    className="flex w-full items-center gap-2"
                                >
                                    <MapPin className="size-4" />
                                    Shipping address
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                                <Link
                                    href="/orders"
                                    className="flex w-full items-center gap-2"
                                >
                                    <ShoppingBag className="size-4" />
                                    View Orders
                                </Link>
                            </DropdownMenuItem>

                            {user.role === "ADMIN" && (
                                <DropdownMenuItem>
                                    <Link
                                        href="/dashboard"
                                        className="flex w-full items-center gap-2"
                                    >
                                        <LayoutDashboard className="size-4" />
                                        Dashboard
                                    </Link>
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />

                        <DropdownMenuGroup>
                            <DropdownMenuItem
                                disabled={isLoggingOut}
                                onClick={handleLogout}
                                className="text-destructive focus:text-destructive"
                            >
                                <LogOut className="size-4" />
                                {isLoggingOut ? "Logging out..." : "Log out"}
                            </DropdownMenuItem>
                            {logoutError && (
                                <DropdownMenuLabel
                                    role="alert"
                                    className="whitespace-normal text-destructive"
                                >
                                    {logoutError}
                                </DropdownMenuLabel>
                            )}
                        </DropdownMenuGroup>
                    </>
                ) : (
                    <>
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>Welcome</DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuItem>
                                <Link
                                    href="/login"
                                    className="flex w-full items-center gap-2"
                                >
                                    <LogIn className="size-4" />
                                    Log in
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                                <Link
                                    href="/register"
                                    className="flex w-full items-center gap-2"
                                >
                                    <UserPlus className="size-4" />
                                    Sign up
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
