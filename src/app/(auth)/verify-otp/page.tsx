import { Suspense } from "react";
import VerifyOtpForm from "@/components/modules/auth/VerifyOtpForm";

type VerifyOtpPageProps = {
    searchParams: Promise<{ email?: string }>;
};

async function VerifyOtpContent({
    searchParams,
}: VerifyOtpPageProps) {
    const { email } = await searchParams;
    return <VerifyOtpForm email={email ?? ""} />;
}

export default function VerifyOtpPage(props: VerifyOtpPageProps) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center px-5 py-12">
                    <p role="status" className="text-sm text-muted-foreground">
                        Loading email verification…
                    </p>
                </main>
            }
        >
            <VerifyOtpContent searchParams={props.searchParams} />
        </Suspense>
    );
}
