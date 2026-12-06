"use client";

import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Clock3,
    LoaderCircle,
    MapPin,
    Package,
    RefreshCw,
    Truck,
    XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import {
    cancelCustomerOrder,
    getCustomerOrder,
    type CustomerOrder,
    type CustomerOrderStatus,
} from "../_actions";

const orderSteps: CustomerOrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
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
    return `৳ ${Number(value).toLocaleString("en-BD", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

function formatDate(value: string): string {
    return new Date(value).toLocaleString("en-BD", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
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

export default function OrderDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const [order, setOrder] = useState<CustomerOrder | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isCancelling, setIsCancelling] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadOrder() {
            setIsLoading(true);
            setError("");
            try {
                const result = await getCustomerOrder(id);
                if (isCurrentRequest) setOrder(result);
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load order details.",
                    );
                }
            } finally {
                if (isCurrentRequest) setIsLoading(false);
            }
        }

        startTransition(async () => {
            await loadOrder();
        });
        return () => {
            isCurrentRequest = false;
        };
    }, [id]);

    const handleCancelOrder = async () => {
        if (!order || !window.confirm("Cancel this pending order?")) return;
        setError("");
        setIsCancelling(true);
        try {
            setOrder(await cancelCustomerOrder(order.id));
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to cancel this order.",
            );
        } finally {
            setIsCancelling(false);
        }
    };

    if (isLoading) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center bg-gray-50 px-4">
                <div role="status" className="flex items-center gap-3 text-sm text-gray-600">
                    <LoaderCircle className="size-5 animate-spin" />
                    Loading order details…
                </div>
            </main>
        );
    }

    if (error && !order) {
        return (
            <main className="min-h-[60vh] bg-gray-50 px-4 py-12">
                <div
                    role="alert"
                    className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-8 text-center"
                >
                    <AlertCircle className="mx-auto size-9 text-red-600" />
                    <h1 className="mt-4 text-xl font-bold">
                        Unable to load this order
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">{error}</p>
                    <Link
                        href="/orders"
                        className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-black px-4 text-sm font-semibold text-white"
                    >
                        <ArrowLeft size={15} />
                        Back to orders
                    </Link>
                </div>
            </main>
        );
    }

    if (!order) return null;

    const payment = order.payments[0];
    const currentStep = orderSteps.indexOf(order.status);

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6 lg:py-14">
            <div className="mx-auto max-w-5xl">
                <Link
                    href="/orders"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black"
                >
                    <ArrowLeft size={16} />
                    Back to my orders
                </Link>

                <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                            Order details
                        </p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight">
                            {order.orderNumber}
                        </h1>
                        <p className="mt-2 text-sm text-gray-600">
                            Placed {formatDate(order.createdAt)}
                        </p>
                    </div>
                    <span
                        className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${statusStyles[order.status]}`}
                    >
                        <StatusIcon status={order.status} />
                        {order.status.replaceAll("_", " ")}
                    </span>
                </header>

                {error && (
                    <div
                        role="alert"
                        className="mb-5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                    >
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        {error}
                    </div>
                )}

                {currentStep >= 0 ? (
                    <section
                        aria-label="Order progress"
                        className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-7"
                    >
                        <h2 className="font-semibold">Delivery progress</h2>
                        <ol className="mt-6 grid grid-cols-5 gap-2">
                            {orderSteps.map((step, index) => {
                                const isComplete = index <= currentStep;
                                return (
                                    <li
                                        key={step}
                                        className="text-center"
                                        aria-current={
                                            index === currentStep
                                                ? "step"
                                                : undefined
                                        }
                                    >
                                        <span
                                            className={`mx-auto flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                                                isComplete
                                                    ? "bg-black text-white"
                                                    : "bg-gray-100 text-gray-500"
                                            }`}
                                        >
                                            {isComplete ? (
                                                <CheckCircle2 size={16} />
                                            ) : (
                                                index + 1
                                            )}
                                        </span>
                                        <span className="mt-2 block text-[10px] font-medium text-gray-600 sm:text-xs">
                                            {step.replaceAll("_", " ")}
                                        </span>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                ) : (
                    <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
                        This order is {order.status.toLowerCase()}.
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                    <div className="space-y-6">
                        <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
                            <h2 className="text-lg font-bold">Items</h2>
                            <div className="mt-5 divide-y divide-gray-100">
                                {order.items.map((item) => (
                                    <article
                                        key={item.id}
                                        className="flex gap-4 py-4 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gray-100">
                                            {item.image ? (
                                                // eslint-disable-next-line @next/next/no-img-element -- Images are provided by the product API.
                                                <img
                                                    src={item.image}
                                                    alt={item.productName}
                                                    loading="lazy"
                                                    className="size-full object-cover"
                                                />
                                            ) : (
                                                <Package className="size-7 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-semibold">
                                                {item.productName}
                                            </h3>
                                            <p className="mt-1 text-xs text-gray-500">
                                                SKU: {item.sku}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatPrice(item.unitPrice)} ·
                                                Qty: {item.quantity}
                                            </p>
                                        </div>
                                        <p className="whitespace-nowrap text-sm font-semibold">
                                            {formatPrice(item.totalPrice)}
                                        </p>
                                    </article>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
                            <div className="flex items-center gap-3">
                                <MapPin className="size-5 text-gray-600" />
                                <h2 className="text-lg font-bold">
                                    Shipping address
                                </h2>
                            </div>
                            <div className="mt-4 space-y-1 text-sm text-gray-600">
                                <p className="font-semibold text-gray-900">
                                    {order.shippingName}
                                </p>
                                <p>{order.shippingPhone}</p>
                                <p>{order.shippingAddress}</p>
                                <p>
                                    {order.shippingCity},{" "}
                                    {order.shippingCountry}
                                </p>
                            </div>
                        </section>
                    </div>

                    <aside className="h-fit space-y-5 lg:sticky lg:top-6">
                        <section className="rounded-xl border border-gray-200 bg-white p-5">
                            <h2 className="text-lg font-bold">Order summary</h2>
                            <dl className="mt-5 space-y-3 text-sm">
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500">Subtotal</dt>
                                    <dd>{formatPrice(order.subtotal)}</dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500">Discount</dt>
                                    <dd>
                                        −{formatPrice(order.discountTotal)}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500">Shipping</dt>
                                    <dd>{formatPrice(order.shippingFee)}</dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500">Tax</dt>
                                    <dd>{formatPrice(order.tax)}</dd>
                                </div>
                                <div className="flex justify-between gap-3 border-t border-gray-200 pt-3 text-base font-bold">
                                    <dt>Total</dt>
                                    <dd>{formatPrice(order.grandTotal)}</dd>
                                </div>
                            </dl>
                        </section>

                        <section className="rounded-xl border border-gray-200 bg-white p-5">
                            <h2 className="font-bold">Payment</h2>
                            <p className="mt-3 text-sm font-medium">
                                {payment?.method.replaceAll("_", " ") ??
                                    "Payment method unavailable"}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                Status:{" "}
                                {payment?.status.replaceAll("_", " ") ??
                                    "Unknown"}
                            </p>
                        </section>

                        {order.status === "PENDING" && (
                            <button
                                type="button"
                                onClick={() => void handleCancelOrder()}
                                disabled={isCancelling}
                                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                            >
                                {isCancelling && (
                                    <LoaderCircle className="size-4 animate-spin" />
                                )}
                                Cancel order
                            </button>
                        )}
                    </aside>
                </div>
            </div>
        </main>
    );
}
