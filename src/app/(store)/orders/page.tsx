"use client";

import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Clock3,
    Package,
    RefreshCw,
    Search,
    ShoppingBag,
    Truck,
    XCircle,
} from "lucide-react";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";
import {
    getCustomerOrders,
    type CustomerOrder,
    type CustomerOrderStatus,
} from "./_actions";

type StatusFilter = CustomerOrderStatus | "ALL";

const filters: { label: string; value: StatusFilter }[] = [
    { label: "All orders", value: "ALL" },
    { label: "Pending", value: "PENDING" },
    { label: "Confirmed", value: "CONFIRMED" },
    { label: "Processing", value: "PROCESSING" },
    { label: "Shipped", value: "SHIPPED" },
    { label: "Delivered", value: "DELIVERED" },
    { label: "Cancelled", value: "CANCELLED" },
    { label: "Refunded", value: "REFUNDED" },
];

const statusStyles: Record<CustomerOrderStatus, string> = {
    PENDING: "bg-amber-50 text-amber-800",
    CONFIRMED: "bg-blue-50 text-blue-800",
    PROCESSING: "bg-violet-50 text-violet-800",
    SHIPPED: "bg-indigo-50 text-indigo-800",
    DELIVERED: "bg-emerald-50 text-emerald-800",
    CANCELLED: "bg-red-50 text-red-800",
    REFUNDED: "bg-gray-100 text-gray-700",
};

