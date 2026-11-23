"use client";

import { loginAction } from "@/app/(auth)/login/_action";
import { verifyEmailAction } from "@/app/(auth)/verify-otp/_action";
import { useAuthFlow } from "@/components/modules/auth/AuthFlowProvider";
import { Button } from "@/components/ui/button";
import {
    verifyEmailSchema,
    type VerifyEmailFormValues,
} from "@/zod/auth.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";

type VerifyOtpFormProps = {
    email: string;
};

export default function VerifyOtpForm({ email }: VerifyOtpFormProps) {
    const router = useRouter();
    const { pendingRegistration, setPendingRegistration } = useAuthFlow();
    const [password, setPassword] = useState("");
    const [isVerified, setIsVerified] = useState(false);
    const [serverError, setServerError] = useState("");
    const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
    const pendingPassword =
        pendingRegistration?.email === email
            ? pendingRegistration.password
            : null;

    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<VerifyEmailFormValues>({
        resolver: zodResolver(verifyEmailSchema),
        defaultValues: { email, otp: "" },
    });

    const onSubmit = async (data: VerifyEmailFormValues) => {
        setServerError("");

        const loginPassword = pendingPassword ?? password;

        if (!loginPassword) {
            setServerError(
                "Enter your password to sign in after verification.",
            );
            return;
        }

        try {
            if (!isVerified) {
                const verification = await verifyEmailAction(data);

                if (!verification.success) {
                    setServerError(verification.message);
                    return;
                }

                setIsVerified(true);
            }

            const login = await loginAction({
                email: data.email,
                password: loginPassword,
            });

            if (!login.success) {
                setServerError(
                    `Email verified, but sign-in failed: ${login.message}`,
                );
                return;
            }

            setPendingRegistration(null);
            router.replace("/");
            router.refresh();
        } catch {
            setServerError("Something went wrong. Please try again.");
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center px-5 py-12">
            <section className="w-full max-w-md rounded-xl border border-gray-300 bg-white p-5 sm:p-6">
                <Link href="/" className="block text-center">
                    <Image
                        src="/images/logo.png"
                        alt="SPARK"
                        width={120}
                        height={38}
                        className="mx-auto h-auto brightness-0"
                    />
                    <p className="text-[10px] tracking-[0.5em] opacity-50">
                        MENS FASHION
                    </p>
                </Link>

                <div className="mb-7 mt-6 text-center">
                    <h1 className="text-3xl font-bold">Verify your email</h1>
                    <p className="mt-2 text-sm opacity-60">
                        Enter the code sent to {email || "your email address"}.
                    </p>
                </div>

                {!email ? (
                    <p
                        role="alert"
                        className="text-sm text-red-600 text-center"
                    >
                        Registration details are missing. Please{" "}
                        <Link className="underline" href="/register">
                            register again
                        </Link>
                        .
                    </p>
                ) : (
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-4"
                    >
                        <input type="hidden" {...register("email")} />

                        <div>
                            <label
                                htmlFor="otp-digit-0"
                                className="mb-2 block text-sm font-medium"
                            >
                                Verification code
                            </label>
                            <Controller
                                name="otp"
                                control={control}
                                render={({ field }) => (
                                    <div
                                        role="group"
                                        aria-label="6-digit verification code"
                                        className="flex justify-center gap-2"
                                    >
                                        {Array.from(
                                            { length: 6 },
                                            (_, index) => (
                                                <input
                                                    key={index}
                                                    id={`otp-digit-${index}`}
                                                    ref={(element) => {
                                                        otpInputRefs.current[
                                                            index
                                                        ] = element;
                                                        if (index === 0) {
                                                            field.ref(element);
                                                        }
                                                    }}
                                                    type="text"
                                                    inputMode="numeric"
                                                    autoComplete={
                                                        index === 0
                                                            ? "one-time-code"
                                                            : "off"
                                                    }
                                                    maxLength={
                                                        index === 0 ? 6 : 1
                                                    }
                                                    value={
                                                        field.value?.[
                                                            index
                                                        ]?.trim() ?? ""
                                                    }
                                                    aria-label={`Digit ${index + 1} of 6`}
                                                    aria-invalid={Boolean(
                                                        errors.otp,
                                                    )}
                                                    aria-describedby={
                                                        errors.otp
                                                            ? "otp-error"
                                                            : undefined
                                                    }
                                                    onFocus={(event) =>
                                                        event.currentTarget.select()
                                                    }
                                                    onChange={(event) => {
                                                        const entered =
                                                            event.currentTarget.value.replace(
                                                                /\D/g,
                                                                "",
                                                            );
                                                        if (
                                                            entered.length > 1
                                                        ) {
                                                            const digits =
                                                                Array.from(
                                                                    {
                                                                        length: 6,
                                                                    },
                                                                    (
                                                                        _,
                                                                        digitIndex,
                                                                    ) =>
                                                                        entered[
                                                                            digitIndex
                                                                        ] ??
                                                                        " ",
                                                                );
                                                            field.onChange(
                                                                digits.join(""),
                                                            );
                                                            otpInputRefs.current[
                                                                Math.min(
                                                                    entered.length,
                                                                    5,
                                                                )
                                                            ]?.focus();
                                                            return;
                                                        }

                                                        const digits =
                                                            Array.from(
                                                                { length: 6 },
                                                                (
                                                                    _,
                                                                    digitIndex,
                                                                ) =>
                                                                    field
                                                                        .value?.[
                                                                        digitIndex
                                                                    ] ?? " ",
                                                            );
                                                        digits[index] =
                                                            entered.slice(-1) ||
                                                            " ";
                                                        field.onChange(
                                                            digits.join(""),
                                                        );
                                                        if (entered) {
                                                            otpInputRefs.current[
                                                                Math.min(
                                                                    index + 1,
                                                                    5,
                                                                )
                                                            ]?.focus();
                                                        }
                                                    }}
                                                    onKeyDown={(event) => {
                                                        if (
                                                            event.key ===
                                                                "Backspace" &&
                                                            !field.value?.[
                                                                index
                                                            ]?.trim() &&
                                                            index > 0
                                                        ) {
                                                            otpInputRefs.current[
                                                                index - 1
                                                            ]?.focus();
                                                        } else if (
                                                            event.key ===
                                                                "ArrowLeft" &&
                                                            index > 0
                                                        ) {
                                                            otpInputRefs.current[
                                                                index - 1
                                                            ]?.focus();
                                                        } else if (
                                                            event.key ===
                                                                "ArrowRight" &&
                                                            index < 5
                                                        ) {
                                                            otpInputRefs.current[
                                                                index + 1
                                                            ]?.focus();
                                                        }
                                                    }}
                                                    onPaste={(event) => {
                                                        event.preventDefault();
                                                        const pasted =
                                                            event.clipboardData
                                                                .getData("text")
                                                                .replace(
                                                                    /\D/g,
                                                                    "",
                                                                )
                                                                .slice(0, 6);
                                                        if (!pasted) return;

                                                        const digits =
                                                            Array.from(
                                                                { length: 6 },
                                                                (
                                                                    _,
                                                                    digitIndex,
                                                                ) =>
                                                                    pasted[
                                                                        digitIndex
                                                                    ] ?? " ",
                                                            );
                                                        field.onChange(
                                                            digits.join(""),
                                                        );
                                                        otpInputRefs.current[
                                                            Math.min(
                                                                pasted.length,
                                                                5,
                                                            )
                                                        ]?.focus();
                                                    }}
                                                    onBlur={field.onBlur}
                                                    className="size-10 xs:size-12 rounded-md border border-gray-300 bg-transparent text-center text-lg font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                                                />
                                            ),
                                        )}
                                    </div>
                                )}
                            />
                            {errors.otp && (
                                <p
                                    id="otp-error"
                                    className="mt-2 text-xs text-red-500"
                                >
                                    {errors.otp.message}
                                </p>
                            )}
                        </div>

                        {pendingPassword === null && (
                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-sm font-medium"
                                >
                                    Password
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    className="h-12 w-full rounded-md border border-gray-300 bg-transparent px-4 text-sm outline-none focus:border-primary"
                                />
                                <p className="mt-2 text-xs text-muted-foreground">
                                    Re-enter your password so we can sign you in
                                    after verification.
                                </p>
                            </div>
                        )}

                        {serverError && (
                            <p role="alert" className="text-sm text-red-600">
                                {serverError}
                            </p>
                        )}

                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-12 w-full"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="animate-spin" />
                                    {isVerified ? "Signing in…" : "Verifying…"}
                                </>
                            ) : isVerified ? (
                                "Sign in"
                            ) : (
                                "Verify email"
                            )}
                        </Button>
                    </form>
                )}

                <p className="mt-7 text-center text-sm opacity-70">
                    <Link
                        href="/register"
                        className="font-semibold underline underline-offset-4"
                    >
                        Back to registration
                    </Link>
                </p>
            </section>
        </main>
    );
}
