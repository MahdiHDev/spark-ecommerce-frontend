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
    Eye,
    LoaderCircle,
    Package,
    RefreshCw,
    Search,
    X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
    getOrders,
    updateOrderStatus,
    type AdminOrder,
    type OrderFilters,
} from "./_actions";
import {
    isOrderStatus,
    ORDER_STATUSES,
    type OrderStatus,
} from "./order.types";

const PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const INITIAL_FILTERS: OrderFilters = {
    searchTerm: "",
    status: "",
    userId: "",
};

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
    const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");
    const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadOrders() {
            setLoading(true);
            setError("");

            try {
                const response = await getOrders(page, limit, filters);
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
    }, [page, limit, refreshKey, filters]);

    const totalPages = Math.max(1, meta.totalPages);

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFilters({
            searchTerm: draftFilters.searchTerm.trim(),
            status: draftFilters.status,
            userId: draftFilters.userId.trim(),
        });
        setPage(1);
    }

    function clearFilters() {
        setDraftFilters(INITIAL_FILTERS);
        setFilters(INITIAL_FILTERS);
        setPage(1);
    }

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
            setSelectedOrder((currentOrder) =>
                currentOrder?.id === updatedOrder.id
                    ? updatedOrder
                    : currentOrder,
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
                        Search, filter, and update your order fulfillment.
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

            <form
                onSubmit={applyFilters}
                className="space-y-4 rounded-lg border bg-card p-4 md:p-5"
            >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="space-y-2 sm:col-span-2">
                        <label
                            htmlFor="orders-search"
                            className="text-sm font-medium"
                        >
                            Search orders
                        </label>
                        <input
                            id="orders-search"
                            value={draftFilters.searchTerm}
                            onChange={(event) =>
                                setDraftFilters((current) => ({
                                    ...current,
                                    searchTerm: event.target.value,
                                }))
                            }
                            placeholder="Order number, customer name, or email"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="orders-status-filter"
                            className="text-sm font-medium"
                        >
                            Status
                        </label>
                        <select
                            id="orders-status-filter"
                            value={draftFilters.status}
                            onChange={(event) => {
                                const status = event.target.value;
                                setDraftFilters((current) => ({
                                    ...current,
                                    status: isOrderStatus(status) ? status : "",
                                }));
                            }}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">All statuses</option>
                            {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                    {statusLabels[status]}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="orders-customer-id-filter"
                            className="text-sm font-medium"
                        >
                            Customer ID
                        </label>
                        <input
                            id="orders-customer-id-filter"
                            value={draftFilters.userId}
                            onChange={(event) =>
                                setDraftFilters((current) => ({
                                    ...current,
                                    userId: event.target.value,
                                }))
                            }
                            placeholder="Filter by customer ID"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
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
                        Apply filters
                    </Button>
                </div>
            </form>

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
                    <table className="w-full min-w-[1150px] text-left text-sm">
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
                                <th className="px-5 py-3 font-medium">
                                    Details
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
                                        colSpan={7}
                                        className="px-5 py-12 text-center text-muted-foreground"
                                    >
                                        Orders could not be loaded.
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-5 py-14 text-center"
                                    >
                                        <p className="font-medium">
                                            No orders found
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {filters.searchTerm ||
                                            filters.status ||
                                            filters.userId
                                                ? "No orders match your search or filters."
                                                : "New orders will appear here."}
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
                                            <td className="px-5 py-4">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setSelectedOrder(order)
                                                    }
                                                >
                                                    <Eye aria-hidden="true" />
                                                    View
                                                </Button>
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

            <Dialog
                open={selectedOrder !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedOrder(null);
                }}
            >
                {selectedOrder && (
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                        <DialogHeader className="pr-8">
                            <DialogTitle className="text-lg">
                                Order {selectedOrder.orderNumber}
                            </DialogTitle>
                            <DialogDescription>
                                Placed {formatDate(selectedOrder.createdAt)}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-6">
                            <section aria-label="Order status and customer">
                                <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            Order status
                                        </p>
                                        <span
                                            className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[selectedOrder.status]}`}
                                        >
                                            {statusLabels[selectedOrder.status]}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            Customer
                                        </p>
                                        <p className="mt-2 font-medium">
                                            {selectedOrder.user?.name ??
                                                selectedOrder.shippingName}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {selectedOrder.user?.email ?? "—"}
                                        </p>
                                        {selectedOrder.user?.id && (
                                            <p className="mt-1 break-all text-xs text-muted-foreground">
                                                Customer ID:{" "}
                                                {selectedOrder.user.id}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>

                            <section aria-labelledby="order-items-heading">
                                <h3
                                    id="order-items-heading"
                                    className="mb-3 font-semibold"
                                >
                                    Items ({selectedOrder.items.length})
                                </h3>
                                <div className="divide-y rounded-lg border">
                                    {selectedOrder.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="grid gap-4 p-4 sm:grid-cols-[minmax(240px,320px)_minmax(0,1fr)] sm:items-center"
                                        >
                                            <div className="aspect-square w-full max-w-[320px] overflow-hidden rounded-lg border bg-muted/20">
                                                {item.image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element -- Product images are provided by the API.
                                                    <img
                                                        src={item.image}
                                                        alt={item.productName}
                                                        width={320}
                                                        height={320}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="size-full object-contain"
                                                    />
                                                ) : (
                                                    <div
                                                        aria-label={`${item.productName} has no image`}
                                                        className="flex size-full items-center justify-center text-muted-foreground"
                                                    >
                                                        <Package className="size-10" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-medium">
                                                    {item.productName}
                                                </p>
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    SKU: {item.sku}
                                                </p>
                                                <p className="mt-3 text-sm text-muted-foreground">
                                                    {formatCurrency(
                                                        item.unitPrice,
                                                    )}{" "}
                                                    × {item.quantity}
                                                </p>
                                                <p className="mt-2 text-lg font-semibold tabular-nums">
                                                    {formatCurrency(item.totalPrice)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <div className="grid gap-6 sm:grid-cols-2">
                                <section aria-labelledby="shipping-heading">
                                    <h3
                                        id="shipping-heading"
                                        className="mb-3 font-semibold"
                                    >
                                        Shipping
                                    </h3>
                                    <div className="space-y-1 rounded-lg border p-4 text-sm">
                                        <p className="font-medium">
                                            {selectedOrder.shippingName}
                                        </p>
                                        <p>{selectedOrder.shippingPhone}</p>
                                        <p className="text-muted-foreground">
                                            {selectedOrder.shippingAddress}
                                            {selectedOrder.shippingCity
                                                ? `, ${selectedOrder.shippingCity}`
                                                : ""}
                                            {selectedOrder.shippingPostalCode
                                                ? ` ${selectedOrder.shippingPostalCode}`
                                                : ""}
                                            {selectedOrder.shippingCountry
                                                ? `, ${selectedOrder.shippingCountry}`
                                                : ""}
                                        </p>
                                    </div>
                                </section>

                                <section aria-labelledby="payment-heading">
                                    <h3
                                        id="payment-heading"
                                        className="mb-3 font-semibold"
                                    >
                                        Payment
                                    </h3>
                                    {selectedOrder.payments.length ? (
                                        <div className="space-y-3">
                                            {selectedOrder.payments.map(
                                                (payment) => (
                                                    <div
                                                        key={payment.id}
                                                        className="rounded-lg border p-4 text-sm"
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div>
                                                                <p className="font-medium">
                                                                    {payment.method.replaceAll(
                                                                        "_",
                                                                        " ",
                                                                    )}
                                                                </p>
                                                                {payment.provider && (
                                                                    <p className="text-xs text-muted-foreground">
                                                                        {
                                                                            payment.provider
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                            <span className="rounded-full bg-muted px-2 py-1 text-xs">
                                                                {payment.status}
                                                            </span>
                                                        </div>
                                                        <p className="mt-2 font-medium tabular-nums">
                                                            {formatCurrency(
                                                                payment.amount,
                                                            )}
                                                        </p>
                                                        {payment.transactionId && (
                                                            <p className="mt-1 break-all text-xs text-muted-foreground">
                                                                Transaction:{" "}
                                                                {
                                                                    payment.transactionId
                                                                }
                                                            </p>
                                                        )}
                                                        {payment.paidAt && (
                                                            <p className="mt-1 text-xs text-muted-foreground">
                                                                Paid{" "}
                                                                {formatDate(
                                                                    payment.paidAt,
                                                                )}
                                                            </p>
                                                        )}
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    ) : (
                                        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                                            No payment records.
                                        </p>
                                    )}
                                </section>
                            </div>

                            <section aria-labelledby="order-total-heading">
                                <h3
                                    id="order-total-heading"
                                    className="mb-3 font-semibold"
                                >
                                    Order total
                                </h3>
                                <dl className="space-y-2 rounded-lg border p-4 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-muted-foreground">
                                            Subtotal
                                        </dt>
                                        <dd className="tabular-nums">
                                            {formatCurrency(
                                                selectedOrder.subtotal,
                                            )}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-muted-foreground">
                                            Discount
                                        </dt>
                                        <dd className="tabular-nums">
                                            −
                                            {formatCurrency(
                                                selectedOrder.discountTotal,
                                            )}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-muted-foreground">
                                            Shipping
                                        </dt>
                                        <dd className="tabular-nums">
                                            {formatCurrency(
                                                selectedOrder.shippingFee,
                                            )}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-muted-foreground">
                                            Tax
                                        </dt>
                                        <dd className="tabular-nums">
                                            {formatCurrency(selectedOrder.tax)}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-4 border-t pt-2 font-semibold">
                                        <dt>Total</dt>
                                        <dd className="tabular-nums">
                                            {formatCurrency(
                                                selectedOrder.grandTotal,
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            </section>
                        </div>

                        <DialogFooter showCloseButton />
                    </DialogContent>
                )}
            </Dialog>
        </main>
    );
}