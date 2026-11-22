import { Suspense } from "react";
import LoginForm from "@/components/modules/auth/LoginForm";

interface LoginParams {
    searchParams: Promise<{ redirect?: string }>;
}

const LoginPageContent = async ({ searchParams }: LoginParams) => {
    const params = await searchParams;
    return <LoginForm redirectPath={params.redirect} />;
};

const LoginPage = ({ searchParams }: LoginParams) => (
    <Suspense
        fallback={
            <main className="flex min-h-screen items-center justify-center px-5 py-12">
                <p role="status">Loading login...</p>
            </main>
        }
    >
        <LoginPageContent searchParams={searchParams} />
    </Suspense>
);

export default LoginPage;
