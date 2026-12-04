import { getProductById } from "@/app/(dashboard)/dashboard/products/_actions";
import { buttonVariants } from "@/components/ui/button";
import { ProductDeleteButton } from "@/components/dashboard/ProductDeleteButton";
import {
    AlertCircle,
    ArrowLeft,
    Image as ImageIcon,
    Pencil,
} from "lucide-react";
import { isAxiosError } from "axios";
import Link from "next/link";
import { notFound } from "next/navigation";

function formatPrice(amount: number): string {
    return `৳ ${amount.toLocaleString("en-BD")}`;
}

function formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString("en-BD", {
              dateStyle: "medium",
              timeStyle: "short",
          });
}

function getStatusClassName(status: string): string {
    if (status === "ACTIVE") {
        return "bg-emerald-100 text-emerald-800";
    }
    if (status === "DRAFT") {
        return "bg-amber-100 text-amber-800";
    }
    return "bg-muted text-muted-foreground";
}

export default async function ProductDetailsPage({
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

    const images = [...product.images].sort(
        (first, second) => first.position - second.position,
    );
    const optionValueNames = new Map(
        product.productOptions.flatMap((option) =>
            option.values.map((value) => [value.id, value.value] as const),
        ),
    );

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="space-y-4">
                <Link
                    href="/dashboard/products"
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to products
                </Link>
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {product.name}
                            </h1>
                            <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClassName(product.status)}`}
                            >
                                {product.status}
                            </span>
                        </div>
                        <p className="mt-1 break-all text-sm text-muted-foreground">
                            {product.slug}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={`/dashboard/products/${encodeURIComponent(product.id)}/edit`}
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <Pencil aria-hidden="true" />
                            Edit product
                        </Link>
                        <ProductDeleteButton
                            productId={product.id}
                            productName={product.name}
                        />
                    </div>
                </div>
            </div>

            <section className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
                <div className="space-y-4 rounded-lg border bg-card p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Product images</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {images.length}{" "}
                            {images.length === 1 ? "image" : "images"}
                            {product.imageAttribute
                                ? ` · grouped by ${product.imageAttribute}`
                                : ""}
                        </p>
                    </div>
                    {images.length > 0 ? (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {images.map((image) => {
                                const groupLabel =
                                    image.groupValue ??
                                    (image.optionValueId
                                        ? optionValueNames.get(
                                              image.optionValueId,
                                          )
                                        : undefined);

                                return (
                                    <figure
                                        key={image.id}
                                        className="overflow-hidden rounded-md border"
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element -- Load API-hosted product images directly. */}
                                        <img
                                            src={image.url}
                                            alt={image.name}
                                            width={480}
                                            height={360}
                                            loading="lazy"
                                            decoding="async"
                                            className="aspect-[4/3] w-full bg-muted/30 object-cover"
                                        />
                                        <figcaption className="space-y-1 p-3">
                                            <p
                                                className="truncate text-sm font-medium"
                                                title={image.name}
                                            >
                                                {image.name}
                                            </p>
                                            {groupLabel && (
                                                <p className="text-xs text-muted-foreground">
                                                    {product.imageAttribute ??
                                                        "Option"}
                                                    : {groupLabel}
                                                </p>
                                            )}
                                        </figcaption>
                                    </figure>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex min-h-40 flex-col items-center justify-center rounded-md border border-dashed text-muted-foreground">
                            <ImageIcon
                                aria-hidden="true"
                                className="size-7"
                            />
                            <p className="mt-2 text-sm">No product images</p>
                        </div>
                    )}
                </div>

                <div className="space-y-5 rounded-lg border bg-card p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Product information</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {product.description?.trim() ||
                                "No description provided."}
                        </p>
                    </div>

                    <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Category
                            </dt>
                            <dd className="mt-1 text-sm">
                                {product.category.name}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Brand
                            </dt>
                            <dd className="mt-1 text-sm">
                                {product.brand?.name ?? "No brand"}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Product ID
                            </dt>
                            <dd className="mt-1 break-all font-mono text-xs">
                                {product.id}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Created
                            </dt>
                            <dd className="mt-1 text-sm">
                                {formatDate(product.createdAt)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Last updated
                            </dt>
                            <dd className="mt-1 text-sm">
                                {formatDate(product.updatedAt)}
                            </dd>
                        </div>
                    </dl>
                </div>
            </section>

            <section className="space-y-4 rounded-lg border bg-card p-5 md:p-6">
                <div>
                    <h2 className="font-semibold">Options</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {product.productOptions.length}{" "}
                        {product.productOptions.length === 1
                            ? "option"
                            : "options"}
                    </p>
                </div>
                {product.productOptions.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {product.productOptions.map((option) => (
                            <div
                                key={option.id}
                                className="space-y-3 rounded-md border p-4"
                            >
                                <h3 className="text-sm font-medium">
                                    {option.name}
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {option.values.map((value) => (
                                        <span
                                            key={value.id}
                                            className="rounded-full bg-muted px-3 py-1 text-xs"
                                        >
                                            {value.value}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        This product has no options.
                    </p>
                )}
            </section>

            <section className="space-y-4 rounded-lg border bg-card">
                <div className="px-5 pt-5 md:px-6 md:pt-6">
                    <h2 className="font-semibold">Variants</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Pricing and inventory by SKU.
                    </p>
                </div>
                {product.variants.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[780px] text-left text-sm">
                            <thead className="border-y bg-muted/40 text-muted-foreground">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        SKU
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Price
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Compare-at
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Stock
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Attributes
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {[...product.variants]
                                    .sort(
                                        (first, second) =>
                                            first.position - second.position,
                                    )
                                    .map((variant) => (
                                        <tr
                                            key={variant.id}
                                            className="hover:bg-muted/20"
                                        >
                                            <td className="px-5 py-3 font-mono text-xs">
                                                {variant.sku}
                                            </td>
                                            <td className="px-5 py-3 tabular-nums">
                                                {formatPrice(variant.price)}
                                            </td>
                                            <td className="px-5 py-3 tabular-nums text-muted-foreground">
                                                {variant.compareAtPrice == null
                                                    ? "—"
                                                    : formatPrice(
                                                          variant.compareAtPrice,
                                                      )}
                                            </td>
                                            <td className="px-5 py-3 tabular-nums">
                                                {variant.stockQuantity}
                                            </td>
                                            <td className="px-5 py-3 text-muted-foreground">
                                                {Object.entries(
                                                    variant.attributes ?? {},
                                                )
                                                    .map(
                                                        ([key, value]) =>
                                                            `${key}: ${value}`,
                                                    )
                                                    .join(", ") || "—"}
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="flex items-start gap-3 border-t px-5 py-4 text-sm text-muted-foreground md:px-6">
                        <AlertCircle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0"
                        />
                        This product has no variant inventory.
                    </div>
                )}
            </section>

        </main>
    );
}
