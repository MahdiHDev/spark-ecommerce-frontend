"use client";

import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/mock-categories";
import { DEFAULT_CATEGORY_IMAGE } from "@/lib/mock-categories";
import type { PaginationMeta } from "@/types/api.types";
import {
    AlertCircle,
    LoaderCircle,
    Pencil,
    Plus,
    Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteCategory, getCategories } from "./_actions";

type CategoryRow = {
    category: Category;
    parentName: string;
    depth: number;
};

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [1, 10, 20, 50, 100];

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

function flattenCategories(
    categories: Category[],
    parentName = "—",
    depth = 0,
): CategoryRow[] {
    return categories.flatMap((category) => [
        { category, parentName, depth },
        ...(category.children?.length
            ? flattenCategories(category.children, category.name, depth + 1)
            : []),
    ]);
}

export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
    const [meta, setMeta] = useState<PaginationMeta>({
        page: 1,
        limit: DEFAULT_PAGE_SIZE,
        total: 0,
        totalPages: 1,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
        null,
    );
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadCategories() {
            setLoading(true);
            setError("");

            try {
                const response = await getCategories(page, limit);
                if (!isCurrentRequest) return;

                setCategories(response.categories);
                setMeta(response.meta);
                const lastPage = Math.max(1, response.meta.totalPages);
                setPage(Math.min(response.meta.page, lastPage));
            } catch (caught) {
                if (!isCurrentRequest) return;
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load categories.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadCategories();
        return () => {
            isCurrentRequest = false;
        };
    }, [page, limit, refreshKey]);

    const totalPages = Math.max(1, meta.totalPages);
    const rows = flattenCategories(categories);

    async function handleDelete() {
        if (!categoryToDelete || deletingId !== null) return;

        setDeletingId(categoryToDelete.id);
        setActionError("");

        try {
            await deleteCategory(categoryToDelete.id);
            setCategoryToDelete(null);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete the category.",
            );
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <>
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Categories
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        View and manage your product categories.
                    </p>
                </div>
                <Link
                    href="/dashboard/categories/create"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                >
                    <Plus className="size-4" />
                    Create category
                </Link>
            </div>

            <section className="overflow-hidden rounded-lg border bg-white">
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
                                            Image
                                        </th>
                                        <th className="px-5 py-3 font-medium">
                                            Name
                                        </th>
                                        <th className="px-5 py-3 font-medium">
                                            Slug
                                        </th>
                                        <th className="px-5 py-3 font-medium">
                                            Parent category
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
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-5 py-12 text-center text-muted-foreground"
                                            >
                                                Loading categories…
                                            </td>
                                        </tr>
                                    ) : rows.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-5 py-12 text-center text-muted-foreground"
                                            >
                                                No categories found. Create your
                                                first category to get started.
                                            </td>
                                        </tr>
                                    ) : (
                                        rows.map(
                                            ({
                                                category,
                                                parentName,
                                                depth,
                                            }) => (
                                                <tr
                                                    key={category.id}
                                                    className="hover:bg-muted/20"
                                                >
                                                    <td className="px-5 py-3">
                                                        <Image
                                                            src={
                                                                category.image ??
                                                                DEFAULT_CATEGORY_IMAGE
                                                            }
                                                            alt={category.name}
                                                            width={48}
                                                            height={48}
                                                            unoptimized
                                                            className="size-12 rounded-md border object-cover"
                                                        />
                                                    </td>
                                                    <td className="px-5 py-4 font-medium">
                                                        <span
                                                            style={{
                                                                paddingLeft: `${depth * 20}px`,
                                                            }}
                                                        >
                                                            {category.name}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {category.slug}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {parentName}
                                                    </td>
                                                    <td className="px-5 py-4 text-muted-foreground">
                                                        {new Date(
                                                            category.createdAt,
                                                        ).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <div className="flex justify-end gap-2">
                                                            <Link
                                                                href={`/dashboard/categories/${encodeURIComponent(category.id)}/edit`}
                                                                aria-label={`Edit ${category.name}`}
                                                                title={`Edit ${category.name}`}
                                                                className="inline-flex size-9 items-center justify-center rounded-md border transition hover:bg-muted"
                                                            >
                                                                <Pencil className="size-4" />
                                                            </Link>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setCategoryToDelete(
                                                                        category,
                                                                    );
                                                                    setActionError(
                                                                        "",
                                                                    );
                                                                }}
                                                                disabled={
                                                                    loading ||
                                                                    deletingId !==
                                                                        null
                                                                }
                                                                aria-label={`Delete ${category.name}`}
                                                                title={`Delete ${category.name}`}
                                                                className="inline-flex size-9 items-center justify-center rounded-md border text-red-600 transition hover:bg-red-50 disabled:pointer-events-none disabled:opacity-50"
                                                            >
                                                                {deletingId ===
                                                                category.id ? (
                                                                    <LoaderCircle className="size-4 animate-spin" />
                                                                ) : (
                                                                    <Trash2 className="size-4" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ),
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-muted-foreground">
                                {meta.total === 0
                                    ? "No categories"
                                    : `Page ${page} of ${totalPages} · ${meta.total} categories`}
                            </p>

                            <Pagination className="mx-0 w-auto justify-end">
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href={`?page=${Math.max(1, page - 1)}`}
                                            aria-disabled={loading || page <= 1}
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
                                                            pageItem === page
                                                        }
                                                        aria-disabled={loading}
                                                        tabIndex={
                                                            loading
                                                                ? -1
                                                                : undefined
                                                        }
                                                        onClick={(event) => {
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
                                                loading || page >= totalPages
                                            }
                                            className={
                                                loading || page >= totalPages
                                                    ? "pointer-events-none opacity-50"
                                                    : undefined
                                            }
                                            tabIndex={
                                                loading || page >= totalPages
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
                                    htmlFor="categories-page-size"
                                    className="text-sm text-muted-foreground"
                                >
                                    Rows per page
                                </label>
                                <select
                                    id="categories-page-size"
                                    value={limit}
                                    onChange={(event) => {
                                        setLimit(Number(event.target.value));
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
        </main>
        <Dialog
            open={categoryToDelete !== null}
            onOpenChange={(open) => {
                if (!open && deletingId === null) {
                    setCategoryToDelete(null);
                    setActionError("");
                }
            }}
        >
            <DialogContent showCloseButton={false}>
                <DialogHeader>
                    <DialogTitle>Delete category?</DialogTitle>
                    <DialogDescription>
                        Delete &quot;{categoryToDelete?.name}&quot;? This
                        cannot be undone.
                    </DialogDescription>
                </DialogHeader>
                {actionError && (
                    <p role="alert" className="text-sm text-red-600">
                        {actionError}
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
                            "Delete category"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
}
