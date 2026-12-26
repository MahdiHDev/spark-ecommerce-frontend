"use client";

import {
    AlertCircle,
    ArrowLeft,
    CreditCard,
    LoaderCircle,
    MapPin,
    Package,
    ShoppingBag,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import {
    getCustomerAddress,
    type CustomerAddress,
} from "../address/_actions";
import {
    createCustomerOrder,
    validateCustomerCoupon,
    type CouponValidation,
    type PaymentMethod,
} from "../orders/_actions";
import { useCart } from "@/components/cart/CartProvider";

function formatPrice(price: number): string {
    return `৳ ${price.toLocaleString("en-BD", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

export default function CheckoutPage() {
    const router = useRouter();
    const {
        items,
        subtotal,
        isLoading: isCartLoading,
        retry: refreshCart,
    } = useCart();
    const [address, setAddress] = useState<CustomerAddress | null>(null);
    const [isAddressLoading, setIsAddressLoading] = useState(true);
    const paymentMethod: PaymentMethod = "CASH_ON_DELIVERY";
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] =
        useState<CouponValidation | null>(null);
    const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
    const [couponError, setCouponError] = useState("");

    const applyCoupon = async () => {
        const code = couponCode.trim();
        if (!code) {
            setAppliedCoupon(null);
            setCouponError("Enter a coupon code.");
            return;
        }

        setCouponError("");
        setIsValidatingCoupon(true);
        try {
            const coupon = await validateCustomerCoupon(code);
            setAppliedCoupon(coupon);
            setCouponCode(coupon.code);
        } catch (caught) {
            setAppliedCoupon(null);
            setCouponError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to validate this coupon.",
            );
        } finally {
            setIsValidatingCoupon(false);
        }
    };

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadAddress() {
            try {
                const result = await getCustomerAddress();
                if (isCurrentRequest) setAddress(result);
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load your shipping address.",
                    );
                }
            } finally {
                if (isCurrentRequest) setIsAddressLoading(false);
            }
        }

        startTransition(async () => {
            await loadAddress();
        });
        return () => {
            isCurrentRequest = false;
        };
    }, []);

    const placeOrder = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!address) {
            setError("Please save a shipping address before placing your order.");
            return;
        }
        if (items.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        setError("");
        setIsSubmitting(true);
        try {
            const order = await createCustomerOrder(
                paymentMethod,
                appliedCoupon?.code,
            );
            refreshCart();
            router.push(`/orders/${encodeURIComponent(order.id)}`);
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to place your order.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const pageIsLoading = isCartLoading || isAddressLoading;

    return (
        <main className="min-h-[70vh] bg-gray-50 px-4 py-10 sm:px-6 lg:py-14">
            <div className="mx-auto max-w-6xl">
                <Link
                    href="/products"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black"
                >
                    <ArrowLeft size={16} />
                    Continue shopping
                </Link>

                <header className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                        Secure checkout
                    </p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight">
                        Complete your order
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">
                        Confirm your saved shipping address and payment method.
                    </p>
                </header>

                {error && (
                    <div
                        role="alert"
                        className="mb-6 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        <div className="flex-1">
                            <p>{error}</p>
                            <Link
                                href="/login"
                                className="mt-1 inline-block font-semibold underline underline-offset-2"
                            >
                                Sign in
                            </Link>
                        </div>
                    </div>
                )}

                {pageIsLoading ? (
                    <div
                        role="status"
                        className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500"
                    >
                        <LoaderCircle className="mx-auto mb-3 size-5 animate-spin" />
                        Loading checkout…
                    </div>
                ) : (
                    <form
                        onSubmit={placeOrder}
                        className="grid gap-7 lg:grid-cols-[1fr_380px]"
                    >
                        <div className="space-y-6">
                            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <MapPin className="mt-0.5 size-5 text-gray-600" />
                                        <div>
                                            <h2 className="font-bold">
                                                Shipping address
                                            </h2>
                                            <p className="mt-1 text-sm text-gray-500">
                                                This address will be used for
                                                delivery.
                                            </p>
                                        </div>
                                    </div>
                                    <Link
                                        href="/address"
                                        className="shrink-0 text-sm font-semibold underline underline-offset-4"
                                    >
                                        {address ? "Edit" : "Add address"}
                                    </Link>
                                </div>

                                {address ? (
                                    <div className="mt-5 rounded-lg bg-gray-50 p-4 text-sm">
                                        <p className="font-semibold">
                                            {address.fullName}
                                        </p>
                                        <p className="mt-1 text-gray-600">
                                            {address.phone}
                                        </p>
                                        <p className="mt-2 text-gray-600">
                                            {[
                                                address.address1,
                                                address.address2,
                                                address.upozila,
                                                address.district,
                                                address.city,
                                                address.country,
                                            ]
                                                .filter(Boolean)
                                                .join(", ")}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
                                        Add a shipping address before placing
                                        your order.
                                    </p>
                                )}
                            </section>

                            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
                                <div className="flex items-center gap-3">
                                    <CreditCard className="size-5 text-gray-600" />
                                    <div>
                                        <h2 className="font-bold">
                                            Payment method
                                        </h2>
                                        <p className="mt-1 text-xs text-gray-500">
                                            Payment is due when your order
                                            arrives.
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-5 flex items-center gap-3 rounded-lg border border-black bg-gray-50 p-4">
                                    <Package className="size-5 text-gray-600" />
                                    <div>
                                        <p className="text-sm font-semibold">
                                            Cash on delivery
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500">
                                            {paymentMethod.replaceAll("_", " ")}
                                        </p>
                                    </div>
                                </div>
                            </section>
                        </div>

                        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5 sm:p-7 lg:sticky lg:top-6">
                            <h2 className="text-lg font-bold">
                                Order summary
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                {items.reduce(
                                    (count, item) => count + item.quantity,
                                    0,
                                )}{" "}
                                item(s)
                            </p>

                            {items.length > 0 && (
                                <div className="my-5 max-h-72 space-y-4 overflow-y-auto border-y border-gray-100 py-5">
                                    {items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center gap-3"
                                        >
                                            <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-gray-100">
                                                {item.image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element -- Cart image URLs come from the API.
                                                    <img
                                                        src={item.image}
                                                        alt={
                                                            item.variant.product
                                                                .name
                                                        }
                                                        loading="lazy"
                                                        className="size-full object-cover"
                                                    />
                                                ) : (
                                                    <Package className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-gray-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {item.variant.product.name}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    Qty: {item.quantity}
                                                </p>
                                            </div>
                                            <p className="whitespace-nowrap text-sm font-semibold">
                                                {formatPrice(
                                                    item.variant.price *
                                                        item.quantity,
                                                )}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="border-b border-gray-100 pb-5">
                                <label
                                    htmlFor="coupon-code"
                                    className="mb-2 block text-sm font-semibold"
                                >
                                    Coupon code
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        id="coupon-code"
                                        type="text"
                                        value={couponCode}
                                        onChange={(event) => {
                                            const value = event.target.value;
                                            setCouponCode(value);
                                            if (
                                                appliedCoupon &&
                                                value.trim() !==
                                                    appliedCoupon.code
                                            ) {
                                                setAppliedCoupon(null);
                                            }
                                            setCouponError("");
                                        }}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter") {
                                                event.preventDefault();
                                                void applyCoupon();
                                            }
                                        }}
                                        disabled={
                                            isValidatingCoupon || isSubmitting
                                        }
                                        autoComplete="off"
                                        placeholder="Enter coupon code"
                                        className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black disabled:bg-gray-100"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => void applyCoupon()}
                                        disabled={
                                            isValidatingCoupon ||
                                            isSubmitting ||
                                            !couponCode.trim()
                                        }
                                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isValidatingCoupon && (
                                            <LoaderCircle className="size-4 animate-spin" />
                                        )}
                                        Apply
                                    </button>
                                </div>
                                {couponError && (
                                    <p
                                        role="alert"
                                        className="mt-2 text-xs text-red-700"
                                    >
                                        {couponError}
                                    </p>
                                )}
                                {appliedCoupon && (
                                    <p
                                        role="status"
                                        className="mt-2 text-xs text-green-700"
                                    >
                                        {appliedCoupon.code} applied
                                    </p>
                                )}
                            </div>

                            <dl className="space-y-3 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-gray-500">Subtotal</dt>
                                    <dd>{formatPrice(subtotal)}</dd>
                                </div>
                                {appliedCoupon && (
                                    <div className="flex justify-between text-green-700">
                                        <dt>Discount</dt>
                                        <dd>
                                            -
                                            {formatPrice(
                                                appliedCoupon.discountAmount,
                                            )}
                                        </dd>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold">
                                    <dt>Total</dt>
                                    <dd>
                                        {formatPrice(
                                            Math.max(
                                                0,
                                                subtotal -
                                                    (appliedCoupon?.discountAmount ??
                                                        0),
                                            ),
                                        )}
                                    </dd>
                                </div>
                            </dl>

                            <button
                                type="submit"
                                disabled={
                                    isSubmitting ||
                                    !address ||
                                    items.length === 0
                                }
                                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-black px-5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
                            >
                                {isSubmitting ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <ShoppingBag size={17} />
                                )}
                                {isSubmitting ? "Placing order…" : "Place order"}
                            </button>
                        </aside>
                    </form>
                )}
            </div>
        </main>
    );
}
