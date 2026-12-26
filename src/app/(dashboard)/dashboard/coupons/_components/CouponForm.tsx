"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    AlertCircle,
    ArrowLeft,
    LoaderCircle,
    Pencil,
    Plus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
    createCoupon,
    updateCoupon,
    type Coupon,
} from "../_actions";

type CouponFormValues = {
    code: string;
    description: string;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: string;
    minOrderAmount: string;
    maxDiscountAmount: string;
    usageLimit: string;
    usagePerUser: string;
    startsAt: string;
    expiresAt: string;
    isActive: boolean;
};

function toDateTimeInput(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16);
}

function getInitialValues(coupon?: Coupon): CouponFormValues {
    return {
        code: coupon?.code ?? "",
        description: coupon?.description ?? "",
        discountType: coupon?.discountType ?? "PERCENTAGE",
        discountValue: coupon?.discountValue ?? "",
        minOrderAmount: coupon?.minOrderAmount ?? "",
        maxDiscountAmount: coupon?.maxDiscountAmount ?? "",
        usageLimit: coupon?.usageLimit?.toString() ?? "",
        usagePerUser: coupon?.usagePerUser?.toString() ?? "",
        startsAt: coupon ? toDateTimeInput(coupon.startsAt) : "",
        expiresAt: coupon ? toDateTimeInput(coupon.expiresAt) : "",
        isActive: coupon?.isActive ?? true,
    };
}

