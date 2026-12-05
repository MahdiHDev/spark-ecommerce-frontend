"use client";

import {
    getCategories,
    type CategoryListItem,
} from "@/app/(dashboard)/dashboard/categories/_actions";
import {
    deleteProduct,
    getDeletedProducts,
    getProducts,
    restoreProduct,
    type AdminProduct,
    type DeletedAdminProduct,
    type ProductFilters,
} from "@/app/(dashboard)/dashboard/products/_actions";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import type { PaginationMeta } from "@/types/api.types";
import {
    AlertCircle,
    Image as ImageIcon,
    LoaderCircle,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

const PAGE_SIZE = 12;
const PAGE_SIZE_OPTIONS = [12, 24, 48];

const initialMeta: PaginationMeta = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
};

const initialFilters: ProductFilters = {
    searchTerm: "",
    categorySlug: "",
    minPrice: "",
    maxPrice: "",
    color: "",
    size: "",
    sortBy: "name",
    sortOrder: "asc",
};

function getVisiblePages(
    page: number,
    totalPages: number,
): (number | "ellipsis")[] {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (page <= 3) {
        return [1, 2, 3, 4, "ellipsis", totalPages];
    }
    if (page >= totalPages - 2) {
        return [
            1,
            "ellipsis",
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages,
        ];
    }

    return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages];
}

function flattenCategoryOptions(
    categories: CategoryListItem[],
    depth = 0,
): { id: string; label: string; slug: string }[] {
    return categories.flatMap((category) => [
        {
            id: category.id,
            label: `${"— ".repeat(depth)}${category.name}`,
            slug: category.slug,
        },
        ...(category.children?.length
            ? flattenCategoryOptions(category.children, depth + 1)
            : []),
    ]);
}

function formatPrice(amount: number): string {
    return `৳ ${amount.toLocaleString("en-BD", {
        maximumFractionDigits: 2,
    })}`;
}

function formatCreatedDate(date: string): string {
    return new Date(date).toLocaleDateString("en-BD", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
    });
}

