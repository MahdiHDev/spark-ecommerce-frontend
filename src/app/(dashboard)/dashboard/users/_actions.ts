"use server";

import { httpClient } from "@/lib/axios/httpClient";
import type { PaginationMeta } from "@/types/api.types";
import { isAxiosError } from "axios";
import {
    isSortOrder,
    isUserRole,
    isUserSortField,
    isUserStatus,
    type SortOrder,
    type UserRole,
    type UserSortField,
    type UserStatus,
} from "./user.types";

export type UserFilters = {
    searchTerm: string;
    role: UserRole | "";
    status: UserStatus | "";
    sortBy: UserSortField;
    sortOrder: SortOrder;
};

export type AdminUser = {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image: string | null;
    role: string;
    status: string;
    needPasswordChange: boolean;
    createdAt: string;
    _count: {
        orders: number;
    };
};

export type UserListQuery = UserFilters & {
    page: number;
    limit: number;
};

export type UpdateUserPayload = {
    role?: UserRole;
    status?: UserStatus;
};

function getUserActionError(error: unknown): Error {
    if (
        isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
    ) {
        return new Error(error.response.data.message);
    }

    if (error instanceof Error) return error;
    return new Error("Unable to load users.");
}

export async function getUsers(
    query: UserListQuery,
): Promise<{ users: AdminUser[]; meta: PaginationMeta }> {
    if (!Number.isInteger(query.page) || query.page < 1) {
        throw new Error("Page must be a positive integer.");
    }
    if (!Number.isInteger(query.limit) || query.limit < 1) {
        throw new Error("Limit must be a positive integer.");
    }
    if (query.role && !isUserRole(query.role)) {
        throw new Error("Choose a valid user role.");
    }
    if (query.status && !isUserStatus(query.status)) {
        throw new Error("Choose a valid user status.");
    }
    if (!isUserSortField(query.sortBy) || !isSortOrder(query.sortOrder)) {
        throw new Error("Choose a valid user sorting option.");
    }

    const params: Record<string, unknown> = {
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
    };
    const searchTerm = query.searchTerm.trim();
    if (searchTerm) params.searchTerm = searchTerm;
    if (query.role) params.role = query.role;
    if (query.status) params.status = query.status;

    try {
        const response = await httpClient.get<AdminUser[]>("/admin/users", {
            params,
        });

        if (!response.meta) {
            throw new Error(
                "The users response did not include pagination data.",
            );
        }

        return { users: response.data, meta: response.meta };
    } catch (error) {
        throw getUserActionError(error);
    }
}

export async function updateUser(
    id: string,
    payload: UpdateUserPayload,
): Promise<void> {
    if (!id.trim()) {
        throw new Error("User ID is required.");
    }

    if (payload.role === undefined && payload.status === undefined) {
        throw new Error("Choose a role or status to update.");
    }
    if (payload.role !== undefined && !isUserRole(payload.role)) {
        throw new Error("Choose a valid user role.");
    }
    if (payload.status !== undefined && !isUserStatus(payload.status)) {
        throw new Error("Choose a valid user status.");
    }

    try {
        await httpClient.patch<AdminUser>(
            `/admin/users/${encodeURIComponent(id)}`,
            payload,
        );
    } catch (error) {
        throw getUserActionError(error);
    }
}
