import { httpClient } from "@/lib/axios/httpClient";
import { io } from "next/cache";
import {
    Banknote,
    Box,
    CircleCheck,
    Clock3,
    PackageCheck,
    ShoppingBag,
    Truck,
    UsersRound,
    XCircle,
} from "lucide-react";

type DashboardStats = {
    users: {
        total: number;
        active: number;
        inactive: number;
        banned: number;
    };
    orders: {
        total: number;
        byStatus: {
            PENDING: number;
            CONFIRMED: number;
            PROCESSING: number;
            SHIPPED: number;
            DELIVERED: number;
            CANCELLED: number;
            REFUNDED: number;
        };
    };
    products: {
        total: number;
        active: number;
        lowStockVariants: number;
        lowStockThreshold: number;
    };
    revenue: number;
};

const orderStatuses = [
    { key: "PENDING", label: "Pending", icon: Clock3 },
    { key: "CONFIRMED", label: "Confirmed", icon: CircleCheck },
    { key: "PROCESSING", label: "Processing", icon: Box },
    { key: "SHIPPED", label: "Shipped", icon: Truck },
    { key: "DELIVERED", label: "Delivered", icon: PackageCheck },
    { key: "CANCELLED", label: "Cancelled", icon: XCircle },
    { key: "REFUNDED", label: "Refunded", icon: Banknote },
] as const;

function formatCurrency(amount: number) {
    return `৳ ${amount.toLocaleString("en-BD")}`;
}

export default async function DashboardPage() {
    await io();
    const response =
        await httpClient.get<DashboardStats>("/admin/dashboard");
    const stats = response.data;

    const cards = [
        {
            label: "Total users",
            value: stats.users.total.toLocaleString(),
            detail: `${stats.users.active.toLocaleString()} active · ${stats.users.inactive.toLocaleString()} inactive`,
            icon: UsersRound,
        },
        {
            label: "Total orders",
            value: stats.orders.total.toLocaleString(),
            detail: `${stats.orders.byStatus.PROCESSING.toLocaleString()} currently processing`,
            icon: ShoppingBag,
        },
        {
            label: "Products",
            value: stats.products.total.toLocaleString(),
            detail: `${stats.products.active.toLocaleString()} active · ${stats.products.lowStockVariants.toLocaleString()} low stock`,
            icon: Box,
        },
        {
            label: "Revenue",
            value: formatCurrency(stats.revenue),
            detail: "Total revenue",
            icon: Banknote,
        },
    ];

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Dashboard
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Here’s an overview of your store.
                </p>
            </div>

            <section
                aria-label="Store statistics"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {cards.map(({ label, value, detail, icon: Icon }) => (
                    <article
                        key={label}
                        className="rounded-xl border bg-card p-5 shadow-sm"
                    >
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium text-muted-foreground">
                                {label}
                            </p>
                            <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                                <Icon
                                    aria-hidden="true"
                                    className="size-4 text-foreground"
                                />
                            </span>
                        </div>
                        <p className="mt-4 text-2xl font-semibold tracking-tight">
                            {value}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {detail}
                        </p>
                    </article>
                ))}
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                <section className="rounded-xl border bg-card p-5 shadow-sm">
                    <div className="mb-5">
                        <h2 className="text-base font-semibold">
                            Orders by status
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Breakdown of all {stats.orders.total.toLocaleString()}{" "}
                            orders.
                        </p>
                    </div>
                    <div className="space-y-4">
                        {orderStatuses.map(({ key, label, icon: Icon }) => {
                            const count = stats.orders.byStatus[key];
                            const percentage =
                                stats.orders.total > 0
                                    ? (count / stats.orders.total) * 100
                                    : 0;

                            return (
                                <div key={key}>
                                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                        <span className="flex items-center gap-2 text-muted-foreground">
                                            <Icon
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                            {label}
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {count.toLocaleString()}
                                        </span>
                                    </div>
                                    <div
                                        aria-hidden="true"
                                        className="h-2 overflow-hidden rounded-full bg-muted"
                                    >
                                        <div
                                            className="h-full rounded-full bg-primary transition-[width]"
                                            style={{
                                                width: `${percentage}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section className="rounded-xl border bg-card p-5 shadow-sm">
                    <div className="mb-5">
                        <h2 className="text-base font-semibold">
                            Store health
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            A quick look at your catalog and customers.
                        </p>
                    </div>
                    <div className="divide-y">
                        <div className="flex items-center justify-between gap-4 py-4 first:pt-0">
                            <div>
                                <p className="text-sm font-medium">
                                    Active customers
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {stats.users.inactive.toLocaleString()}{" "}
                                    inactive · {stats.users.banned.toLocaleString()}{" "}
                                    banned
                                </p>
                            </div>
                            <span className="text-lg font-semibold tabular-nums">
                                {stats.users.active.toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-4">
                            <div>
                                <p className="text-sm font-medium">
                                    Active products
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Of {stats.products.total.toLocaleString()}{" "}
                                    total products
                                </p>
                            </div>
                            <span className="text-lg font-semibold tabular-nums">
                                {stats.products.active.toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-4 last:pb-0">
                            <div>
                                <p className="text-sm font-medium">
                                    Low-stock variants
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Stock threshold:{" "}
                                    {stats.products.lowStockThreshold}
                                </p>
                            </div>
                            <span className="text-lg font-semibold tabular-nums">
                                {stats.products.lowStockVariants.toLocaleString()}
                            </span>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
