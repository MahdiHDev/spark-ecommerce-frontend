import { getProductById } from "@/app/(dashboard)/dashboard/products/_actions";
import { UpdateProductForm } from "@/components/dashboard/UpdateProductForm";
import { isAxiosError } from "axios";
import { notFound } from "next/navigation";

export default async function EditProductPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    let product;

    try {
        product = await getProductById(id);
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
            notFound();
        }
        throw error;
    }

    return <UpdateProductForm product={product} />;
}
