import VerifyOtpForm from "@/components/modules/auth/VerifyOtpForm";

type VerifyOtpPageProps = {
    searchParams: Promise<{ email?: string }>;
};

export default async function VerifyOtpPage({
    searchParams,
}: VerifyOtpPageProps) {
    const { email } = await searchParams;

    return <VerifyOtpForm email={email ?? ""} />;
}
