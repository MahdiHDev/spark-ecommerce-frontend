"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    AlertCircle,
    CheckCircle2,
    LoaderCircle,
    Truck,
} from "lucide-react";
import {
    startTransition,
    useCallback,
    useEffect,
    useState,
    type FormEvent,
} from "react";
import {
    getShippingSettings,
    updateShippingSettings,
    type ShippingSettings,
} from "./_actions";

export default function ShippingChargePage() {
    const [settings, setSettings] = useState<ShippingSettings | null>(null);
    const [insideDhakaFee, setInsideDhakaFee] = useState("");
    const [outsideDhakaFee, setOutsideDhakaFee] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadSettings = useCallback(async () => {
        setIsLoading(true);
        setError("");

        try {
            const result = await getShippingSettings();
            setSettings(result);
            setInsideDhakaFee(result.insideDhakaFee);
            setOutsideDhakaFee(result.outsideDhakaFee);
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to load shipping settings.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        startTransition(() => {
            void loadSettings();
        });
    }, [loadSettings]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccessMessage("");

        if (
            !insideDhakaFee.trim() ||
            !outsideDhakaFee.trim() ||
            !Number.isFinite(Number(insideDhakaFee)) ||
            !Number.isFinite(Number(outsideDhakaFee)) ||
            Number(insideDhakaFee) < 0 ||
            Number(outsideDhakaFee) < 0
        ) {
            setError("Enter valid, non-negative shipping fees.");
            return;
        }

        setIsSaving(true);
        try {
            const updated = await updateShippingSettings({
                insideDhakaFee,
                outsideDhakaFee,
            });
            setSettings(updated);
            setInsideDhakaFee(updated.insideDhakaFee);
            setOutsideDhakaFee(updated.outsideDhakaFee);
            setSuccessMessage("Shipping fees updated successfully.");
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to update shipping settings.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <header>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Shipping charges
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Set the delivery fee for orders inside and outside Dhaka.
                </p>
            </header>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
                >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <p className="flex-1">{error}</p>
                    {!settings && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void loadSettings()}
                            disabled={isLoading}
                        >
                            Retry
                        </Button>
                    )}
                </div>
            )}

            {successMessage && (
                <div
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
                >
                    <CheckCircle2 className="size-4 shrink-0" />
                    {successMessage}
                </div>
            )}

            {isLoading && !settings ? (
                <div
                    role="status"
                    className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground"
                >
                    <LoaderCircle className="mx-auto mb-3 size-5 animate-spin" />
                    Loading shipping settings...
                </div>
            ) : settings ? (
                <form
                    onSubmit={handleSubmit}
                    className="max-w-3xl rounded-xl border bg-card shadow-sm"
                >
                    <div className="flex items-center justify-between gap-4 border-b p-5 md:p-6">
                        <div className="flex items-center gap-3">
                            <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
                                <Truck
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <div>
                                <h2 className="font-semibold">
                                    Delivery fees
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Fees are applied per order.
                                </p>
                            </div>
                        </div>
                        <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                settings.isActive
                                    ? "bg-green-100 text-green-800"
                                    : "bg-muted text-muted-foreground"
                            }`}
                        >
                            {settings.isActive ? "Active" : "Inactive"}
                        </span>
                    </div>

                    <div className="grid gap-5 p-5 md:grid-cols-2 md:p-6">
                        <div className="space-y-2">
                            <label
                                htmlFor="inside-dhaka-fee"
                                className="text-sm font-medium"
                            >
                                Inside Dhaka
                            </label>
                            <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
                                    ৳
                                </span>
                                <Input
                                    id="inside-dhaka-fee"
                                    name="insideDhakaFee"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={insideDhakaFee}
                                    onChange={(event) => {
                                        setInsideDhakaFee(event.target.value);
                                        setError("");
                                        setSuccessMessage("");
                                    }}
                                    className="h-10 pl-8"
                                    required
                                    disabled={isSaving || isLoading}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Delivery fee for addresses within Dhaka.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="outside-dhaka-fee"
                                className="text-sm font-medium"
                            >
                                Outside Dhaka
                            </label>
                            <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
                                    ৳
                                </span>
                                <Input
                                    id="outside-dhaka-fee"
                                    name="outsideDhakaFee"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={outsideDhakaFee}
                                    onChange={(event) => {
                                        setOutsideDhakaFee(event.target.value);
                                        setError("");
                                        setSuccessMessage("");
                                    }}
                                    className="h-10 pl-8"
                                    required
                                    disabled={isSaving || isLoading}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Delivery fee for addresses outside Dhaka.
                            </p>
                        </div>
                    </div>

                    <div className="flex justify-end border-t p-5 md:p-6">
                        <Button
                            type="submit"
                            disabled={isSaving || isLoading}
                        >
                            {isSaving && (
                                <LoaderCircle className="animate-spin" />
                            )}
                            {isSaving ? "Saving..." : "Save changes"}
                        </Button>
                    </div>
                </form>
            ) : null}
        </main>
    );
}