export function CouponForm({ coupon }: { coupon?: Coupon }) {
    const router = useRouter();
    const [form, setForm] = useState(() => getInitialValues(coupon));
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const isEditing = Boolean(coupon);

    function updateForm<K extends keyof CouponFormValues>(
        key: K,
        value: CouponFormValues[K],
    ) {
        setForm((current) => ({ ...current, [key]: value }));
        setError("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        const startsAt = new Date(form.startsAt);
        const expiresAt = new Date(form.expiresAt);
        if (
            Number.isNaN(startsAt.getTime()) ||
            Number.isNaN(expiresAt.getTime())
        ) {
            setError("Enter valid start and expiry dates.");
            return;
        }

        const payload = {
            ...form,
            code: form.code.trim(),
            description: isEditing
                ? form.description
                : form.description.trim() || undefined,
            minOrderAmount: form.minOrderAmount.trim() || null,
            maxDiscountAmount: form.maxDiscountAmount.trim() || null,
            usageLimit: form.usageLimit.trim() || null,
            usagePerUser: form.usagePerUser.trim() || null,
            startsAt: startsAt.toISOString(),
            expiresAt: expiresAt.toISOString(),
        };

        setIsSaving(true);
        try {
            if (coupon) {
                await updateCoupon(coupon.id, payload);
            } else {
                await createCoupon(payload);
            }
            router.push("/dashboard/coupons");
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to save this coupon.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="space-y-4">
                <Link
                    href="/dashboard/coupons"
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to coupons
                </Link>
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {isEditing ? "Edit coupon" : "Create coupon"}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Configure the code, discount, usage limits, and validity.
                    </p>
                </div>
            </div>

            <section className="max-w-4xl rounded-xl border bg-card shadow-sm">
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-5 p-5 sm:grid-cols-2 md:p-6">
                        <div className="space-y-2">
                            <label
                                htmlFor="coupon-code"
                                className="text-sm font-medium"
                            >
                                Coupon code
                            </label>
                            <Input
                                id="coupon-code"
                                value={form.code}
                                onChange={(event) =>
                                    updateForm("code", event.target.value)
                                }
                                minLength={3}
                                maxLength={30}
                                required
                                disabled={isSaving}
                                placeholder="SUMIT10"
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="discount-type"
                                className="text-sm font-medium"
                            >
                                Discount type
                            </label>
                            <select
                                id="discount-type"
                                value={form.discountType}
                                onChange={(event) => {
                                    const discountType = event.target.value as
                                        | "PERCENTAGE"
                                        | "FIXED";
                                    setForm((current) => ({
                                        ...current,
                                        discountType,
                                        ...(discountType === "FIXED"
                                            ? { maxDiscountAmount: "" }
                                            : {}),
                                    }));
                                    setError("");
                                }}
                                disabled={isSaving}
                                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <option value="PERCENTAGE">Percentage</option>
                                <option value="FIXED">Fixed amount</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="discount-value"
                                className="text-sm font-medium"
                            >
                                Discount value
                            </label>
                            <div className="relative">
                                {form.discountType === "FIXED" && (
                                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
                                        ৳
                                    </span>
                                )}
                                <Input
                                    id="discount-value"
                                    type="number"
                                    min="0.01"
                                    max={
                                        form.discountType === "PERCENTAGE"
                                            ? "100"
                                            : undefined
                                    }
                                    step="0.01"
                                    value={form.discountValue}
                                    onChange={(event) =>
                                        updateForm(
                                            "discountValue",
                                            event.target.value,
                                        )
                                    }
                                    className={
                                        form.discountType === "FIXED"
                                            ? "h-10 pl-8"
                                            : "h-10"
                                    }
                                    required
                                    disabled={isSaving}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="description"
                                className="text-sm font-medium"
                            >
                                Description{" "}
                                <span className="text-muted-foreground">
                                    (optional)
                                </span>
                            </label>
                            <Input
                                id="description"
                                value={form.description}
                                onChange={(event) =>
                                    updateForm("description", event.target.value)
                                }
                                maxLength={500}
                                disabled={isSaving}
                                placeholder="Short note about this promotion"
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="minimum-order"
                                className="text-sm font-medium"
                            >
                                Minimum order amount{" "}
                                <span className="text-muted-foreground">
                                    (optional)
                                </span>
                            </label>
                            <Input
                                id="minimum-order"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.minOrderAmount}
                                onChange={(event) =>
                                    updateForm(
                                        "minOrderAmount",
                                        event.target.value,
                                    )
                                }
                                disabled={isSaving}
                                placeholder="No minimum"
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="maximum-discount"
                                className="text-sm font-medium"
                            >
                                Maximum discount{" "}
                                <span className="text-muted-foreground">
                                    (optional)
                                </span>
                            </label>
                            <Input
                                id="maximum-discount"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.maxDiscountAmount}
                                onChange={(event) =>
                                    updateForm(
                                        "maxDiscountAmount",
                                        event.target.value,
                                    )
                                }
                                disabled={
                                    isSaving || form.discountType === "FIXED"
                                }
                                placeholder={
                                    form.discountType === "FIXED"
                                        ? "Only for percentage coupons"
                                        : "No maximum"
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="usage-limit"
                                className="text-sm font-medium"
                            >
                                Total usage limit{" "}
                                <span className="text-muted-foreground">
                                    (optional)
                                </span>
                            </label>
                            <Input
                                id="usage-limit"
                                type="number"
                                min="1"
                                step="1"
                                value={form.usageLimit}
                                onChange={(event) =>
                                    updateForm("usageLimit", event.target.value)
                                }
                                disabled={isSaving}
                                placeholder="Unlimited"
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="usage-per-user"
                                className="text-sm font-medium"
                            >
                                Limit per customer{" "}
                                <span className="text-muted-foreground">
                                    (optional)
                                </span>
                            </label>
                            <Input
                                id="usage-per-user"
                                type="number"
                                min="1"
                                step="1"
                                value={form.usagePerUser}
                                onChange={(event) =>
                                    updateForm(
                                        "usagePerUser",
                                        event.target.value,
                                    )
                                }
                                disabled={isSaving}
                                placeholder="Unlimited"
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="starts-at"
                                className="text-sm font-medium"
                            >
                                Starts at
                            </label>
                            <Input
                                id="starts-at"
                                type="datetime-local"
                                value={form.startsAt}
                                onChange={(event) =>
                                    updateForm("startsAt", event.target.value)
                                }
                                required
                                disabled={isSaving}
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="expires-at"
                                className="text-sm font-medium"
                            >
                                Expires at
                            </label>
                            <Input
                                id="expires-at"
                                type="datetime-local"
                                value={form.expiresAt}
                                onChange={(event) =>
                                    updateForm("expiresAt", event.target.value)
                                }
                                required
                                disabled={isSaving}
                            />
                        </div>

                        <label className="flex items-center gap-2 self-end text-sm font-medium">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(event) =>
                                    updateForm("isActive", event.target.checked)
                                }
                                disabled={isSaving}
                                className="size-4 accent-primary"
                            />
                            Coupon is active
                        </label>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="mx-5 mb-4 flex items-center gap-2 text-sm text-destructive md:mx-6"
                        >
                            <AlertCircle className="size-4 shrink-0" />
                            {error}
                        </p>
                    )}

                    <div className="flex flex-wrap justify-end gap-2 border-t p-5 md:p-6">
                        <Link
                            href="/dashboard/coupons"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            Cancel
                        </Link>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving ? (
                                <LoaderCircle className="animate-spin" />
                            ) : isEditing ? (
                                <Pencil />
                            ) : (
                                <Plus />
                            )}
                            {isSaving
                                ? "Saving..."
                                : isEditing
                                  ? "Save coupon"
                                  : "Create coupon"}
                        </Button>
                    </div>
                </form>
            </section>
        </main>
    );
}
