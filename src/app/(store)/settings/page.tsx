import { ArrowRight, LockKeyhole, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { getUserInfo } from "@/services/auth.services";

const billingFields = [
    { id: "billing-name", label: "Full name", placeholder: "Full name" },
    { id: "billing-phone", label: "Phone", placeholder: "Phone number" },
    {
        id: "billing-address",
        label: "Address",
        placeholder: "Street address",
        fullWidth: true,
    },
    {
        id: "billing-apartment",
        label: "Apartment or suite",
        placeholder: "Apartment, suite, etc. (optional)",
        fullWidth: true,
    },
    { id: "billing-city", label: "City", placeholder: "City" },
    {
        id: "billing-region",
        label: "State or region",
        placeholder: "State or region",
    },
    {
        id: "billing-postal-code",
        label: "Postal code",
        placeholder: "Postal code",
    },
    { id: "billing-country", label: "Country", placeholder: "Country" },
];

export default async function SettingsPage() {
    const user = await getUserInfo();
    const fullName =
        user?.name?.trim() ||
        [user?.firstName, user?.lastName || user?.surname]
            .filter((part): part is string => Boolean(part?.trim()))
            .map((part) => part.trim())
            .join(" ") ||
        "Not provided";

    return (
        <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-10 md:py-12">
            <header>
                <h1 className="text-3xl font-bold tracking-tight">
                    Account settings
                </h1>
                <p className="mt-2 text-muted-foreground">
                    Manage your profile, security, and billing details.
                </p>
            </header>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-border bg-card p-6">
                    <div className="flex items-start gap-4">
                        <div className="rounded-lg bg-muted p-3">
                            <UserRound className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">
                                Profile information
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Your account name and email address.
                            </p>
                        </div>
                    </div>

                    <dl className="mt-6 space-y-4">
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Name
                            </dt>
                            <dd className="mt-1 font-medium">{fullName}</dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Email
                            </dt>
                            <dd className="mt-1 font-medium">
                                {user?.email || "Not available"}
                            </dd>
                        </div>
                    </dl>

                    <Link
                        href="/profile"
                        className="mt-6 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4"
                    >
                        View profile
                        <ArrowRight className="size-4" />
                    </Link>
                </section>

                <section className="rounded-xl border border-border bg-card p-6">
                    <div className="flex items-start gap-4">
                        <div className="rounded-lg bg-muted p-3">
                            <LockKeyhole className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">
                                Password &amp; security
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Keep your account secure with a unique password.
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/change-password"
                        className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
                    >
                        Change password
                        <ArrowRight className="size-4" />
                    </Link>
                </section>
            </div>

            <section className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                        <div className="rounded-lg bg-muted p-3">
                            <MapPin className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">
                                Billing address
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Save an address to make checkout faster.
                            </p>
                        </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                        Coming soon
                    </span>
                </div>

                <fieldset
                    disabled
                    className="mt-6 grid gap-4 sm:grid-cols-2"
                >
                    {billingFields.map((field) => (
                        <div
                            key={field.id}
                            className={field.fullWidth ? "sm:col-span-2" : ""}
                        >
                            <label
                                htmlFor={field.id}
                                className="mb-2 block text-sm font-medium"
                            >
                                {field.label}
                            </label>
                            <input
                                id={field.id}
                                placeholder={field.placeholder}
                                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                            />
                        </div>
                    ))}
                </fieldset>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">
                        Billing address editing will be available soon.
                    </p>
                    <button
                        type="button"
                        disabled
                        className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground opacity-50"
                    >
                        Save billing address
                    </button>
                </div>
            </section>
        </main>
    );
}
