"use client";

import { changePasswordAction } from "@/app/(auth)/change-password/_action";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
    changePasswordSchema,
    type ChangePasswordFormValues,
} from "@/zod/auth.validation";

export default function ChangePasswordForm() {
    const [serverError, setServerError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ChangePasswordFormValues>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmNewPassword: "",
        },
    });

    const onSubmit = async (data: ChangePasswordFormValues) => {
        setServerError("");
        setSuccessMessage("");

        try {
            const result = await changePasswordAction(data);
            if (!result.success) {
                setServerError(result.message);
                return;
            }

            setSuccessMessage(
                result.message || "Your password was changed successfully.",
            );
            reset();
        } catch {
            setServerError("Something went wrong. Please try again.");
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center px-5 py-12">
            <section className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <Link
                    href="/settings"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                >
                    <ArrowLeft size={16} />
                    Back to settings
                </Link>

                <h1 className="text-2xl font-bold">Change password</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Choose a new password for your account.
                </p>

                <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                    <div>
                        <label
                            htmlFor="current-password"
                            className="mb-2 block text-sm font-medium"
                        >
                            Current password
                        </label>
                        <input
                            id="current-password"
                            type="password"
                            autoComplete="current-password"
                            aria-invalid={Boolean(errors.currentPassword)}
                            aria-describedby={
                                errors.currentPassword
                                    ? "current-password-error"
                                    : undefined
                            }
                            {...register("currentPassword")}
                            className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        {errors.currentPassword && (
                            <p
                                id="current-password-error"
                                className="mt-2 text-xs text-destructive"
                            >
                                {errors.currentPassword.message}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="new-password"
                            className="mb-2 block text-sm font-medium"
                        >
                            New password
                        </label>
                        <input
                            id="new-password"
                            type="password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(errors.newPassword)}
                            aria-describedby={
                                errors.newPassword
                                    ? "new-password-error"
                                    : undefined
                            }
                            {...register("newPassword")}
                            className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        {errors.newPassword && (
                            <p
                                id="new-password-error"
                                className="mt-2 text-xs text-destructive"
                            >
                                {errors.newPassword.message}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="confirm-new-password"
                            className="mb-2 block text-sm font-medium"
                        >
                            Confirm new password
                        </label>
                        <input
                            id="confirm-new-password"
                            type="password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(errors.confirmNewPassword)}
                            aria-describedby={
                                errors.confirmNewPassword
                                    ? "confirm-new-password-error"
                                    : undefined
                            }
                            {...register("confirmNewPassword")}
                            className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        {errors.confirmNewPassword && (
                            <p
                                id="confirm-new-password-error"
                                className="mt-2 text-xs text-destructive"
                            >
                                {errors.confirmNewPassword.message}
                            </p>
                        )}
                    </div>

                    {serverError && (
                        <p role="alert" className="text-sm text-destructive">
                            {serverError}
                        </p>
                    )}
                    {successMessage && (
                        <p
                            role="status"
                            className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700"
                        >
                            {successMessage}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Updating password…
                            </>
                        ) : (
                            "Update password"
                        )}
                    </button>
                </form>
            </section>
        </main>
    );
}
