import type { ReactNode } from "react";
import { AuthFlowProvider } from "@/components/modules/auth/AuthFlowProvider";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return <AuthFlowProvider>{children}</AuthFlowProvider>;
}