export default function ProductsPage() {
    const [products, setProducts] = useState<AdminProduct[]>([]);
    const [meta, setMeta] = useState(initialMeta);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [refreshKey, setRefreshKey] = useState(0);
    const [draftFilters, setDraftFilters] =
        useState<ProductFilters>(initialFilters);
    const [filters, setFilters] = useState<ProductFilters>(initialFilters);
    const [categories, setCategories] = useState<CategoryListItem[]>([]);
    const [categoryError, setCategoryError] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [error, setError] = useState("");
    const [filterError, setFilterError] = useState("");
    const [deletedProducts, setDeletedProducts] = useState<
        DeletedAdminProduct[]
    >([]);
    const [deletedMeta, setDeletedMeta] = useState(initialMeta);
    const [deletedPage, setDeletedPage] = useState(1);
    const [deletedLoading, setDeletedLoading] = useState(true);
    const [deletedError, setDeletedError] = useState("");
    const [restoreError, setRestoreError] = useState("");
    const [restoringId, setRestoringId] = useState<string | null>(null);
    const [productToDelete, setProductToDelete] = useState<AdminProduct | null>(
        null,
    );
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState("");

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadProducts() {
            setLoading(true);
            setError("");

            try {
                const result = await getProducts({
                    ...filters,
                    page,
                    limit,
                });
                if (!isCurrentRequest) return;

                setProducts(result.products);
                setMeta(result.meta);
                setPage(
                    Math.min(
                        result.meta.page,
                        Math.max(1, result.meta.totalPages),
                    ),
                );
            } catch (caught) {
                if (!isCurrentRequest) return;
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load products.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadProducts();
        return () => {
            isCurrentRequest = false;
        };
    }, [filters, limit, page, refreshKey]);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadDeletedProducts() {
            setDeletedLoading(true);
            setDeletedError("");

            try {
                const result = await getDeletedProducts(deletedPage, limit);
                if (!isCurrentRequest) return;

                setDeletedProducts(result.products);
                setDeletedMeta(result.meta);
                setDeletedPage(
                    Math.min(
                        result.meta.page,
                        Math.max(1, result.meta.totalPages),
                    ),
                );
            } catch (caught) {
                if (!isCurrentRequest) return;
                setDeletedError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load deleted products.",
                );
            } finally {
                if (isCurrentRequest) setDeletedLoading(false);
            }
        }

        void loadDeletedProducts();
        return () => {
            isCurrentRequest = false;
        };
    }, [deletedPage, limit, refreshKey]);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadCategories() {
            setLoadingCategories(true);
            setCategoryError("");

            try {
                const result = await getCategories(1, 100);
                if (isCurrentRequest) setCategories(result.categories);
            } catch (caught) {
                if (!isCurrentRequest) return;
                setCategoryError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load categories.",
                );
            } finally {
                if (isCurrentRequest) setLoadingCategories(false);
            }
        }

        void loadCategories();
        return () => {
            isCurrentRequest = false;
        };
    }, []);

    const totalPages = Math.max(1, meta.totalPages);
    const deletedTotalPages = Math.max(1, deletedMeta.totalPages);
    const categoryOptions = flattenCategoryOptions(categories);

    async function handleDelete() {
        if (!productToDelete || deletingId !== null) return;

        setDeletingId(productToDelete.id);
        setDeleteError("");

        try {
            await deleteProduct(productToDelete.id);
            setProductToDelete(null);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setDeleteError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete the product.",
            );
        } finally {
            setDeletingId(null);
        }
    }

    async function handleRestore(id: string) {
        if (restoringId !== null) return;

        setRestoringId(id);
        setRestoreError("");

        try {
            await restoreProduct(id);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setRestoreError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to restore the product.",
            );
        } finally {
            setRestoringId(null);
        }
    }

    function updateDraftFilter<K extends keyof ProductFilters>(
        key: K,
        value: ProductFilters[K],
    ) {
        setDraftFilters((current) => ({ ...current, [key]: value }));
    }

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const minPrice = Number(draftFilters.minPrice);
        const maxPrice = Number(draftFilters.maxPrice);

        if (
            draftFilters.minPrice &&
            draftFilters.maxPrice &&
            minPrice > maxPrice
        ) {
            setFilterError("Minimum price cannot exceed maximum price.");
            return;
        }

        setFilterError("");
        setFilters({ ...draftFilters });
        setPage(1);
    }

    function clearFilters() {
        setDraftFilters(initialFilters);
        setFilters(initialFilters);
        setFilterError("");
        setPage(1);
    }

    return (
        <>
            <main className="flex-1 space-y-6 p-4 md:p-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Products
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Search, filter, and manage your product catalog.
                        </p>
                    </div>
                    <Link
                        href="/dashboard/products/create"
                        className={buttonVariants()}
                    >
                        <Plus className="size-4" />
                        Create product
                    </Link>
                </div>

                <form
                    onSubmit={applyFilters}
                    className="space-y-4 rounded-lg border bg-card p-4 md:p-5"
                >
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="space-y-2 sm:col-span-2">
                            <label
                                htmlFor="products-search"
                                className="text-sm font-medium"
                            >
                                Search
                            </label>
                            <input
                                id="products-search"
                                value={draftFilters.searchTerm}
                                onChange={(event) =>
                                    updateDraftFilter(
                                        "searchTerm",
                                        event.target.value,
                                    )
                                }
                                placeholder="Search product names and descriptions"
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="products-category"
                                className="text-sm font-medium"
                            >
                                Category
                            </label>
                            <select
                                id="products-category"
                                value={draftFilters.categorySlug}
                                onChange={(event) =>
                                    updateDraftFilter(
                                        "categorySlug",
                                        event.target.value,
                                    )
                                }
                                disabled={loadingCategories}
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                            >
                                <option value="">All categories</option>
                                {categoryOptions.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.slug}
                                    >
                                        {category.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="products-sort"
                                className="text-sm font-medium"
                            >
                                Sort by
                            </label>
                            <div className="flex gap-2">
                                <select
                                    id="products-sort"
                                    value={draftFilters.sortBy}
                                    onChange={(event) =>
                                        updateDraftFilter(
                                            "sortBy",
                                            event.target.value,
                                        )
                                    }
                                    className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <option value="name">Name</option>
                                    <option value="createdAt">
                                        Date created
                                    </option>
                                    <option value="price">Price</option>
                                </select>
                                <select
                                    aria-label="Sort order"
                                    value={draftFilters.sortOrder}
                                    onChange={(event) =>
                                        updateDraftFilter(
                                            "sortOrder",
                                            event.target.value === "desc"
                                                ? "desc"
                                                : "asc",
                                        )
                                    }
                                    className="h-10 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <option value="asc">Asc</option>
                                    <option value="desc">Desc</option>
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <span className="text-sm font-medium">
                                Price range
                            </span>
                            <div className="flex gap-2">
                                <input
                                    aria-label="Minimum price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={draftFilters.minPrice}
                                    onChange={(event) =>
                                        updateDraftFilter(
                                            "minPrice",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Min"
                                    className="h-10 min-w-0 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                                <input
                                    aria-label="Maximum price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={draftFilters.maxPrice}
                                    onChange={(event) =>
                                        updateDraftFilter(
                                            "maxPrice",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Max"
                                    className="h-10 min-w-0 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="products-filter-color"
                                className="text-sm font-medium"
                            >
                                Color
                            </label>
                            <input
                                id="products-filter-color"
                                value={draftFilters.color}
                                onChange={(event) =>
                                    updateDraftFilter(
                                        "color",
                                        event.target.value,
                                    )
                                }
                                placeholder="e.g. Black"
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="products-filter-size"
                                className="text-sm font-medium"
                            >
                                Size
                            </label>
                            <input
                                id="products-filter-size"
                                value={draftFilters.size}
                                onChange={(event) =>
                                    updateDraftFilter(
                                        "size",
                                        event.target.value,
                                    )
                                }
                                placeholder="e.g. M"
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                    </div>

                    {categoryError && (
                        <p role="alert" className="text-sm text-red-600">
                            {categoryError}
                        </p>
                    )}
                    {filterError && (
                        <p role="alert" className="text-sm text-red-600">
                            {filterError}
                        </p>
                    )}

                    <div className="flex flex-wrap justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={clearFilters}
                            disabled={loading}
                        >
                            <X className="size-4" />
                            Clear
                        </Button>
                        <Button type="submit" disabled={loading}>
                            <Search className="size-4" />
                            Apply filters
                        </Button>
                    </div>
                </form>

                <section className="overflow-hidden rounded-lg border bg-card">
                    {error ? (
                        <div
                            role="alert"
                            className="flex items-center gap-3 p-6 text-sm text-red-700"
                        >
                            <AlertCircle className="size-5 shrink-0" />
                            {error}
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1080px] text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-muted-foreground">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">
                                                Image
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Product
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Category
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Brand
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Price
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Variants
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Stock
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Status
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Created
                                            </th>
                                            <th className="px-5 py-3 text-right font-medium">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {loading ? (
                                            Array.from(
                                                { length: 5 },
                                                (_, index) => (
                                                    <tr key={index}>
                                                        {Array.from(
                                                            { length: 10 },
                                                            (_, cellIndex) => (
                                                                <td
                                                                    key={
                                                                        cellIndex
                                                                    }
                                                                    className="px-5 py-4"
                                                                >
                                                                    <Skeleton
                                                                        className={
                                                                            cellIndex ===
                                                                            0
                                                                                ? "size-12 rounded-md"
                                                                                : "h-4 w-24"
                                                                        }
                                                                    />
                                                                </td>
                                                            ),
                                                        )}
                                                    </tr>
                                                ),
                                            )
                                        ) : products.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={10}
                                                    className="px-5 py-14 text-center"
                                                >
                                                    <ImageIcon
                                                        aria-hidden="true"
                                                        className="mx-auto size-8 text-muted-foreground/60"
                                                    />
                                                    <p className="mt-3 font-medium">
                                                        No products found
                                                    </p>
                                                    <p className="mt-1 text-sm text-muted-foreground">
                                                        Adjust the filters or
                                                        create your first
                                                        product.
                                                    </p>
                                                </td>
                                            </tr>
                                        ) : (
                                            products.map((product) => (
                                                <tr
                                                    key={product.id}
                                                    className="hover:bg-muted/20"
                                                >
                                                    <td className="px-5 py-3">
                                                        {product.image ? (
                                                            // eslint-disable-next-line @next/next/no-img-element -- Load API-hosted product images directly.
                                                            <img
                                                                src={
                                                                    product.image
                                                                }
                                                                alt={
                                                                    product.name
                                                                }
                                                                width={48}
                                                                height={48}
                                                                loading="lazy"
                                                                decoding="async"
                                                                className="size-12 rounded-md border object-cover"
                                                            />
                                                        ) : (
                                                            <div
                                                                aria-label={`${product.name} has no image`}
                                                                className="flex size-12 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground"
                                                            >
                                                                <ImageIcon
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <Link
                                                            href={`/dashboard/products/${encodeURIComponent(product.id)}`}
                                                            className="font-medium hover:underline"
                                                        >
                                                            {product.name}
                                                        </Link>
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            {product.slug}
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {product.category.name}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {product.brand?.name ??
                                                            "No brand"}
                                                    </td>
                                                    <td className="px-5 py-4 tabular-nums">
                                                        {product.minPrice ===
                                                        product.maxPrice
                                                            ? formatPrice(
                                                                  product.minPrice,
                                                              )
                                                            : `${formatPrice(product.minPrice)} - ${formatPrice(product.maxPrice)}`}
                                                    </td>
                                                    <td className="px-5 py-4 tabular-nums">
                                                        {product.variantCount}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span
                                                            className={
                                                                product.inStock
                                                                    ? "text-emerald-700"
                                                                    : "text-red-600"
                                                            }
                                                        >
                                                            {product.inStock
                                                                ? "In stock"
                                                                : "Out of stock"}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span
                                                            className={
                                                                product.status ===
                                                                "ACTIVE"
                                                                    ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800"
                                                                    : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                                                            }
                                                        >
                                                            {product.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {formatCreatedDate(
                                                            product.createdAt,
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <div className="flex justify-end gap-1">
                                                            <Link
                                                                href={`/dashboard/products/${encodeURIComponent(product.id)}/edit`}
                                                                className={buttonVariants(
                                                                    {
                                                                        variant:
                                                                            "ghost",
                                                                        size: "icon-sm",
                                                                    },
                                                                )}
                                                                aria-label={`Edit ${product.name}`}
                                                                title="Edit product"
                                                            >
                                                                <Pencil aria-hidden="true" />
                                                            </Link>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon-sm"
                                                                aria-label={`Delete ${product.name}`}
                                                                title="Delete product"
                                                                onClick={() => {
                                                                    setDeleteError(
                                                                        "",
                                                                    );
                                                                    setProductToDelete(
                                                                        product,
                                                                    );
                                                                }}
                                                                disabled={
                                                                    deletingId !==
                                                                    null
                                                                }
                                                            >
                                                                <Trash2 aria-hidden="true" />
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-muted-foreground">
                                    {meta.total === 0
                                        ? "No products"
                                        : `Page ${page} of ${totalPages} | ${meta.total} products`}
                                </p>
                                <Pagination className="mx-0 w-auto justify-end">
                                    <PaginationContent>
                                        <PaginationItem>
                                            <PaginationPrevious
                                                href={`?page=${Math.max(1, page - 1)}`}
                                                aria-disabled={
                                                    loading || page <= 1
                                                }
                                                className={
                                                    loading || page <= 1
                                                        ? "pointer-events-none opacity-50"
                                                        : undefined
                                                }
                                                tabIndex={
                                                    loading || page <= 1
                                                        ? -1
                                                        : undefined
                                                }
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    if (!loading && page > 1) {
                                                        setPage(page - 1);
                                                    }
                                                }}
                                            />
                                        </PaginationItem>
                                        {getVisiblePages(page, totalPages).map(
                                            (pageItem, index) => (
                                                <PaginationItem
                                                    key={`${pageItem}-${index}`}
                                                >
                                                    {pageItem === "ellipsis" ? (
                                                        <PaginationEllipsis />
                                                    ) : (
                                                        <PaginationLink
                                                            href={`?page=${pageItem}`}
                                                            isActive={
                                                                pageItem ===
                                                                page
                                                            }
                                                            aria-disabled={
                                                                loading
                                                            }
                                                            tabIndex={
                                                                loading
                                                                    ? -1
                                                                    : undefined
                                                            }
                                                            onClick={(
                                                                event,
                                                            ) => {
                                                                event.preventDefault();
                                                                if (
                                                                    !loading &&
                                                                    pageItem !==
                                                                        page
                                                                ) {
                                                                    setPage(
                                                                        pageItem,
                                                                    );
                                                                }
                                                            }}
                                                        >
                                                            {pageItem}
                                                        </PaginationLink>
                                                    )}
                                                </PaginationItem>
                                            ),
                                        )}
                                        <PaginationItem>
                                            <PaginationNext
                                                href={`?page=${Math.min(totalPages, page + 1)}`}
                                                aria-disabled={
                                                    loading ||
                                                    page >= totalPages
                                                }
                                                className={
                                                    loading ||
                                                    page >= totalPages
                                                        ? "pointer-events-none opacity-50"
                                                        : undefined
                                                }
                                                tabIndex={
                                                    loading ||
                                                    page >= totalPages
                                                        ? -1
                                                        : undefined
                                                }
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    if (
                                                        !loading &&
                                                        page < totalPages
                                                    ) {
                                                        setPage(page + 1);
                                                    }
                                                }}
                                            />
                                        </PaginationItem>
                                    </PaginationContent>
                                </Pagination>
                                <div className="flex items-center gap-2">
                                    <label
                                        htmlFor="products-page-size"
                                        className="text-sm text-muted-foreground"
                                    >
                                        Rows per page
                                    </label>
                                    <select
                                        id="products-page-size"
                                        value={limit}
                                        onChange={(event) => {
                                            setLimit(
                                                Number(event.target.value),
                                            );
                                            setPage(1);
                                        }}
                                        disabled={loading}
                                        className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                    >
                                        {PAGE_SIZE_OPTIONS.map((option) => (
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </>
                    )}
                </section>

                <section className="overflow-hidden rounded-lg border bg-card">
                    <div className="border-b px-5 py-4">
                        <h2 className="font-semibold">Deleted products</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Restore deleted products to make them active again.
                        </p>
                    </div>

                    {restoreError && (
                        <p
                            role="alert"
                            className="px-5 pt-4 text-sm text-red-600"
                        >
                            {restoreError}
                        </p>
                    )}

                    {deletedError ? (
                        <div
                            role="alert"
                            className="flex items-center gap-3 p-6 text-sm text-red-700"
                        >
                            <AlertCircle className="size-5 shrink-0" />
                            {deletedError}
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-muted-foreground">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">
                                                Image
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Product
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Slug
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Deleted
                                            </th>
                                            <th className="px-5 py-3 text-right font-medium">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {deletedLoading ? (
                                            Array.from(
                                                { length: 3 },
                                                (_, index) => (
                                                    <tr key={index}>
                                                        {Array.from(
                                                            { length: 4 },
                                                            (_, cellIndex) => (
                                                                <td
                                                                    key={
                                                                        cellIndex
                                                                    }
                                                                    className="px-5 py-4"
                                                                >
                                                                    <Skeleton className="h-4 w-24" />
                                                                </td>
                                                            ),
                                                        )}
                                                    </tr>
                                                ),
                                            )
                                        ) : deletedProducts.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className="px-5 py-10 text-center text-muted-foreground"
                                                >
                                                    No deleted products.
                                                </td>
                                            </tr>
                                        ) : (
                                            deletedProducts.map((product) => (
                                                <tr
                                                    key={product.id}
                                                    className="hover:bg-muted/20"
                                                >
                                                    <td className="px-5 py-3">
                                                        {product.image ? (
                                                            // eslint-disable-next-line @next/next/no-img-element -- Load API-hosted product images directly.
                                                            <img
                                                                src={
                                                                    product.image
                                                                }
                                                                alt={
                                                                    product.name
                                                                }
                                                                width={48}
                                                                height={48}
                                                                loading="lazy"
                                                                decoding="async"
                                                                className="size-12 rounded-md border object-cover"
                                                            />
                                                        ) : (
                                                            <div
                                                                aria-label={`${product.name} has no image`}
                                                                className="flex size-12 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground"
                                                            >
                                                                <ImageIcon
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 font-medium">
                                                        {product.name}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {product.slug}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {product.deletedAt
                                                            ? formatCreatedDate(
                                                                  product.deletedAt,
                                                              )
                                                            : "—"}
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <div className="flex justify-end">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() =>
                                                                    void handleRestore(
                                                                        product.id,
                                                                    )
                                                                }
                                                                disabled={
                                                                    deletedLoading ||
                                                                    restoringId !==
                                                                        null
                                                                }
                                                            >
                                                                {restoringId ===
                                                                product.id ? (
                                                                    <LoaderCircle className="size-4 animate-spin" />
                                                                ) : (
                                                                    <RotateCcw className="size-4" />
                                                                )}
                                                                Restore
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex items-center justify-between border-t px-5 py-4">
                                <p className="text-sm text-muted-foreground">
                                    {deletedMeta.total === 0
                                        ? "No deleted products"
                                        : `Page ${deletedPage} of ${deletedTotalPages} · ${deletedMeta.total} products`}
                                </p>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setDeletedPage((current) =>
                                                Math.max(1, current - 1),
                                            )
                                        }
                                        disabled={
                                            deletedLoading || deletedPage <= 1
                                        }
                                    >
                                        Previous
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setDeletedPage((current) =>
                                                Math.min(
                                                    deletedTotalPages,
                                                    current + 1,
                                                ),
                                            )
                                        }
                                        disabled={
                                            deletedLoading ||
                                            deletedPage >= deletedTotalPages
                                        }
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </section>
            </main>
            <Dialog
                open={productToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && deletingId === null) {
                        setProductToDelete(null);
                        setDeleteError("");
                    }
                }}
            >
                <DialogContent showCloseButton={false}>
                    <DialogHeader>
                        <DialogTitle>Delete product?</DialogTitle>
                        <DialogDescription>
                            Delete &quot;{productToDelete?.name}&quot;? You can
                            restore it from the deleted products section.
                        </DialogDescription>
                    </DialogHeader>
                    {deleteError && (
                        <p role="alert" className="text-sm text-red-600">
                            {deleteError}
                        </p>
                    )}
                    <DialogFooter>
                        <DialogClose
                            render={
                                <Button
                                    variant="outline"
                                    disabled={deletingId !== null}
                                />
                            }
                        >
                            Cancel
                        </DialogClose>
                        <Button
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={deletingId !== null}
                        >
                            {deletingId !== null ? (
                                <>
                                    <LoaderCircle className="size-4 animate-spin" />
                                    Deleting…
                                </>
                            ) : (
                                "Delete product"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
