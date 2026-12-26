"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import {
    AlertCircle,
    CheckCircle2,
    LoaderCircle,
    Pencil,
    Plus,
    RotateCcw,
    TicketPercent,
    Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
    deleteCoupon,
    getCoupons,
    getDeletedCoupons,
    restoreCoupon,
    type Coupon,
} from "./_actions";

function formatDate(value: string | null): string {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

function formatDiscount(coupon: Coupon): string {
    const amount = Number(coupon.discountValue);
    const formatted = Number.isFinite(amount)
        ? amount.toLocaleString("en-BD", { maximumFractionDigits: 2 })
        : coupon.discountValue;
    return coupon.discountType === "PERCENTAGE"
        ? `${formatted}%`
        : `৳ ${formatted}`;
}

function getCouponStatus(coupon: Coupon): string {
    if (!coupon.isActive) return "Inactive";
    const now = Date.now();
    const start = new Date(coupon.startsAt).getTime();
    const expiry = new Date(coupon.expiresAt).getTime();
    if (Number.isFinite(start) && now < start) return "Scheduled";
    if (Number.isFinite(expiry) && now > expiry) return "Expired";
    return "Active";
}

function getStatusClass(status: string): string {
    switch (status) {
        case "Active":
            return "bg-green-100 text-green-800";
        case "Scheduled":
            return "bg-blue-100 text-blue-800";
        case "Expired":
            return "bg-amber-100 text-amber-800";
        default:
            return "bg-muted text-muted-foreground";
    }
}

export default function CouponsPage() {
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [deletedCoupons, setDeletedCoupons] = useState<Coupon[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isDeletedLoading, setIsDeletedLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [deletedLoadError, setDeletedLoadError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [actionError, setActionError] = useState("");
    const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [restoringId, setRestoringId] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadActiveCoupons() {
            setIsLoading(true);
            setLoadError("");
            try {
                const result = await getCoupons();
                if (isCurrentRequest) setCoupons(result);
            } catch (caught) {
                if (isCurrentRequest) {
                    setLoadError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load coupons.",
                    );
                }
            } finally {
                if (isCurrentRequest) setIsLoading(false);
            }
        }

        async function loadDeletedCoupons() {
            setIsDeletedLoading(true);
            setDeletedLoadError("");
            try {
                const result = await getDeletedCoupons();
                if (isCurrentRequest) setDeletedCoupons(result);
            } catch (caught) {
                if (isCurrentRequest) {
                    setDeletedLoadError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load deleted coupons.",
                    );
                }
            } finally {
                if (isCurrentRequest) setIsDeletedLoading(false);
            }
        }

        void loadActiveCoupons();
        void loadDeletedCoupons();
        return () => {
            isCurrentRequest = false;
        };
    }, [refreshKey]);

    async function handleDelete() {
        if (!couponToDelete || isDeleting) return;
        setIsDeleting(true);
        setActionError("");
        setSuccessMessage("");
        try {
            await deleteCoupon(couponToDelete.id);
            setSuccessMessage(`Coupon ${couponToDelete.code} deleted.`);
            setCouponToDelete(null);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete this coupon.",
            );
        } finally {
            setIsDeleting(false);
        }
    }

    async function handleRestore(coupon: Coupon) {
        if (restoringId !== null) return;
        setRestoringId(coupon.id);
        setActionError("");
        setSuccessMessage("");
        try {
            await restoreCoupon(coupon.id);
            setSuccessMessage(`Coupon ${coupon.code} restored.`);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to restore this coupon.",
            );
        } finally {
            setRestoringId(null);
        }
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Coupons
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Create and manage promotional codes for your store.
                    </p>
                </div>
                <Link
                    href="/dashboard/coupons/create"
                    className={buttonVariants()}
                >
                    <Plus />
                    New coupon
                </Link>
            </header>

            {(successMessage || actionError) && (
                <div
                    role={actionError ? "alert" : "status"}
                    className={`flex items-center gap-2 rounded-lg border p-4 text-sm ${
                        actionError
                            ? "border-destructive/30 bg-destructive/5 text-destructive"
                            : "border-green-200 bg-green-50 text-green-800"
                    }`}
                >
                    {actionError ? (
                        <AlertCircle className="size-4 shrink-0" />
                    ) : (
                        <CheckCircle2 className="size-4 shrink-0" />
                    )}
                    {actionError || successMessage}
                </div>
            )}

            <section className="rounded-xl border bg-card shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5 md:p-6">
                    <div>
                        <h2 className="flex items-center gap-2 font-semibold">
                            <TicketPercent className="size-4" />
                            Coupons
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {coupons.length} coupon
                            {coupons.length === 1 ? "" : "s"}
                        </p>
                    </div>
                    {isLoading && (
                        <LoaderCircle
                            aria-label="Loading coupons"
                            className="size-4 animate-spin text-muted-foreground"
                        />
                    )}
                </div>

                {loadError && (
                    <div
                        role="alert"
                        className="m-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
                    >
                        <AlertCircle className="size-4 shrink-0" />
                        {loadError}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="ml-auto"
                            onClick={() => setRefreshKey((current) => current + 1)}
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {!isLoading && !loadError && coupons.length === 0 ? (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                        No coupons yet.{" "}
                        <Link
                            href="/dashboard/coupons/create"
                            className="font-medium text-foreground underline underline-offset-4"
                        >
                            Create one
                        </Link>
                        .
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        Coupon
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Discount
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Validity
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Usage
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Status
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {coupons.map((coupon) => {
                                    const status = getCouponStatus(coupon);
                                    return (
                                        <tr key={coupon.id}>
                                            <td className="px-5 py-4">
                                                <p className="font-semibold">
                                                    {coupon.code}
                                                </p>
                                                {coupon.description && (
                                                    <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">
                                                        {coupon.description}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium">
                                                    {formatDiscount(coupon)}
                                                </p>
                                                {coupon.minOrderAmount !==
                                                    null && (
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Min. ৳{" "}
                                                        {coupon.minOrderAmount}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-muted-foreground">
                                                <p>
                                                    Starts{" "}
                                                    {formatDate(coupon.startsAt)}
                                                </p>
                                                <p className="mt-1">
                                                    Ends{" "}
                                                    {formatDate(coupon.expiresAt)}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 tabular-nums">
                                                {coupon.usedCount}
                                                {coupon.usageLimit === null
                                                    ? " / unlimited"
                                                    : ` / ${coupon.usageLimit}`}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClass(status)}`}
                                                >
                                                    {status}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <Link
                                                        href={`/dashboard/coupons/${encodeURIComponent(coupon.id)}/edit`}
                                                        className={buttonVariants({
                                                            variant: "outline",
                                                            size: "sm",
                                                        })}
                                                    >
                                                        <Pencil />
                                                        Edit
                                                    </Link>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            setCouponToDelete(
                                                                coupon,
                                                            )
                                                        }
                                                        disabled={
                                                            isDeleting ||
                                                            restoringId !== null
                                                        }
                                                    >
                                                        <Trash2 />
                                                        Delete
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {coupons.length === 0 && isLoading && (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="p-8 text-center text-muted-foreground"
                                        >
                                            Loading coupons...
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {couponToDelete && (
                    <div
                        role="alertdialog"
                        aria-labelledby="delete-coupon-title"
                        className="m-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
                    >
                        <p id="delete-coupon-title">
                            Delete <strong>{couponToDelete.code}</strong>? It can
                            be restored later.
                        </p>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setCouponToDelete(null)}
                                disabled={isDeleting}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={() => void handleDelete()}
                                disabled={isDeleting}
                            >
                                {isDeleting && (
                                    <LoaderCircle className="animate-spin" />
                                )}
                                Confirm delete
                            </Button>
                        </div>
                    </div>
                )}
            </section>

            <section className="rounded-xl border bg-card shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Deleted coupons</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Restore a deleted coupon to make it available again.
                        </p>
                    </div>
                    {isDeletedLoading && (
                        <LoaderCircle
                            aria-label="Loading deleted coupons"
                            className="size-4 animate-spin text-muted-foreground"
                        />
                    )}
                </div>

                {deletedLoadError && (
                    <div
                        role="alert"
                        className="m-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
                    >
                        <AlertCircle className="size-4 shrink-0" />
                        {deletedLoadError}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="ml-auto"
                            onClick={() => setRefreshKey((current) => current + 1)}
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {!isDeletedLoading &&
                !deletedLoadError &&
                deletedCoupons.length === 0 ? (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                        No deleted coupons.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        Coupon
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Discount
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Deleted
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {deletedCoupons.map((coupon) => (
                                    <tr key={coupon.id}>
                                        <td className="px-5 py-4 font-semibold">
                                            {coupon.code}
                                        </td>
                                        <td className="px-5 py-4">
                                            {formatDiscount(coupon)}
                                        </td>
                                        <td className="px-5 py-4 text-muted-foreground">
                                            {formatDate(coupon.deletedAt)}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    void handleRestore(coupon)
                                                }
                                                disabled={
                                                    restoringId !== null ||
                                                    isDeleting
                                                }
                                            >
                                                {restoringId === coupon.id ? (
                                                    <LoaderCircle className="animate-spin" />
                                                ) : (
                                                    <RotateCcw />
                                                )}
                                                Restore
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {deletedCoupons.length === 0 &&
                                    isDeletedLoading && (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="p-8 text-center text-muted-foreground"
                                            >
                                                Loading deleted coupons...
                                            </td>
                                        </tr>
                                    )}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}