function formatPrice(value: string): string {
    const price = Number(value);
    return `৳ ${price.toLocaleString("en-BD", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString("en-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function StatusIcon({ status }: { status: CustomerOrderStatus }) {
    const className = "size-4";
    switch (status) {
        case "DELIVERED":
            return <CheckCircle2 className={className} />;
        case "SHIPPED":
            return <Truck className={className} />;
        case "CANCELLED":
        case "REFUNDED":
            return <XCircle className={className} />;
        case "PROCESSING":
            return <RefreshCw className={className} />;
        case "PENDING":
            return <Clock3 className={className} />;
        default:
            return <Package className={className} />;
    }
}

export default function OrdersPage() {
    const [orders, setOrders] = useState<CustomerOrder[]>([]);
    const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadOrders() {
            setIsLoading(true);
            setError("");
            try {
                const result = await getCustomerOrders();
                if (isCurrentRequest) setOrders(result);
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load your orders.",
                    );
                }
            } finally {
                if (isCurrentRequest) setIsLoading(false);
            }
        }

        startTransition(async () => {
            await loadOrders();
        });
        return () => {
            isCurrentRequest = false;
        };
    }, [retryKey]);

    const filteredOrders = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();
        return orders.filter((order) => {
            const matchesStatus =
                activeFilter === "ALL" || order.status === activeFilter;
            const matchesSearch =
                !normalizedSearch ||
                order.orderNumber.toLowerCase().includes(normalizedSearch);
            return matchesStatus && matchesSearch;
        });
    }, [activeFilter, orders, search]);

    const inProgressCount = orders.filter((order) =>
        ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(
            order.status,
        ),
    ).length;
    const deliveredCount = orders.filter(
        (order) => order.status === "DELIVERED",
    ).length;
    const cancelledCount = orders.filter(
        (order) => order.status === "CANCELLED",
    ).length;

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6 lg:py-14">
            <div className="mx-auto max-w-6xl">
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
                            My account
                        </p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight text-black sm:text-4xl">
                            My orders
                        </h1>
                        <p className="mt-2 text-sm text-gray-600">
                            View your order history and delivery status.
                        </p>
                    </div>
                    <Link
                        href="/products"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-black px-5 text-sm font-semibold text-white transition hover:bg-gray-800"
                    >
                        <ShoppingBag size={17} />
                        Shop products
                    </Link>
                </div>

                <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        { label: "Total orders", value: orders.length },
                        { label: "In progress", value: inProgressCount },
                        { label: "Delivered", value: deliveredCount },
                        { label: "Cancelled", value: cancelledCount },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="rounded-xl border border-gray-200 bg-white p-5"
                        >
                            <p className="text-2xl font-bold">{stat.value}</p>
                            <p className="mt-1 text-xs text-gray-500">
                                {stat.label}
                            </p>
                        </div>
                    ))}
                </div>

                <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-4">
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {filters.map((filter) => (
                                <button
                                    key={filter.value}
                                    type="button"
                                    aria-pressed={activeFilter === filter.value}
                                    onClick={() =>
                                        setActiveFilter(filter.value)
                                    }
                                    className={`whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition ${
                                        activeFilter === filter.value
                                            ? "bg-black text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    }`}
                                >
                                    {filter.label}
                                </button>
                            ))}
                        </div>

                        <label className="relative block w-full sm:max-w-sm">
                            <Search
                                aria-hidden="true"
                                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400"
                            />
                            <span className="sr-only">
                                Search order numbers
                            </span>
                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search order number"
                                className="h-10 w-full rounded-md border border-gray-200 pl-10 pr-3 text-sm outline-none focus:border-black"
                            />
                        </label>
                    </div>
                </section>

                <section className="mt-5 space-y-4">
                    {isLoading ? (
                        <div
                            role="status"
                            className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500"
                        >
                            Loading your orders…
                        </div>
                    ) : error ? (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-200 bg-white p-8 text-center"
                        >
                            <AlertCircle className="mx-auto size-8 text-red-600" />
                            <h2 className="mt-3 text-lg font-bold">
                                Unable to load your orders
                            </h2>
                            <p className="mt-2 text-sm text-gray-600">
                                {error}
                            </p>
                            <div className="mt-5 flex justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setRetryKey((current) => current + 1)
                                    }
                                    className="h-10 rounded-md bg-black px-4 text-sm font-semibold text-white"
                                >
                                    Try again
                                </button>
                                <Link
                                    href="/login"
                                    className="inline-flex h-10 items-center rounded-md border border-gray-300 px-4 text-sm font-semibold"
                                >
                                    Log in
                                </Link>
                            </div>
                        </div>
                    ) : filteredOrders.length === 0 ? (
                        <div className="rounded-xl border border-gray-200 bg-white px-5 py-14 text-center">
                            <Package className="mx-auto size-10 text-gray-400" />
                            <h2 className="mt-4 text-lg font-bold">
                                {orders.length === 0
                                    ? "No orders yet"
                                    : "No matching orders"}
                            </h2>
                            <p className="mt-2 text-sm text-gray-500">
                                {orders.length === 0
                                    ? "Your purchases will appear here after you place an order."
                                    : "Try another status filter or search term."}
                            </p>
                            {orders.length === 0 && (
                                <Link
                                    href="/products"
                                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-black px-5 text-sm font-semibold text-white"
                                >
                                    Browse products
                                    <ArrowRight size={16} />
                                </Link>
                            )}
                        </div>
                    ) : (
                        filteredOrders.map((order) => (
                            <article
                                key={order.id}
                                className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                            >
                                <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                    <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-3">
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                Order number
                                            </p>
                                            <p className="mt-1 text-sm font-bold">
                                                {order.orderNumber}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                Order date
                                            </p>
                                            <p className="mt-1 text-sm font-medium">
                                                {formatDate(order.createdAt)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                Total
                                            </p>
                                            <p className="mt-1 text-sm font-bold">
                                                {formatPrice(order.grandTotal)}
                                            </p>
                                        </div>
                                    </div>
                                    <span
                                        className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${statusStyles[order.status]}`}
                                    >
                                        <StatusIcon status={order.status} />
                                        {order.status.replaceAll("_", " ")}
                                    </span>
                                </div>

                                <div className="space-y-4 p-5 sm:px-6">
                                    {order.items.slice(0, 2).map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center gap-4"
                                        >
                                            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gray-100">
                                                {item.image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element -- Images are provided by the product API.
                                                    <img
                                                        src={item.image}
                                                        alt={item.productName}
                                                        loading="lazy"
                                                        className="size-full object-cover"
                                                    />
                                                ) : (
                                                    <Package className="size-6 text-gray-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-semibold">
                                                    {item.productName}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    SKU: {item.sku} · Qty:{" "}
                                                    {item.quantity}
                                                </p>
                                            </div>
                                            <p className="whitespace-nowrap text-sm font-semibold">
                                                {formatPrice(item.totalPrice)}
                                            </p>
                                        </div>
                                    ))}
                                    {order.items.length > 2 && (
                                        <p className="text-xs text-gray-500">
                                            + {order.items.length - 2} more
                                            item(s)
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col gap-3 border-t border-gray-200 bg-gray-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                    <p className="text-xs text-gray-500">
                                        Payment{" "}
                                        <span className="font-semibold text-gray-900">
                                            {order.payments[0]?.status.replaceAll(
                                                "_",
                                                " ",
                                            ) ?? "Pending"}
                                        </span>
                                    </p>
                                    <Link
                                        href={`/orders/${encodeURIComponent(order.id)}`}
                                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-black px-4 text-xs font-semibold text-white transition hover:bg-gray-800"
                                    >
                                        View order
                                        <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </article>
                        ))
                    )}
                </section>
            </div>
        </main>
    );
}
