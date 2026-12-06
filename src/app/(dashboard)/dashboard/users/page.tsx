"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import type { PaginationMeta } from "@/types/api.types";
import {
    AlertCircle,
    CheckCircle2,
    LoaderCircle,
    Pencil,
    RefreshCw,
    Search,
    X,
    XCircle,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
    getUsers,
    updateUser,
    type AdminUser,
    type UpdateUserPayload,
    type UserFilters,
} from "./_actions";
import {
    isSortOrder,
    isUserRole,
    isUserSortField,
    isUserStatus,
    USER_ROLES,
    USER_SORT_FIELDS,
    USER_STATUSES,
} from "./user.types";

const PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const INITIAL_FILTERS: UserFilters = {
    searchTerm: "",
    role: "",
    status: "",
    sortBy: "createdAt",
    sortOrder: "desc",
};

const initialMeta: PaginationMeta = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
};

const sortLabels: Record<(typeof USER_SORT_FIELDS)[number], string> = {
    name: "Name",
    email: "Email",
    createdAt: "Date joined",
};

function getVisiblePages(
    page: number,
    totalPages: number,
): (number | "ellipsis")[] {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    if (page <= 3) {
        return [1, 2, 3, 4, "ellipsis", totalPages];
    }
    if (page >= totalPages - 2) {
        return [
            1,
            "ellipsis",
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages,
        ];
    }
    return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages];
}

function formatDate(date: string): string {
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "—";
    return value.toLocaleDateString("en-BD", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
    });
}

function getInitials(name: string): string {
    const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
    return initials || "?";
}

function getStatusStyles(status: string): string {
    switch (status) {
        case "ACTIVE":
            return "bg-emerald-100 text-emerald-800";
        case "INACTIVE":
            return "bg-amber-100 text-amber-800";
        case "BANNED":
            return "bg-red-100 text-red-800";
        default:
            return "bg-muted text-muted-foreground";
    }
}

