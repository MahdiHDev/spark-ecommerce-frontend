"use client";

import { Button } from "@/components/ui/button";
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
import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import {
    getOrders,
    updateOrderStatus,
    type AdminOrder,
} from "./_actions";
import {
    isOrderStatus,
    ORDER_STATUSES,
    type OrderStatus,
} from "./order.types";

const PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const initialMeta: PaginationMeta = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
};

const statusLabels: Record<OrderStatus, string> = {
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    PROCESSING: "Processing",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
    REFUNDED: "Refunded",
};

const statusStyles: Record<OrderStatus, string> = {
    PENDING: "bg-amber-100 text-amber-800",
    CONFIRMED: "bg-sky-100 text-sky-800",
    PROCESSING: "bg-blue-100 text-blue-800",
    SHIPPED: "bg-violet-100 text-violet-800",
    DELIVERED: "bg-emerald-100 text-emerald-800",
    CANCELLED: "bg-red-100 text-red-800",
    REFUNDED: "bg-muted text-muted-foreground",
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

function formatCurrency(amount: string): string {
    const value = Number(amount);
    if (!Number.isFinite(value)) return "—";
    return `৳ ${value.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}

function formatDate(date: string): string {
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "—";
    return value.toLocaleString("en-BD", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
        year: "numeric",
    });
}

export default function OrdersPage() {
    const [orders, setOrders] = useState<AdminOrder[]>([]);
    const [meta, setMeta] = useState(initialMeta);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");
    const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadOrders() {
            setLoading(true);
            setError("");

            try {
                const response = await getOrders(page, limit);
                if (!isCurrentRequest) return;

                setOrders(response.orders);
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
                        : "Unable to load orders.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadOrders();
        return () => {
            isCurrentRequest = false;
        };
    }, [page, limit, refreshKey]);

    const totalPages = Math.max(1, meta.totalPages);

    async function handleStatusChange(
        order: AdminOrder,
        status: OrderStatus,
    ) {
        if (status === order.status || updatingOrderId !== null) return;

        setUpdatingOrderId(order.id);
        setActionError("");
        setNotice("");

        try {
            const updatedOrder = await updateOrderStatus(order.id, status);
            setOrders((currentOrders) =>
                currentOrders.map((currentOrder) =>
                    currentOrder.id === updatedOrder.id
                        ? updatedOrder
                        : currentOrder,
                ),
            );
            setNotice(
                `Order ${updatedOrder.orderNumber} updated to ${statusLabels[updatedOrder.status]}.`,
            );
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to update the order status.",
            );
        } finally {
            setUpdatingOrderId(null);
        }
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Orders
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Review orders and update their fulfillment status.
                    </p>
                </div>
                <Button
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

            {(error || actionError || notice) && (
                <div className="space-y-2" aria-live="polite">
                    {error && (
                        <div
                            role="alert"
                            className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                        >
                            <AlertCircle className="size-5 shrink-0" />
                            <span>{error}</span>
                            <Button
                                variant="outline"
                                size="sm"
                                className="ml-auto"
                                onClick={() =>
                                    setRefreshKey((current) => current + 1)
                                }
                            >
                                Retry
                            </Button>
                        </div>
                    )}
                    {actionError && (
                        <p
                            role="alert"
                            className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                            {actionError}
                        </p>
                    )}
                    {notice && (
                        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {notice}
                        </p>
                    )}
                </div>
            )}

            <section className="overflow-hidden rounded-lg border bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] text-left text-sm">
                        <thead className="border-b bg-muted/40 text-muted-foreground">
                            <tr>
                                <th className="px-5 py-3 font-medium">Order</th>
                                <th className="px-5 py-3 font-medium">
                                    Customer
                                </th>
                                <th className="px-5 py-3 font-medium">Items</th>
                                <th className="px-5 py-3 font-medium">
                                    Total / Payment
                                </th>
                                <th className="px-5 py-3 font-medium">Status</th>
                                <th className="px-5 py-3 font-medium">
                                    Update status
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {loading ? (
                                Array.from({ length: 5 }, (_, rowIndex) => (
                                    <tr key={rowIndex}>
                                        {Array.from(
                                            { length: 6 },
                                            (_, cellIndex) => (
                                                <td
                                                    key={cellIndex}
                                                    className="px-5 py-4"
                                                >
                                                    <Skeleton className="h-4 w-28" />
                                                </td>
                                            ),
                                        )}
                                    </tr>
                                ))
                            ) : error ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-5 py-12 text-center text-muted-foreground"
                                    >
                                        Orders could not be loaded.
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-5 py-14 text-center"
                                    >
                                        <p className="font-medium">
                                            No orders found
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            New orders will appear here.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => {
                                    const payment = order.payments[0];
                                    const updating =
                                        updatingOrderId === order.id;

                                    return (
                                        <tr
                                            key={order.id}
                                            className="align-top hover:bg-muted/20"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-medium">
                                                    {order.orderNumber}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {formatDate(order.createdAt)}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium">
                                                    {order.shippingName}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {order.user?.email ?? "—"}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {order.shippingPhone}
                                                </p>
                                                <p className="mt-1 max-w-56 text-xs text-muted-foreground">
                                                    {[
                                                        order.shippingAddress,
                                                        order.shippingCity,
                                                        order.shippingCountry,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(", ")}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <ul className="space-y-1">
                                                    {order.items.map((item) => (
                                                        <li
                                                            key={item.id}
                                                            className="max-w-64"
                                                        >
                                                            <span className="font-medium">
                                                                {item.productName}
                                                            </span>
                                                            <span className="text-muted-foreground">
                                                                {" "}
                                                                × {item.quantity}
                                                            </span>
                                                            <p className="text-xs text-muted-foreground">
                                                                {item.sku}
                                                            </p>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium tabular-nums">
                                                    {formatCurrency(
                                                        order.grandTotal,
                                                    )}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {payment
                                                        ? `${payment.method.replaceAll("_", " ")} · ${payment.status}`
                                                        : "No payment"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[order.status]}`}
                                                >
                                                    {statusLabels[order.status]}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <label
                                                    className="sr-only"
                                                    htmlFor={`order-status-${order.id}`}
                                                >
                                                    Update status for{" "}
                                                    {order.orderNumber}
                                                </label>
                                                <div className="flex items-center gap-2">
                                                    <select
                                                        id={`order-status-${order.id}`}
                                                        value={order.status}
                                                        disabled={
                                                            updatingOrderId !==
                                                                null ||
                                                            loading
                                                        }
                                                        onChange={(event) => {
                                                            const status =
                                                                event.target
                                                                    .value;
                                                            if (
                                                                isOrderStatus(
                                                                    status,
                                                                )
                                                            ) {
                                                                void handleStatusChange(
                                                                    order,
                                                                    status,
                                                                );
                                                            }
                                                        }}
                                                        className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                                    >
                                                        {ORDER_STATUSES.map(
                                                            (status) => (
                                                                <option
                                                                    key={status}
                                                                    value={
                                                                        status
                                                                    }
                                                                >
                                                                    {
                                                                        statusLabels[
                                                                            status
                                                                        ]
                                                                    }
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                    {updating && (
                                                        <LoaderCircle
                                                            aria-label="Updating order status"
                                                            className="size-4 animate-spin text-muted-foreground"
                                                        />
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-muted-foreground">
                        {meta.total === 0
                            ? "No orders"
                            : `Page ${page} of ${totalPages} | ${meta.total} orders`}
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
                            htmlFor="orders-page-size"
                            className="text-sm text-muted-foreground"
                        >
                            Rows per page
                        </label>
                        <select
                            id="orders-page-size"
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
        </main>
    );
}