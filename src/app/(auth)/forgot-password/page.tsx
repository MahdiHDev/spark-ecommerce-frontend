"use client";

import {
    requestPasswordResetAction,
    resetPasswordAction,
} from "@/app/(auth)/forgot-password/_action";
import {
    forgotPasswordSchema,
    resetPasswordSchema,
    type ForgotPasswordFormValues,
} from "@/zod/auth.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ChevronRight, Loader2, Lock, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";

type OtpCodeBoxesProps = {
    value: string[];
    onChange: (value: string[]) => void;
    error: boolean;
};

function OtpCodeBoxes({ value, onChange, error }: OtpCodeBoxesProps) {
    const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

    function updateCode(index: number, input: string) {
        const digits = input.replace(/\D/g, "");

        if (digits.length > 1) {
            const next = Array.from({ length: 6 }, () => "");
            digits
                .slice(0, 6)
                .split("")
                .forEach((digit, digitIndex) => {
                    next[digitIndex] = digit;
                });
            onChange(next);
            inputRefs.current[Math.min(digits.length, 5)]?.focus();
            return;
        }

        const next = [...value];
        next[index] = digits.slice(-1);
        onChange(next);
        if (digits && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    return (
        <div
            role="group"
            aria-label="6-digit verification code"
            className="grid w-full grid-cols-6 gap-2"
        >
            {Array.from({ length: 6 }, (_, index) => (
                <input
                    key={index}
                    ref={(element) => {
                        inputRefs.current[index] = element;
                    }}
                    id={`reset-otp-${index}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={index === 0 ? 6 : 1}
                    value={value[index]}
                    aria-label={`Digit ${index + 1} of 6`}
                    aria-invalid={error}
                    aria-describedby={error ? "reset-otp-error" : undefined}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) =>
                        updateCode(index, event.currentTarget.value)
                    }
                    onKeyDown={(event) => {
                        if (
                            event.key === "Backspace" &&
                            !value[index] &&
                            index > 0
                        ) {
                            inputRefs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowLeft" && index > 0) {
                            inputRefs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowRight" && index < 5) {
                            inputRefs.current[index + 1]?.focus();
                        }
                    }}
                    onPaste={(event) => {
                        event.preventDefault();
                        const pasted = event.clipboardData
                            .getData("text")
                            .replace(/\D/g, "")
                            .slice(0, 6);
                        if (!pasted) return;

                        const next = Array.from({ length: 6 }, () => "");
                        pasted.split("").forEach((digit, digitIndex) => {
                            next[digitIndex] = digit;
                        });
                        onChange(next);
                        inputRefs.current[Math.min(pasted.length, 5)]?.focus();
                    }}
                    className="h-12 w-full min-w-0 rounded-md border border-gray-300 bg-transparent text-center text-lg font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
            ))}
        </div>
    );
}

export default function ForgotPasswordPage() {
    const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState<string[]>(
        Array.from({ length: 6 }, () => ""),
    );
    const [otpError, setOtpError] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [serverError, setServerError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [requestMessage, setRequestMessage] = useState("");
    const [isResetting, setIsResetting] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: "" },
    });

    const onEmailSubmit = async (data: ForgotPasswordFormValues) => {
        setServerError("");

        try {
            const result = await requestPasswordResetAction(data);
            if (!result.success) {
                setServerError(result.message);
                return;
            }

            setEmail(data.email);
            setRequestMessage(result.message);
            setOtp(Array.from({ length: 6 }, () => ""));
            setStep(2);
        } catch {
            setServerError("Something went wrong. Please try again.");
        }
    };

    const goToPasswordStep = () => {
        const code = otp.join("");
        if (!/^\d{6}$/.test(code)) {
            setOtpError("Enter the 6-digit verification code.");
            return;
        }

        setOtpError("");
        setServerError("");
        setStep(3);
    };

    const onResetPassword = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setServerError("");
        setPasswordError("");

        const parsedPassword =
            resetPasswordSchema.shape.newPassword.safeParse(newPassword);
        if (!parsedPassword.success) {
            setPasswordError(
                parsedPassword.error.issues[0]?.message ??
                    "Enter a valid password.",
            );
            return;
        }

        setIsResetting(true);
        try {
            const result = await resetPasswordAction({
                email,
                otp: otp.join(""),
                newPassword: parsedPassword.data,
            });

            if (!result.success) {
                setServerError(result.message);
                return;
            }

            setSuccessMessage(
                result.message || "Your password was reset successfully.",
            );
            setStep(4);
        } catch {
            setServerError("Something went wrong. Please try again.");
        } finally {
            setIsResetting(false);
        }
    };

    const stepContent = {
        1: {
            title: "Forgot Password?",
            description:
                "Enter your email address and we’ll send you a verification code.",
        },
        2: {
            title: "Enter verification code",
            description: `Enter the 6-digit code sent to ${email}.`,
        },
        3: {
            title: "Create a new password",
            description: "Choose a new password for your account.",
        },
        4: {
            title: "Password reset",
            description: successMessage,
        },
    }[step];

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

                <div className="mb-8 mt-6 text-center">
                    <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-gray-100">
                        {step === 3 ? (
                            <Lock size={28} className="text-gray-700" />
                        ) : (
                            <Mail size={28} className="text-gray-700" />
                        )}
                    </div>
                    <h1 className="text-3xl font-bold">{stepContent.title}</h1>
                    <p className="mt-3 text-sm leading-relaxed opacity-60">
                        {stepContent.description}
                    </p>
                    {step < 4 && (
                        <p className="mt-3 text-xs font-medium text-muted-foreground">
                            Step {step} of 3
                        </p>
                    )}
                </div>

                {step === 1 && (
                    <form
                        onSubmit={handleSubmit(onEmailSubmit)}
                        className="space-y-5"
                    >
                        <div>
                            <label
                                htmlFor="reset-email"
                                className="mb-2 block text-sm font-medium"
                            >
                                Email Address
                            </label>
                            <div className="relative">
                                <Mail
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40"
                                />
                                <input
                                    id="reset-email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    aria-invalid={Boolean(errors.email)}
                                    aria-describedby={
                                        errors.email
                                            ? "reset-email-error"
                                            : undefined
                                    }
                                    {...register("email")}
                                    className="h-12 w-full rounded-md border border-gray-300 bg-transparent pl-11 pr-4 text-sm outline-none transition focus:border-primary"
                                />
                            </div>
                            {errors.email && (
                                <p
                                    id="reset-email-error"
                                    className="mt-2 text-xs text-red-500"
                                >
                                    {errors.email.message}
                                </p>
                            )}
                        </div>

                        {serverError && (
                            <p role="alert" className="text-sm text-red-500">
                                {serverError}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold uppercase tracking-wider text-background transition hover:opacity-80 disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2
                                        size={18}
                                        className="animate-spin"
                                    />
                                    Sending code…
                                </>
                            ) : (
                                <>
                                    Next
                                    <ChevronRight size={18} />
                                </>
                            )}
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <div className="space-y-5">
                        {requestMessage && (
                            <p
                                role="status"
                                className="rounded-md border border-green-200 bg-green-50 p-3 text-sm leading-relaxed text-green-700"
                            >
                                {requestMessage}
                            </p>
                        )}

                        <div>
                            <label
                                htmlFor="reset-otp-0"
                                className="mb-2 block text-sm font-medium"
                            >
                                Verification code
                            </label>
                            <OtpCodeBoxes
                                value={otp}
                                onChange={(value) => {
                                    setOtp(value);
                                    setOtpError("");
                                }}
                                error={Boolean(otpError)}
                            />
                            {otpError && (
                                <p
                                    id="reset-otp-error"
                                    role="alert"
                                    className="mt-2 text-xs text-red-500"
                                >
                                    {otpError}
                                </p>
                            )}
                        </div>

                        {serverError && (
                            <p role="alert" className="text-sm text-red-500">
                                {serverError}
                            </p>
                        )}

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setServerError("");
                                    setStep(1);
                                }}
                                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md border border-gray-300 text-sm font-semibold transition hover:bg-gray-50"
                            >
                                <ArrowLeft size={18} />
                                Previous
                            </button>
                            <button
                                type="button"
                                onClick={goToPasswordStep}
                                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold uppercase tracking-wider text-background transition hover:opacity-80"
                            >
                                Next
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <form
                        onSubmit={onResetPassword}
                        className="space-y-5"
                        noValidate
                    >
                        <div>
                            <label
                                htmlFor="new-password"
                                className="mb-2 block text-sm font-medium"
                            >
                                New Password
                            </label>
                            <input
                                id="new-password"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                value={newPassword}
                                onChange={(event) => {
                                    setNewPassword(event.target.value);
                                    setPasswordError("");
                                }}
                                aria-invalid={Boolean(passwordError)}
                                aria-describedby={
                                    passwordError
                                        ? "new-password-error"
                                        : undefined
                                }
                                className="h-12 w-full rounded-md border border-gray-300 bg-transparent px-4 text-sm outline-none transition focus:border-primary"
                            />
                            {passwordError && (
                                <p
                                    id="new-password-error"
                                    className="mt-2 text-xs text-red-500"
                                >
                                    {passwordError}
                                </p>
                            )}
                        </div>

                        {serverError && (
                            <p role="alert" className="text-sm text-red-500">
                                {serverError}
                            </p>
                        )}

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setServerError("");
                                    setStep(2);
                                }}
                                disabled={isResetting}
                                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md border border-gray-300 text-xs xs:text-sm font-semibold transition hover:bg-gray-50 disabled:opacity-50"
                            >
                                <ArrowLeft size={18} />
                                Previous
                            </button>
                            <button
                                type="submit"
                                disabled={isResetting}
                                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-primary text-xs xs:text-sm font-semibold xs:uppercase tracking-wider text-background transition hover:opacity-80 disabled:opacity-50"
                            >
                                {isResetting ? (
                                    <>
                                        <Loader2
                                            size={18}
                                            className="animate-spin"
                                        />
                                        Resetting…
                                    </>
                                ) : (
                                    "Reset Password"
                                )}
                            </button>
                        </div>
                    </form>
                )}

                {step === 4 && (
                    <div className="space-y-5">
                        <Link
                            href="/login"
                            className="flex h-12 w-full items-center justify-center rounded-md bg-primary text-sm font-semibold uppercase tracking-wider text-background transition hover:opacity-80"
                        >
                            Back to Login
                        </Link>
                    </div>
                )}

                {step !== 4 && (
                    <Link
                        href="/login"
                        className="mt-8 flex items-center justify-center gap-2 text-sm font-semibold transition hover:opacity-60"
                    >
                        <ArrowLeft size={16} />
                        Back to Login
                    </Link>
                )}
            </section>
        </main>
    );
}
