import Link from "next/link";

export default function SettingsPage() {
    return (
        <section className="mx-auto max-w-4xl px-4 py-12">
            <h1 className="text-3xl font-bold">Settings</h1>
            <div className="mt-6 rounded-xl border border-border p-6">
                <p className="text-muted-foreground">
                    Manage your account details and review your orders.
                </p>
                <div className="mt-5 flex flex-wrap gap-4 text-sm font-medium">
                    <Link
                        href="/profile"
                        className="underline underline-offset-4"
                    >
                        Profile
                    </Link>
                    <Link
                        href="/orders"
                        className="underline underline-offset-4"
                    >
                        View orders
                    </Link>
                </div>
            </div>
        </section>
    );
}
