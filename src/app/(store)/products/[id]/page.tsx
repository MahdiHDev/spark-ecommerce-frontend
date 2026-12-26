import { getStoreProductBySlug } from "@/app/(store)/products/_actions";
import { isAxiosError } from "axios";
import { notFound } from "next/navigation";
import ProductDetailsClient from "./ProductDetailsClient";

export default async function ProductDetailsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id: slug } = await params;
    let product: Awaited<ReturnType<typeof getStoreProductBySlug>>;

    try {
        product = await getStoreProductBySlug(slug);
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
            notFound();
        }
        throw error;
    }

    return <ProductDetailsClient key={product.id} product={product} />;
}