export default function UsersPage() {
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [meta, setMeta] = useState(initialMeta);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
    const [draftRole, setDraftRole] = useState("");
    const [draftStatus, setDraftStatus] = useState("");
    const [savingUserId, setSavingUserId] = useState<string | null>(null);
    const [saveError, setSaveError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadUsers() {
            setLoading(true);
            setError("");

            try {
                const response = await getUsers({
                    page,
                    limit,
                    ...filters,
                });
                if (!isCurrentRequest) return;

                setUsers(response.users);
                setMeta(response.meta);
                setPage(
                    Math.min(
                        response.meta.page,
                        Math.max(1, response.meta.totalPages),
                    ),
                );
            } catch (caught) {
                if (!isCurrentRequest) return;
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load users.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadUsers();
        return () => {
            isCurrentRequest = false;
        };
    }, [page, limit, filters, refreshKey]);

    const totalPages = Math.max(1, meta.totalPages);

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFilters({
            ...draftFilters,
            searchTerm: draftFilters.searchTerm.trim(),
        });
        setPage(1);
    }

    function clearFilters() {
        setDraftFilters(INITIAL_FILTERS);
        setFilters(INITIAL_FILTERS);
        setPage(1);
    }

    function openUserEditor(user: AdminUser) {
        setSelectedUser(user);
        setDraftRole(user.role);
        setDraftStatus(user.status);
        setSaveError("");
        setNotice("");
    }

    async function handleUserUpdate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedUser || savingUserId !== null) return;

        const payload: UpdateUserPayload = {};
        if (draftRole !== selectedUser.role) {
            if (!isUserRole(draftRole)) {
                setSaveError("Choose a valid user role.");
                return;
            }
            payload.role = draftRole;
        }
        if (draftStatus !== selectedUser.status) {
            if (!isUserStatus(draftStatus)) {
                setSaveError("Choose a valid user status.");
                return;
            }
            payload.status = draftStatus;
        }
        if (Object.keys(payload).length === 0) return;

        setSavingUserId(selectedUser.id);
        setSaveError("");
        setNotice("");

        try {
            await updateUser(selectedUser.id, payload);
            setUsers((currentUsers) =>
                currentUsers.map((user) =>
                    user.id === selectedUser.id
                        ? {
                              ...user,
                              role: draftRole,
                              status: draftStatus,
                          }
                        : user,
                ),
            );
            setNotice(`Updated ${selectedUser.name}'s account.`);
            setSelectedUser(null);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setSaveError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to update this user.",
            );
        } finally {
            setSavingUserId(null);
        }
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Users
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Search, filter, sort, and review registered users.
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRefreshKey((current) => current + 1)}
                    disabled={loading}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={loading ? "animate-spin" : undefined}
                    />
                    Refresh
                </Button>
            </div>

            <form
                onSubmit={applyFilters}
                className="space-y-4 rounded-lg border bg-card p-4 md:p-5"
            >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <div className="space-y-2 sm:col-span-2">
                        <label
                            htmlFor="users-search"
                            className="text-sm font-medium"
                        >
                            Search users
                        </label>
                        <input
                            id="users-search"
                            value={draftFilters.searchTerm}
                            onChange={(event) =>
                                setDraftFilters((current) => ({
                                    ...current,
                                    searchTerm: event.target.value,
                                }))
                            }
                            placeholder="Search by name or email"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="users-role-filter"
                            className="text-sm font-medium"
                        >
                            Role
                        </label>
                        <select
                            id="users-role-filter"
                            value={draftFilters.role}
                            onChange={(event) => {
                                const role = event.target.value;
                                setDraftFilters((current) => ({
                                    ...current,
                                    role: isUserRole(role) ? role : "",
                                }));
                            }}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">All roles</option>
                            {USER_ROLES.map((role) => (
                                <option key={role} value={role}>
                                    {role === "ADMIN" ? "Admin" : "User"}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="users-status-filter"
                            className="text-sm font-medium"
                        >
                            Status
                        </label>
                        <select
                            id="users-status-filter"
                            value={draftFilters.status}
                            onChange={(event) => {
                                const status = event.target.value;
                                setDraftFilters((current) => ({
                                    ...current,
                                    status: isUserStatus(status) ? status : "",
                                }));
                            }}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">All statuses</option>
                            {USER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                    {status.charAt(0) +
                                        status.slice(1).toLowerCase()}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="users-sort-by"
                            className="text-sm font-medium"
                        >
                            Sort by
                        </label>
                        <div className="flex gap-2">
                            <select
                                id="users-sort-by"
                                value={draftFilters.sortBy}
                                onChange={(event) => {
                                    const sortBy = event.target.value;
                                    if (isUserSortField(sortBy)) {
                                        setDraftFilters((current) => ({
                                            ...current,
                                            sortBy,
                                        }));
                                    }
                                }}
                                className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                {USER_SORT_FIELDS.map((field) => (
                                    <option key={field} value={field}>
                                        {sortLabels[field]}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label="Sort direction"
                                value={draftFilters.sortOrder}
                                onChange={(event) => {
                                    const sortOrder = event.target.value;
                                    if (isSortOrder(sortOrder)) {
                                        setDraftFilters((current) => ({
                                            ...current,
                                            sortOrder,
                                        }));
                                    }
                                }}
                                className="h-10 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <option value="desc">Desc</option>
                                <option value="asc">Asc</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={clearFilters}
                        disabled={loading}
                    >
                        <X aria-hidden="true" />
                        Clear
                    </Button>
                    <Button type="submit" disabled={loading}>
                        <Search aria-hidden="true" />
                        Apply
                    </Button>
                </div>
            </form>

            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                >
                    <AlertCircle className="size-5 shrink-0" />
                    <span>{error}</span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="ml-auto"
                        onClick={() => setRefreshKey((current) => current + 1)}
                        disabled={loading}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {notice && (
                <p
                    role="status"
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                    {notice}
                </p>
            )}

            <section className="overflow-hidden rounded-lg border bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className="border-b bg-muted/40 text-muted-foreground">
                            <tr>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    User
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Role
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Status
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Email
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Orders
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Account
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Joined
                                </th>
                                <th scope="col" className="px-5 py-3 font-medium">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {loading ? (
                                Array.from({ length: 5 }, (_, rowIndex) => (
                                    <tr key={rowIndex}>
                                        {Array.from(
                                            { length: 8 },
                                            (_, cellIndex) => (
                                                <td
                                                    key={cellIndex}
                                                    className="px-5 py-4"
                                                >
                                                    <Skeleton className="h-4 w-24" />
                                                </td>
                                            ),
                                        )}
                                    </tr>
                                ))
                            ) : error ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-5 py-12 text-center text-muted-foreground"
                                    >
                                        Users could not be loaded.
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-5 py-14 text-center"
                                    >
                                        <p className="font-medium">
                                            No users found
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {filters.searchTerm ||
                                            filters.role ||
                                            filters.status
                                                ? "No users match your search or filters."
                                                : "Registered users will appear here."}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                users.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="hover:bg-muted/20"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                {user.image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element -- Profile images are supplied by the API.
                                                    <img
                                                        src={user.image}
                                                        alt=""
                                                        width={44}
                                                        height={44}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="size-11 shrink-0 rounded-full border object-cover"
                                                    />
                                                ) : (
                                                    <span
                                                        aria-hidden="true"
                                                        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium"
                                                    >
                                                        {getInitials(user.name)}
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="font-medium">
                                                        {user.name}
                                                    </p>
                                                    <p className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
                                                        {user.email}
                                                    </p>
                                                    <p className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
                                                        ID: {user.id}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyles(user.status)}`}
                                            >
                                                {user.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            {user.emailVerified ? (
                                                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                                                    <CheckCircle2
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Verified
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                                    <XCircle
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Unverified
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 tabular-nums">
                                            {user._count.orders.toLocaleString()}
                                        </td>
                                        <td className="px-5 py-4">
                                            {user.needPasswordChange ? (
                                                <span className="text-xs font-medium text-amber-700">
                                                    Password change needed
                                                </span>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    Normal
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-muted-foreground">
                                            {formatDate(user.createdAt)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    openUserEditor(user)
                                                }
                                            >
                                                <Pencil aria-hidden="true" />
                                                Edit
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-muted-foreground">
                        {meta.total === 0
                            ? "No users"
                            : `Page ${page} of ${totalPages} | ${meta.total} users`}
                    </p>
                    <Pagination className="mx-0 w-auto justify-end">
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    href={`?page=${Math.max(1, page - 1)}`}
                                    aria-disabled={loading || page <= 1}
                                    className={
                                        loading || page <= 1
                                            ? "pointer-events-none opacity-50"
                                            : undefined
                                    }
                                    tabIndex={
                                        loading || page <= 1 ? -1 : undefined
                                    }
                                    onClick={(event) => {
                                        event.preventDefault();
                                        if (!loading && page > 1) {
                                            setPage(page - 1);
                                        }
                                    }}
                                />
                            </PaginationItem>
                            {getVisiblePages(page, totalPages).map(
                                (pageItem, index) => (
                                    <PaginationItem
                                        key={`${pageItem}-${index}`}
                                    >
                                        {pageItem === "ellipsis" ? (
                                            <PaginationEllipsis />
                                        ) : (
                                            <PaginationLink
                                                href={`?page=${pageItem}`}
                                                isActive={pageItem === page}
                                                aria-disabled={loading}
                                                tabIndex={
                                                    loading ? -1 : undefined
                                                }
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    if (
                                                        !loading &&
                                                        pageItem !== page
                                                    ) {
                                                        setPage(pageItem);
                                                    }
                                                }}
                                            >
                                                {pageItem}
                                            </PaginationLink>
                                        )}
                                    </PaginationItem>
                                ),
                            )}
                            <PaginationItem>
                                <PaginationNext
                                    href={`?page=${Math.min(totalPages, page + 1)}`}
                                    aria-disabled={
                                        loading || page >= totalPages
                                    }
                                    className={
                                        loading || page >= totalPages
                                            ? "pointer-events-none opacity-50"
                                            : undefined
                                    }
                                    tabIndex={
                                        loading || page >= totalPages
                                            ? -1
                                            : undefined
                                    }
                                    onClick={(event) => {
                                        event.preventDefault();
                                        if (!loading && page < totalPages) {
                                            setPage(page + 1);
                                        }
                                    }}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                    <div className="flex items-center gap-2">
                        <label
                            htmlFor="users-page-size"
                            className="text-sm text-muted-foreground"
                        >
                            Rows per page
                        </label>
                        <select
                            id="users-page-size"
                            value={limit}
                            onChange={(event) => {
                                setLimit(Number(event.target.value));
                                setPage(1);
                            }}
                            disabled={loading}
                            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                        >
                            {PAGE_SIZE_OPTIONS.map((option) => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            <Dialog
                open={selectedUser !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedUser(null);
                }}
            >
                {selectedUser && (
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader className="pr-8">
                            <DialogTitle>Update user</DialogTitle>
                            <DialogDescription>
                                Change the role or account status for{" "}
                                {selectedUser.name}.
                            </DialogDescription>
                        </DialogHeader>
                        <form
                            onSubmit={handleUserUpdate}
                            className="space-y-5"
                        >
                            <div className="rounded-lg border bg-muted/20 p-4">
                                <p className="font-medium">
                                    {selectedUser.name}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {selectedUser.email}
                                </p>
                            </div>
                            <div className="space-y-2">
                                <label
                                    htmlFor="edit-user-role"
                                    className="text-sm font-medium"
                                >
                                    Role
                                </label>
                                <select
                                    id="edit-user-role"
                                    value={draftRole}
                                    onChange={(event) => {
                                        const role = event.target.value;
                                        if (isUserRole(role)) {
                                            setDraftRole(role);
                                        }
                                    }}
                                    disabled={savingUserId !== null}
                                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                >
                                    {!isUserRole(draftRole) && (
                                        <option value={draftRole}>
                                            {draftRole}
                                        </option>
                                    )}
                                    {USER_ROLES.map((role) => (
                                        <option key={role} value={role}>
                                            {role === "ADMIN" ? "Admin" : "User"}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label
                                    htmlFor="edit-user-status"
                                    className="text-sm font-medium"
                                >
                                    Status
                                </label>
                                <select
                                    id="edit-user-status"
                                    value={draftStatus}
                                    onChange={(event) => {
                                        const status = event.target.value;
                                        if (isUserStatus(status)) {
                                            setDraftStatus(status);
                                        }
                                    }}
                                    disabled={savingUserId !== null}
                                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                >
                                    {!isUserStatus(draftStatus) && (
                                        <option value={draftStatus}>
                                            {draftStatus}
                                        </option>
                                    )}
                                    {USER_STATUSES.map((status) => (
                                        <option key={status} value={status}>
                                            {status.charAt(0) +
                                                status.slice(1).toLowerCase()}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {saveError && (
                                <p
                                    role="alert"
                                    className="text-sm text-red-600"
                                >
                                    {saveError}
                                </p>
                            )}
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setSelectedUser(null)}
                                    disabled={savingUserId !== null}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={
                                        savingUserId !== null ||
                                        (draftRole === selectedUser.role &&
                                            draftStatus === selectedUser.status)
                                    }
                                >
                                    {savingUserId === selectedUser.id ? (
                                        <LoaderCircle
                                            aria-hidden="true"
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <CheckCircle2 aria-hidden="true" />
                                    )}
                                    Save changes
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                )}
            </Dialog>
        </main>
    );
}