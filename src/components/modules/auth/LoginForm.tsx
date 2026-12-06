"use client";

import { LoginFormValues, loginSchema } from "@/zod/auth.validation";
import { Button } from "@/components/ui/button";
import { loginAction } from "@/app/(auth)/login/_action";
import { zodResolver } from "@hookform/resolvers/zod";
import { AUTH_STATE_CHANGED_EVENT } from "@/hooks/useProfileUser";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

interface LoginFormProps {
    redirectPath?: string;
}

const LoginForm = ({ redirectPath }: LoginFormProps) => {
    const router = useRouter();

    const [showPassword, setShowPassword] = useState(false);
    const [serverError, setServerError] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const onSubmit = async (data: LoginFormValues) => {
        setServerError("");

        try {
            const result = await loginAction(data);

            if (!result.success) {
                setServerError(result.message);
                return;
            }

            window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));
            router.push(redirectPath || "/");
            router.refresh();
        } catch {
            setServerError("Something went wrong. Please try again.");
        }
    };

    const handleGoogleLogin = () => {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
            setServerError("Google sign-in is currently unavailable.");
            return;
        }

        const googleLoginUrl = new URL(
            "auth/login/google",
            `${apiUrl.replace(/\/+$/, "")}/`,
        );
        window.location.assign(googleLoginUrl.toString());
    };

    return (
        <main className="flex min-h-screen items-center justify-center px-5 py-12">
            <section className="w-full max-w-md rounded-xl border border-border bg-card shadow-md">
                <header className="px-6 pt-6 text-center">
                    <Link href="/" className="inline-block">
                        <Image
                            src="/images/logo.png"
                            alt="MENS FASHION"
                            width={120}
                            height={38}
                            className="mx-auto h-auto brightness-0"
                        />
                    </Link>

                    <div className="mb-6 mt-5">
                        <h1 className="text-2xl font-bold">Welcome Back!</h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Please enter your credentials to log in.
                        </p>
                    </div>
                </header>

                <div className="px-6 pb-6">
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div>
                            <label
                                htmlFor="email"
                                className="mb-2 block text-sm font-medium"
                            >
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                placeholder="Enter your email"
                                autoComplete="email"
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={errors.email ? "email-error" : undefined}
                                {...register("email")}
                                className="h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                            />
                            {errors.email && (
                                <p id="email-error" className="mt-2 text-xs text-destructive">
                                    {errors.email.message}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="mb-2 block text-sm font-medium"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    aria-invalid={Boolean(errors.password)}
                                    aria-describedby={
                                        errors.password ? "password-error" : undefined
                                    }
                                    {...register("password")}
                                    className="h-11 w-full rounded-md border border-input bg-transparent px-3 pr-12 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="absolute right-1 top-1/2 -translate-y-1/2"
                                >
                                    {showPassword ? (
                                        <EyeOff aria-hidden="true" />
                                    ) : (
                                        <Eye aria-hidden="true" />
                                    )}
                                </Button>
                            </div>
                            {errors.password && (
                                <p
                                    id="password-error"
                                    className="mt-2 text-xs text-destructive"
                                >
                                    {errors.password.message}
                                </p>
                            )}
                        </div>

                        <div className="text-right">
                            <Link
                                href="/forgot-password"
                                className="text-sm text-primary underline-offset-4 hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>

                        {serverError && (
                            <p role="alert" className="text-sm text-destructive">
                                {serverError}
                            </p>
                        )}

                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-11 w-full font-semibold"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    Logging in...
                                </>
                            ) : (
                                "Log In"
                            )}
                        </Button>
                    </form>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-border" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="bg-card px-2 text-muted-foreground">
                                Or continue with
                            </span>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        className="h-11 w-full"
                        onClick={handleGoogleLogin}
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 48 48"
                            className="size-5"
                        >
                            <path
                                fill="#EA4335"
                                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                            />
                            <path
                                fill="#4285F4"
                                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.97 46.98 31.86 46.98 24.55z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"
                            />
                            <path
                                fill="#34A853"
                                d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.9 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                            />
                        </svg>
                        Sign in with Google
                    </Button>
                </div>

                <footer className="border-t border-border px-6 py-4 text-center">
                    <p className="text-sm text-muted-foreground">
                        Don&apos;t have an account?{" "}
                        <Link
                            href="/register"
                            className="font-medium text-primary underline-offset-4 hover:underline"
                        >
                            Sign Up for an account
                        </Link>
                    </p>
                </footer>
            </section>
        </main>
    );
};

export default LoginForm;
