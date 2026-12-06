import { Suspense } from "react";
import Link from "next/link";
import { getUserInfo } from "@/services/auth.services";

export default function ProfilePage() {
    return (
        <Suspense
            fallback={
                <section
                    aria-label="Profile"
                    className="mx-auto max-w-4xl px-4 py-12"
                >
                    <h1 className="text-3xl font-bold">Profile</h1>
                    <p role="status" className="mt-4 text-muted-foreground">
                        Loading profile…
                    </p>
                </section>
            }
        >
            <ProfileContent />
        </Suspense>
    );
}

async function ProfileContent() {
    const user = await getUserInfo();

    const fullName =
        user?.name?.trim() ||
        [user?.firstName, user?.lastName || user?.surname]
            .filter((part): part is string => Boolean(part?.trim()))
            .map((part) => part.trim())
            .join(" ") ||
        "Account";

    return (
        <section className="mx-auto max-w-4xl px-4 py-12">
            <h1 className="text-3xl font-bold">Profile</h1>
            {user ? (
                <div className="mt-6 rounded-xl border border-border p-6">
                    <dl className="space-y-4">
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
                            <dd className="mt-1 font-medium">{user.email}</dd>
                        </div>
                    </dl>
                    <Link
                        href="/settings"
                        className="mt-6 inline-flex text-sm font-medium underline underline-offset-4"
                    >
                        Account settings
                    </Link>
                </div>
            ) : (
                <p className="mt-4 text-muted-foreground">
                    Sign in to view your profile.{" "}
                    <Link href="/login" className="underline underline-offset-4">
                        Log in
                    </Link>
                </p>
            )}
        </section>
    );
}
