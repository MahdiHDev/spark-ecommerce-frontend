export const USER_ROLES = ["USER", "ADMIN"] as const;
export const USER_STATUSES = ["ACTIVE", "INACTIVE", "BANNED"] as const;
export const USER_SORT_FIELDS = ["name", "email", "createdAt"] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = (typeof USER_STATUSES)[number];
export type UserSortField = (typeof USER_SORT_FIELDS)[number];
export type SortOrder = "asc" | "desc";

export function isUserRole(value: string): value is UserRole {
    return USER_ROLES.some((role) => role === value);
}

export function isUserStatus(value: string): value is UserStatus {
    return USER_STATUSES.some((status) => status === value);
}

export function isUserSortField(value: string): value is UserSortField {
    return USER_SORT_FIELDS.some((field) => field === value);
}

export function isSortOrder(value: string): value is SortOrder {
    return value === "asc" || value === "desc";
}
