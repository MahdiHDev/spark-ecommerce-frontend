import { getCoupons } from "../../_actions";
import { CouponForm } from "../../_components/CouponForm";
import { notFound } from "next/navigation";

export default async function EditCouponPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const coupons = await getCoupons();
    const coupon = coupons.find((item) => item.id === id);

    if (!coupon) {
        notFound();
    }

    return <CouponForm coupon={coupon} />;
}
