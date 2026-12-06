import { getStoreProductById } from "@/app/(store)/products/_actions";
import { isAxiosError } from "axios";
import { notFound } from "next/navigation";
import ProductDetailsClient from "./ProductDetailsClient";

export default async function ProductDetailsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    let product: Awaited<ReturnType<typeof getStoreProductById>>;

    try {
        product = await getStoreProductById(id);
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
            notFound();
        }
        throw error;
    }

    return <ProductDetailsClient key={product.id} product={product} />;
}
