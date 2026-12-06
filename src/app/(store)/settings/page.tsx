import { Suspense } from "react";
import { ArrowRight, LockKeyhole, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { getUserInfo } from "@/services/auth.services";

export default function SettingsPage() {
    return (
        <Suspense
            fallback={
                <main
                    aria-label="Account settings"
                    className="mx-auto w-full max-w-5xl px-4 py-10 md:py-12"
                >
                    <h1 className="text-3xl font-bold tracking-tight">
                        Account settings
                    </h1>
                    <p role="status" className="mt-2 text-muted-foreground">
                        Loading account settings…
                    </p>
                </main>
            }
        >
            <SettingsContent />
        </Suspense>
    );
}

async function SettingsContent() {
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
                <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-muted p-3">
                        <MapPin className="size-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold">
                            Shipping address
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Save and update the address used for order delivery.
                        </p>
                        <Link
                            href="/address"
                            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
                        >
                            Manage address
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}
