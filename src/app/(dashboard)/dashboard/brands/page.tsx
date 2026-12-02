"use client";

import { BrandFormDialog } from "@/components/dashboard/BrandFormDialog";
import { Button } from "@/components/ui/button";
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
    Eye,
    Image as ImageIcon,
    LoaderCircle,
    Pencil,
    Plus,
    RotateCcw,
    Trash,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
    deleteBrand,
    getBrandById,
    getBrands,
    getDeletedBrands,
    restoreBrand,
    type Brand,
} from "./_actions";

const PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [1, 10, 20, 50, 100];

const initialMeta: PaginationMeta = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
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

function formatCreatedDate(date: string) {
    return new Date(date).toLocaleDateString("en-BD", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
    });
}

export default function BrandsPage() {
    const [brands, setBrands] = useState<Brand[]>([]);
    const [meta, setMeta] = useState(initialMeta);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [refreshKey, setRefreshKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [editError, setEditError] = useState("");
    const [loadingViewBrandId, setLoadingViewBrandId] = useState<string | null>(
        null,
    );
    const [loadingEditBrandId, setLoadingEditBrandId] = useState<string | null>(
        null,
    );
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [brandToEdit, setBrandToEdit] = useState<Brand | null>(null);
    const [brandToView, setBrandToView] = useState<Brand | null>(null);
    const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);
    const [deleteError, setDeleteError] = useState("");
    const [deletedBrands, setDeletedBrands] = useState<Brand[]>([]);
    const [deletedMeta, setDeletedMeta] = useState(initialMeta);
    const [deletedPage, setDeletedPage] = useState(1);
    const [deletedLoading, setDeletedLoading] = useState(true);
    const [deletedError, setDeletedError] = useState("");
    const [restoreError, setRestoreError] = useState("");
    const [restoringId, setRestoringId] = useState<string | null>(null);
    const [dialogVersion, setDialogVersion] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadBrands() {
            setLoading(true);
            setError("");

            try {
                const result = await getBrands(page, limit);
                if (!isCurrentRequest) return;

                setBrands(result.brands);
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
                        : "Unable to load brands.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadBrands();
        return () => {
            isCurrentRequest = false;
        };
    }, [page, limit, refreshKey]);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadDeletedBrands() {
            setDeletedLoading(true);
            setDeletedError("");

            try {
                const result = await getDeletedBrands(deletedPage, limit);
                if (!isCurrentRequest) return;

                setDeletedBrands(result.brands);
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
                        : "Unable to load deleted brands.",
                );
            } finally {
                if (isCurrentRequest) setDeletedLoading(false);
            }
        }

        void loadDeletedBrands();
        return () => {
            isCurrentRequest = false;
        };
    }, [deletedPage, limit, refreshKey]);

    const totalPages = Math.max(1, meta.totalPages);
    const deletedTotalPages = Math.max(1, deletedMeta.totalPages);

    function openCreateDialog() {
        setEditError("");
        setBrandToEdit(null);
        setDialogVersion((current) => current + 1);
        setDialogOpen(true);
    }

    async function openEditDialog(brand: Brand) {
        setEditError("");
        setLoadingEditBrandId(brand.id);

        try {
            const fullBrand = await getBrandById(brand.id);
            setBrandToEdit(fullBrand);
            setDialogVersion((current) => current + 1);
            setDialogOpen(true);
        } catch (caught) {
            setEditError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to load brand details.",
            );
        } finally {
            setLoadingEditBrandId(null);
        }
    }

    async function openViewDialog(brand: Brand) {
        setEditError("");
        setLoadingViewBrandId(brand.id);

        try {
            const fullBrand = await getBrandById(brand.id);
            setBrandToView(fullBrand);
        } catch (caught) {
            setEditError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to load brand details.",
            );
        } finally {
            setLoadingViewBrandId(null);
        }
    }

    async function handleDelete() {
        if (!brandToDelete || deletingId !== null) return;

        setDeletingId(brandToDelete.id);
        setDeleteError("");

        try {
            await deleteBrand(brandToDelete.id);
            setBrandToDelete(null);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setDeleteError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete the brand.",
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
            await restoreBrand(id);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setRestoreError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to restore the brand.",
            );
        } finally {
            setRestoringId(null);
        }
    }

    return (
        <>
            <main className="flex-1 space-y-6 p-4 md:p-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Brands
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            View and manage the brands in your catalog.
                        </p>
                    </div>
                    <Button onClick={openCreateDialog}>
                        <Plus className="size-4" />
                        Add brand
                    </Button>
                </div>

                {editError && (
                    <p
                        role="alert"
                        className="flex items-center gap-2 text-sm text-red-600"
                    >
                        <AlertCircle className="size-4" />
                        {editError}
                    </p>
                )}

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
                                <table className="w-full min-w-[760px] text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-muted-foreground">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">
                                                Logo
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Name
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Slug
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Products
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
                                                            { length: 6 },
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
                                                                                ? "size-10 rounded-md"
                                                                                : "h-4 w-24"
                                                                        }
                                                                    />
                                                                </td>
                                                            ),
                                                        )}
                                                    </tr>
                                                ),
                                            )
                                        ) : brands.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className="px-5 py-14 text-center"
                                                >
                                                    <ImageIcon
                                                        aria-hidden="true"
                                                        className="mx-auto size-8 text-muted-foreground/60"
                                                    />
                                                    <p className="mt-3 font-medium">
                                                        No brands yet
                                                    </p>
                                                    <p className="mt-1 text-sm text-muted-foreground">
                                                        Add a brand to start
                                                        organizing your catalog.
                                                    </p>
                                                </td>
                                            </tr>
                                        ) : (
                                            brands.map((brand) => (
                                                <tr
                                                    key={brand.id}
                                                    className="hover:bg-muted/20"
                                                >
                                                    <td className="px-5 py-3">
                                                        {brand.logoUrl ? (
                                                            <Image
                                                                src={
                                                                    brand.logoUrl
                                                                }
                                                                alt={`${brand.name} logo`}
                                                                width={40}
                                                                height={40}
                                                                unoptimized
                                                                className="size-10 rounded-md border object-contain p-1"
                                                            />
                                                        ) : (
                                                            <div
                                                                aria-label={`${brand.name} has no logo`}
                                                                className="flex size-10 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground"
                                                            >
                                                                <ImageIcon
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 font-medium">
                                                        <div>{brand.name}</div>
                                                        {brand.description && (
                                                            <p className="mt-1 max-w-xs truncate text-xs font-normal text-muted-foreground">
                                                                {
                                                                    brand.description
                                                                }
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {brand.slug}
                                                    </td>
                                                    <td className="px-5 py-4 tabular-nums">
                                                        {brand.products ?? "—"}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {formatCreatedDate(
                                                            brand.createdAt,
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <div className="flex gap-2 justify-end">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="icon"
                                                                onClick={() => {
                                                                    void openViewDialog(
                                                                        brand,
                                                                    );
                                                                }}
                                                                disabled={
                                                                    loadingViewBrandId !==
                                                                    null
                                                                }
                                                                aria-label={`View ${brand.name}`}
                                                                title={`View ${brand.name}`}
                                                            >
                                                                {loadingViewBrandId ===
                                                                brand.id ? (
                                                                    <LoaderCircle className="size-4 animate-spin" />
                                                                ) : (
                                                                    <Eye className="size-4" />
                                                                )}
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                className="bg-blue-600 text-white hover:bg-blue-700 hover:text-white hover:cursor-pointer"
                                                                size="icon"
                                                                onClick={() => {
                                                                    void openEditDialog(
                                                                        brand,
                                                                    );
                                                                }}
                                                                disabled={
                                                                    loadingEditBrandId !==
                                                                    null
                                                                }
                                                                aria-label={`Edit ${brand.name}`}
                                                                title={`Edit ${brand.name}`}
                                                            >
                                                                {loadingEditBrandId ===
                                                                brand.id ? (
                                                                    <LoaderCircle className="size-4 animate-spin" />
                                                                ) : (
                                                                    <Pencil className="size-4" />
                                                                )}
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                className="bg-red-600 text-white hover:bg-red-700 hover:text-white cursor-pointer"
                                                                size="icon"
                                                                onClick={() => {
                                                                    setDeleteError(
                                                                        "",
                                                                    );
                                                                    setBrandToDelete(
                                                                        brand,
                                                                    );
                                                                }}
                                                                disabled={
                                                                    loadingViewBrandId !==
                                                                        null ||
                                                                    loadingEditBrandId !==
                                                                        null ||
                                                                    deletingId !==
                                                                        null
                                                                }
                                                                aria-label={`Delete ${brand.name}`}
                                                                title={`Delete ${brand.name}`}
                                                            >
                                                                {deletingId ===
                                                                brand.id ? (
                                                                    <LoaderCircle className="size-4 animate-spin" />
                                                                ) : (
                                                                    <Trash className="size-4" />
                                                                )}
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
                                        ? "No brands"
                                        : `Page ${page} of ${totalPages} · ${meta.total} brands`}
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
                                        htmlFor="brands-page-size"
                                        className="text-sm text-muted-foreground"
                                    >
                                        Rows per page
                                    </label>
                                    <select
                                        id="brands-page-size"
                                        value={limit}
                                        onChange={(event) => {
                                            setLimit(
                                                Number(event.target.value),
                                            );
                                            setPage(1);
                                            setDeletedPage(1);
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
                        <h2 className="font-semibold">Deleted brands</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Restore brands to make them active again.
                        </p>
                    </div>

                    {restoreError && (
                        <p role="alert" className="px-5 pt-4 text-sm text-red-600">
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
                                <table className="w-full min-w-[800px] text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-muted-foreground">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">
                                                Logo
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Name
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Slug
                                            </th>
                                            <th className="px-5 py-3 font-medium">
                                                Products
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
                                                            { length: 6 },
                                                            (_, cellIndex) => (
                                                                <td
                                                                    key={cellIndex}
                                                                    className="px-5 py-4"
                                                                >
                                                                    <Skeleton
                                                                        className={
                                                                            cellIndex ===
                                                                            0
                                                                                ? "size-10 rounded-md"
                                                                                : "h-4 w-24"
                                                                        }
                                                                    />
                                                                </td>
                                                            ),
                                                        )}
                                                    </tr>
                                                ),
                                            )
                                        ) : deletedBrands.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className="px-5 py-10 text-center text-muted-foreground"
                                                >
                                                    No deleted brands.
                                                </td>
                                            </tr>
                                        ) : (
                                            deletedBrands.map((brand) => (
                                                <tr
                                                    key={brand.id}
                                                    className="hover:bg-muted/20"
                                                >
                                                    <td className="px-5 py-3">
                                                        {brand.logoUrl ? (
                                                            // eslint-disable-next-line @next/next/no-img-element -- Load API-hosted logos directly.
                                                            <img
                                                                src={brand.logoUrl}
                                                                alt={`${brand.name} logo`}
                                                                width={40}
                                                                height={40}
                                                                loading="lazy"
                                                                decoding="async"
                                                                className="size-10 rounded-md border object-contain p-1"
                                                            />
                                                        ) : (
                                                            <div
                                                                aria-label={`${brand.name} has no logo`}
                                                                className="flex size-10 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground"
                                                            >
                                                                <ImageIcon
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 font-medium">
                                                        {brand.name}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {brand.slug}
                                                    </td>
                                                    <td className="px-5 py-4 tabular-nums">
                                                        {brand.products ?? "—"}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {brand.deletedAt
                                                            ? formatCreatedDate(
                                                                  brand.deletedAt,
                                                              )
                                                            : "—"}
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <div className="flex justify-end">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    void handleRestore(
                                                                        brand.id,
                                                                    )
                                                                }
                                                                disabled={
                                                                    deletedLoading ||
                                                                    restoringId !==
                                                                        null
                                                                }
                                                            >
                                                                {restoringId ===
                                                                brand.id ? (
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
                                        ? "No deleted brands"
                                        : `Page ${deletedPage} of ${deletedTotalPages} · ${deletedMeta.total} brands`}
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

            <BrandFormDialog
                key={dialogVersion}
                brand={brandToEdit}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSaved={() => setRefreshKey((current) => current + 1)}
            />

            <Dialog
                open={brandToView !== null}
                onOpenChange={(open) => {
                    if (!open) setBrandToView(null);
                }}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Brand details</DialogTitle>
                        <DialogDescription>
                            View information about this brand.
                        </DialogDescription>
                    </DialogHeader>

                    {brandToView && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-4">
                                {brandToView.logoUrl ? (
                                    <Image
                                        src={brandToView.logoUrl}
                                        alt={`${brandToView.name} logo`}
                                        width={64}
                                        height={64}
                                        unoptimized
                                        className="size-16 rounded-lg border bg-muted/20 object-contain p-2"
                                    />
                                ) : (
                                    <div
                                        aria-label={`${brandToView.name} has no logo`}
                                        className="flex size-16 items-center justify-center rounded-lg border bg-muted/40 text-muted-foreground"
                                    >
                                        <ImageIcon
                                            aria-hidden="true"
                                            className="size-6"
                                        />
                                    </div>
                                )}
                                <div>
                                    <h3 className="text-lg font-semibold">
                                        {brandToView.name}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        /{brandToView.slug}
                                    </p>
                                </div>
                            </div>

                            <dl className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Products
                                    </dt>
                                    <dd className="mt-1 font-medium tabular-nums">
                                        {brandToView.products ?? "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Created
                                    </dt>
                                    <dd className="mt-1 font-medium">
                                        {formatCreatedDate(
                                            brandToView.createdAt,
                                        )}
                                    </dd>
                                </div>
                                <div className="sm:col-span-2">
                                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Description
                                    </dt>
                                    <dd className="mt-1 whitespace-pre-wrap text-muted-foreground">
                                        {brandToView.description ||
                                            "No description"}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    )}

                    <DialogFooter showCloseButton />
                </DialogContent>
            </Dialog>

            <Dialog
                open={brandToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && deletingId === null) {
                        setBrandToDelete(null);
                        setDeleteError("");
                    }
                }}
            >
                <DialogContent showCloseButton={false}>
                    <DialogHeader>
                        <DialogTitle>Delete brand?</DialogTitle>
                        <DialogDescription>
                            Delete &quot;{brandToDelete?.name}&quot;? You can
                            restore it from the deleted brands section.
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
                                "Delete brand"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
