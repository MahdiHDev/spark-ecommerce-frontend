"use client";

import {
    addProductsToCollection,
    createCollection,
    getCollectionById,
    getCollections,
    removeProductFromCollection,
    updateCollection,
    type CollectionDetails,
    type CollectionFilters,
    type CollectionPayload,
    type CollectionRecord,
} from "@/app/(dashboard)/dashboard/collection/_actions";
import {
    getProducts,
    type AdminProduct,
} from "@/app/(dashboard)/dashboard/products/_actions";
import { Button } from "@/components/ui/button";
import {
    Dialog,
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
    PackagePlus,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

const PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50];
const PRODUCT_PICKER_PAGE_SIZE = 8;
const INITIAL_FILTERS: CollectionFilters = {
    searchTerm: "",
    isActive: "",
    sortBy: "createdAt",
    sortOrder: "desc",
};

const initialMeta: PaginationMeta = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
};

const initialProductMeta: PaginationMeta = {
    page: 1,
    limit: PRODUCT_PICKER_PAGE_SIZE,
    total: 0,
    totalPages: 1,
};

type CollectionFormValues = {
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    isActive: boolean;
};

const emptyCollectionForm: CollectionFormValues = {
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    isActive: true,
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

function formatCreatedDate(date: string): string {
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "—";
    return value.toLocaleDateString("en-BD", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
    });
}

export default function CollectionsPage() {
    const [collections, setCollections] = useState<CollectionRecord[]>([]);
    const [meta, setMeta] = useState(initialMeta);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [notice, setNotice] = useState("");

    const [formOpen, setFormOpen] = useState(false);
    const [collectionToEdit, setCollectionToEdit] =
        useState<CollectionRecord | null>(null);
    const [formValues, setFormValues] =
        useState<CollectionFormValues>(emptyCollectionForm);
    const [formError, setFormError] = useState("");
    const [savingCollection, setSavingCollection] = useState(false);

    const [collectionToDelete, setCollectionToDelete] =
        useState<CollectionRecord | null>(null);
    const [deleteError, setDeleteError] = useState("");
    const [deletingCollection, setDeletingCollection] = useState(false);

    const [collectionToManage, setCollectionToManage] =
        useState<CollectionRecord | null>(null);
    const [collectionDetails, setCollectionDetails] =
        useState<CollectionDetails | null>(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState("");
    const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);
    const [productSearchDraft, setProductSearchDraft] = useState("");
    const [productSearch, setProductSearch] = useState("");
    const [productPage, setProductPage] = useState(1);
    const [products, setProducts] = useState<AdminProduct[]>([]);
    const [productMeta, setProductMeta] = useState(initialProductMeta);
    const [productsLoading, setProductsLoading] = useState(false);
    const [productsError, setProductsError] = useState("");
    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    const [savingProducts, setSavingProducts] = useState(false);
    const [removingProductId, setRemovingProductId] = useState<string | null>(
        null,
    );

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadCollections() {
            setLoading(true);
            setError("");

            try {
                const result = await getCollections(page, limit, filters);
                if (!isCurrentRequest) return;

                setCollections(result.collections);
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
                        : "Unable to load collections.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadCollections();
        return () => {
            isCurrentRequest = false;
        };
    }, [page, limit, filters, refreshKey]);

    useEffect(() => {
        const collectionId = collectionToManage?.id;
        if (!collectionId) return;
        let isCurrentRequest = true;

        async function loadCollectionDetails(id: string) {
            setDetailsLoading(true);
            setDetailsError("");

            try {
                const details = await getCollectionById(id);
                if (isCurrentRequest) setCollectionDetails(details);
            } catch (caught) {
                if (!isCurrentRequest) return;
                setDetailsError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load collection products.",
                );
            } finally {
                if (isCurrentRequest) setDetailsLoading(false);
            }
        }

        void loadCollectionDetails(collectionId);
        return () => {
            isCurrentRequest = false;
        };
    }, [collectionToManage?.id, detailsRefreshKey]);

    useEffect(() => {
        if (!collectionToManage) return;
        let isCurrentRequest = true;

        async function loadProducts() {
            setProductsLoading(true);
            setProductsError("");

            try {
                const result = await getProducts({
                    searchTerm: productSearch,
                    categorySlug: "",
                    minPrice: "",
                    maxPrice: "",
                    color: "",
                    size: "",
                    sortBy: "name",
                    sortOrder: "asc",
                    page: productPage,
                    limit: PRODUCT_PICKER_PAGE_SIZE,
                });
                if (!isCurrentRequest) return;
                setProducts(result.products);
                setProductMeta(result.meta);
            } catch (caught) {
                if (!isCurrentRequest) return;
                setProductsError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load products.",
                );
            } finally {
                if (isCurrentRequest) setProductsLoading(false);
            }
        }

        void loadProducts();
        return () => {
            isCurrentRequest = false;
        };
    }, [collectionToManage, productSearch, productPage]);

    const totalPages = Math.max(1, meta.totalPages);
    const productTotalPages = Math.max(1, productMeta.totalPages);
    const attachedProductIds = new Set(
        collectionDetails?.products.map(({ productId }) => productId) ?? [],
    );

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFilters({
            ...draftFilters,
            searchTerm: draftFilters.searchTerm.trim(),
        });
        setPage(1);
    }

    function clearFilters() {
        setDraftFilters(INITIAL_FILTERS);
        setFilters(INITIAL_FILTERS);
        setPage(1);
    }

    function openCreateDialog() {
        setCollectionToEdit(null);
        setFormValues(emptyCollectionForm);
        setFormError("");
        setFormOpen(true);
    }

    function openEditDialog(collection: CollectionRecord) {
        setCollectionToEdit(collection);
        setFormValues({
            name: collection.name,
            slug: collection.slug,
            description: collection.description ?? "",
            imageUrl: collection.imageUrl ?? "",
            isActive: collection.isActive,
        });
        setFormError("");
        setFormOpen(true);
    }

    async function handleSaveCollection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (savingCollection) return;

        const payload: CollectionPayload = {
            name: formValues.name.trim(),
            slug: formValues.slug.trim(),
            description: formValues.description.trim() || null,
            imageUrl: formValues.imageUrl.trim() || null,
            isActive: formValues.isActive,
        };

        setSavingCollection(true);
        setFormError("");
        setNotice("");

        try {
            if (collectionToEdit) {
                const changes: Partial<CollectionPayload> = {};
                if (payload.name !== collectionToEdit.name) {
                    changes.name = payload.name;
                }
                if (payload.slug !== collectionToEdit.slug) {
                    changes.slug = payload.slug;
                }
                if (payload.description !== collectionToEdit.description) {
                    changes.description = payload.description;
                }
                if (payload.imageUrl !== collectionToEdit.imageUrl) {
                    changes.imageUrl = payload.imageUrl;
                }
                if (payload.isActive !== collectionToEdit.isActive) {
                    changes.isActive = payload.isActive;
                }
                if (Object.keys(changes).length === 0) {
                    setFormOpen(false);
                    return;
                }
                await updateCollection(collectionToEdit.id, changes);
                setNotice(`Updated "${payload.name}".`);
            } else {
                await createCollection(payload);
                setNotice(`Created "${payload.name}".`);
                setPage(1);
            }

            setFormOpen(false);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setFormError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to save the collection.",
            );
        } finally {
            setSavingCollection(false);
        }
    }

    // async function handleDeleteCollection() {
    //     if (!collectionToDelete || deletingCollection) return;

    //     setDeletingCollection(true);
    //     setDeleteError("");
    //     try {
    //         await deleteCollection(collectionToDelete.id);
    //         setNotice(`Deleted "${collectionToDelete.name}".`);
    //         setCollectionToDelete(null);
    //         setRefreshKey((current) => current + 1);
    //     } catch (caught) {
    //         setDeleteError(
    //             caught instanceof Error
    //                 ? caught.message
    //                 : "Unable to delete the collection.",
    //         );
    //     } finally {
    //         setDeletingCollection(false);
    //     }
    // }

    function openProductManager(collection: CollectionRecord) {
        setCollectionToManage(collection);
        setCollectionDetails(null);
        setDetailsError("");
        setProductsError("");
        setProductSearchDraft("");
        setProductSearch("");
        setProductPage(1);
        setSelectedProductIds([]);
    }

    function applyProductSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setProductSearch(productSearchDraft.trim());
        setProductPage(1);
    }

    function toggleProductSelection(productId: string) {
        setSelectedProductIds((current) =>
            current.includes(productId)
                ? current.filter((id) => id !== productId)
                : [...current, productId],
        );
    }

    async function handleAddProducts() {
        if (
            !collectionToManage ||
            selectedProductIds.length === 0 ||
            savingProducts
        ) {
            return;
        }

        setSavingProducts(true);
        setProductsError("");
        try {
            await addProductsToCollection(
                collectionToManage.id,
                selectedProductIds,
            );
            setSelectedProductIds([]);
            setDetailsRefreshKey((current) => current + 1);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setProductsError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to add products to the collection.",
            );
        } finally {
            setSavingProducts(false);
        }
    }

    async function handleRemoveProduct(productId: string) {
        if (
            !collectionToManage ||
            removingProductId !== null ||
            savingProducts
        ) {
            return;
        }

        setRemovingProductId(productId);
        setDetailsError("");
        try {
            await removeProductFromCollection(collectionToManage.id, productId);
            setDetailsRefreshKey((current) => current + 1);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setDetailsError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to remove the product.",
            );
        } finally {
            setRemovingProductId(null);
        }
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Collections
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Create collections and manage their products.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRefreshKey((current) => current + 1)}
                        disabled={loading}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={loading ? "animate-spin" : undefined}
                        />
                        Refresh
                    </Button>
                    <Button type="button" onClick={openCreateDialog}>
                        <Plus aria-hidden="true" />
                        Create collection
                    </Button>
                </div>
            </div>

            <form
                onSubmit={applyFilters}
                className="space-y-4 rounded-lg border bg-card p-4 md:p-5"
            >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="space-y-2 sm:col-span-2">
                        <label
                            htmlFor="collections-search"
                            className="text-sm font-medium"
                        >
                            Search collections
                        </label>
                        <input
                            id="collections-search"
                            value={draftFilters.searchTerm}
                            onChange={(event) =>
                                setDraftFilters((current) => ({
                                    ...current,
                                    searchTerm: event.target.value,
                                }))
                            }
                            placeholder="Search by name or slug"
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="collections-active-filter"
                            className="text-sm font-medium"
                        >
                            Visibility
                        </label>
                        <select
                            id="collections-active-filter"
                            value={draftFilters.isActive}
                            onChange={(event) =>
                                setDraftFilters((current) => ({
                                    ...current,
                                    isActive:
                                        event.target.value === "true" ||
                                        event.target.value === "false"
                                            ? event.target.value
                                            : "",
                                }))
                            }
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">All collections</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor="collections-sort"
                            className="text-sm font-medium"
                        >
                            Sort by
                        </label>
                        <div className="flex gap-2">
                            <select
                                id="collections-sort"
                                value={draftFilters.sortBy}
                                onChange={(event) =>
                                    setDraftFilters((current) => ({
                                        ...current,
                                        sortBy:
                                            event.target.value === "name"
                                                ? "name"
                                                : "createdAt",
                                    }))
                                }
                                className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <option value="createdAt">Date created</option>
                                <option value="name">Name</option>
                            </select>
                            <select
                                aria-label="Sort order"
                                value={draftFilters.sortOrder}
                                onChange={(event) =>
                                    setDraftFilters((current) => ({
                                        ...current,
                                        sortOrder:
                                            event.target.value === "asc"
                                                ? "asc"
                                                : "desc",
                                    }))
                                }
                                className="h-10 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <option value="desc">Desc</option>
                                <option value="asc">Asc</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={clearFilters}
                        disabled={loading}
                    >
                        <X aria-hidden="true" />
                        Clear
                    </Button>
                    <Button type="submit" disabled={loading}>
                        <Search aria-hidden="true" />
                        Apply filters
                    </Button>
                </div>
            </form>

            {notice && (
                <p
                    role="status"
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                    {notice}
                </p>
            )}

            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                >
                    <AlertCircle className="size-5 shrink-0" />
                    <span>{error}</span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="ml-auto"
                        onClick={() => setRefreshKey((current) => current + 1)}
                    >
                        Retry
                    </Button>
                </div>
            )}

            <section className="overflow-hidden rounded-lg border bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className="border-b bg-muted/40 text-muted-foreground">
                            <tr>
                                <th className="px-5 py-3 font-medium">Image</th>
                                <th className="px-5 py-3 font-medium">Name</th>
                                <th className="px-5 py-3 font-medium">Slug</th>
                                <th className="px-5 py-3 font-medium">
                                    Products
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
                                Array.from({ length: 5 }, (_, rowIndex) => (
                                    <tr key={rowIndex}>
                                        {Array.from(
                                            { length: 7 },
                                            (_, cellIndex) => (
                                                <td
                                                    key={cellIndex}
                                                    className="px-5 py-4"
                                                >
                                                    <Skeleton
                                                        className={
                                                            cellIndex === 0
                                                                ? "size-12 rounded-md"
                                                                : "h-4 w-24"
                                                        }
                                                    />
                                                </td>
                                            ),
                                        )}
                                    </tr>
                                ))
                            ) : error ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-5 py-12 text-center text-muted-foreground"
                                    >
                                        Collections could not be loaded.
                                    </td>
                                </tr>
                            ) : collections.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-5 py-14 text-center"
                                    >
                                        <p className="font-medium">
                                            No collections found
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {filters.searchTerm ||
                                            filters.isActive
                                                ? "No collections match your search or filters."
                                                : "Create your first collection to get started."}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                collections.map((collection) => (
                                    <tr
                                        key={collection.id}
                                        className="hover:bg-muted/20"
                                    >
                                        <td className="px-5 py-3">
                                            {collection.imageUrl ? (
                                                // eslint-disable-next-line @next/next/no-img-element -- Collection images are provided by the API.
                                                <img
                                                    src={collection.imageUrl}
                                                    alt=""
                                                    width={48}
                                                    height={48}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="size-12 rounded-md border object-cover"
                                                />
                                            ) : (
                                                <span
                                                    aria-hidden="true"
                                                    className="flex size-12 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground"
                                                >
                                                    <ImageIcon className="size-4" />
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-medium">
                                                {collection.name}
                                            </p>
                                            {collection.description && (
                                                <p className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
                                                    {collection.description}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-muted-foreground">
                                            {collection.slug}
                                        </td>
                                        <td className="px-5 py-4 tabular-nums">
                                            {collection._count.products}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                                    collection.isActive
                                                        ? "bg-emerald-100 text-emerald-800"
                                                        : "bg-muted text-muted-foreground"
                                                }`}
                                            >
                                                {collection.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-muted-foreground">
                                            {formatCreatedDate(
                                                collection.createdAt,
                                            )}
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    aria-label={`Manage products in ${collection.name}`}
                                                    title="Manage products"
                                                    onClick={() =>
                                                        openProductManager(
                                                            collection,
                                                        )
                                                    }
                                                >
                                                    <PackagePlus aria-hidden="true" />
                                                    Products
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Edit ${collection.name}`}
                                                    title="Edit collection"
                                                    onClick={() =>
                                                        openEditDialog(
                                                            collection,
                                                        )
                                                    }
                                                >
                                                    <Pencil aria-hidden="true" />
                                                </Button>
                                                {/* <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete ${collection.name}`}
                                                    title="Delete collection"
                                                    onClick={() => {
                                                        setCollectionToDelete(
                                                            collection,
                                                        );
                                                        setDeleteError("");
                                                    }}
                                                >
                                                    <Trash2
                                                        aria-hidden="true"
                                                        className="text-destructive"
                                                    />
                                                </Button> */}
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
                            ? "No collections"
                            : `Page ${page} of ${totalPages} | ${meta.total} collections`}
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
                                        loading || page <= 1 ? -1 : undefined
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
                                                isActive={pageItem === page}
                                                aria-disabled={loading}
                                                tabIndex={
                                                    loading ? -1 : undefined
                                                }
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    if (
                                                        !loading &&
                                                        pageItem !== page
                                                    ) {
                                                        setPage(pageItem);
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
                                        if (!loading && page < totalPages) {
                                            setPage(page + 1);
                                        }
                                    }}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                    <div className="flex items-center gap-2">
                        <label
                            htmlFor="collections-page-size"
                            className="text-sm text-muted-foreground"
                        >
                            Rows per page
                        </label>
                        <select
                            id="collections-page-size"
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
            </section>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader className="pr-8">
                        <DialogTitle>
                            {collectionToEdit
                                ? "Edit collection"
                                : "Create collection"}
                        </DialogTitle>
                        <DialogDescription>
                            Add the collection details and choose whether it is
                            visible in the store.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSaveCollection} className="space-y-4">
                        <div className="space-y-2">
                            <label
                                htmlFor="collection-name"
                                className="text-sm font-medium"
                            >
                                Name
                            </label>
                            <input
                                id="collection-name"
                                required
                                maxLength={100}
                                value={formValues.name}
                                onChange={(event) =>
                                    setFormValues((current) => ({
                                        ...current,
                                        name: event.target.value,
                                    }))
                                }
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="collection-slug"
                                className="text-sm font-medium"
                            >
                                Slug
                            </label>
                            <input
                                id="collection-slug"
                                required
                                maxLength={120}
                                value={formValues.slug}
                                onChange={(event) =>
                                    setFormValues((current) => ({
                                        ...current,
                                        slug: event.target.value,
                                    }))
                                }
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="collection-description"
                                className="text-sm font-medium"
                            >
                                Description
                            </label>
                            <textarea
                                id="collection-description"
                                value={formValues.description}
                                onChange={(event) =>
                                    setFormValues((current) => ({
                                        ...current,
                                        description: event.target.value,
                                    }))
                                }
                                rows={3}
                                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="collection-image-url"
                                className="text-sm font-medium"
                            >
                                Image URL
                            </label>
                            <input
                                id="collection-image-url"
                                type="url"
                                value={formValues.imageUrl}
                                onChange={(event) =>
                                    setFormValues((current) => ({
                                        ...current,
                                        imageUrl: event.target.value,
                                    }))
                                }
                                placeholder="https://..."
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={formValues.isActive}
                                onChange={(event) =>
                                    setFormValues((current) => ({
                                        ...current,
                                        isActive: event.target.checked,
                                    }))
                                }
                                className="size-4 rounded border"
                            />
                            Active and visible in the store
                        </label>
                        {formError && (
                            <p role="alert" className="text-sm text-red-600">
                                {formError}
                            </p>
                        )}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                                disabled={savingCollection}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    savingCollection ||
                                    !formValues.name.trim() ||
                                    !formValues.slug.trim()
                                }
                            >
                                {savingCollection && (
                                    <LoaderCircle
                                        aria-hidden="true"
                                        className="animate-spin"
                                    />
                                )}
                                {collectionToEdit ? "Save changes" : "Create"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={collectionToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setCollectionToDelete(null);
                }}
            >
                {/* {collectionToDelete && (
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Delete collection?</DialogTitle>
                            <DialogDescription>
                                This will permanently delete{" "}
                                <span className="font-medium text-foreground">
                                    {collectionToDelete.name}
                                </span>
                                . This action cannot be undone.
                            </DialogDescription>
                        </DialogHeader>
                        {deleteError && (
                            <p role="alert" className="text-sm text-red-600">
                                {deleteError}
                            </p>
                        )}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCollectionToDelete(null)}
                                disabled={deletingCollection}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={() => void handleDeleteCollection()}
                                disabled={deletingCollection}
                            >
                                {deletingCollection && (
                                    <LoaderCircle
                                        aria-hidden="true"
                                        className="animate-spin"
                                    />
                                )}
                                Delete collection
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                )} */}
            </Dialog>

            <Dialog
                open={collectionToManage !== null}
                onOpenChange={(open) => {
                    if (!open) setCollectionToManage(null);
                }}
            >
                {collectionToManage && (
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
                        <DialogHeader className="pr-8">
                            <DialogTitle>
                                Manage products · {collectionToManage.name}
                            </DialogTitle>
                            <DialogDescription>
                                Add active products to this collection or remove
                                products already assigned to it.
                            </DialogDescription>
                        </DialogHeader>

                        {(detailsError || productsError) && (
                            <div
                                role="alert"
                                className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                            >
                                {detailsError || productsError}
                            </div>
                        )}

                        <div className="grid gap-6 lg:grid-cols-2">
                            <section aria-labelledby="collection-current-products">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <h3
                                        id="collection-current-products"
                                        className="font-semibold"
                                    >
                                        Current products
                                    </h3>
                                    <span className="text-sm text-muted-foreground">
                                        {collectionDetails?.products.length ??
                                            collectionToManage._count.products}
                                    </span>
                                </div>
                                <div className="max-h-[55vh] space-y-2 overflow-y-auto rounded-lg border p-3">
                                    {detailsLoading ? (
                                        Array.from(
                                            { length: 3 },
                                            (_, index) => (
                                                <Skeleton
                                                    key={index}
                                                    className="h-16 w-full"
                                                />
                                            ),
                                        )
                                    ) : collectionDetails?.products.length ? (
                                        collectionDetails.products.map(
                                            ({ productId, product }) => (
                                                <div
                                                    key={productId}
                                                    className="flex items-center gap-3 rounded-md border p-2"
                                                >
                                                    {product.images[0]?.url ? (
                                                        // eslint-disable-next-line @next/next/no-img-element -- Product images are provided by the API.
                                                        <img
                                                            src={
                                                                product
                                                                    .images[0]
                                                                    .url
                                                            }
                                                            alt=""
                                                            width={48}
                                                            height={48}
                                                            className="size-12 rounded object-cover"
                                                        />
                                                    ) : (
                                                        <span className="flex size-12 items-center justify-center rounded bg-muted text-muted-foreground">
                                                            <ImageIcon className="size-4" />
                                                        </span>
                                                    )}
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-medium">
                                                            {product.name}
                                                        </p>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {product.slug}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            void handleRemoveProduct(
                                                                productId,
                                                            )
                                                        }
                                                        disabled={
                                                            removingProductId !==
                                                                null ||
                                                            savingProducts
                                                        }
                                                    >
                                                        {removingProductId ===
                                                        productId ? (
                                                            <LoaderCircle
                                                                aria-hidden="true"
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <X aria-hidden="true" />
                                                        )}
                                                        Remove
                                                    </Button>
                                                </div>
                                            ),
                                        )
                                    ) : (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            This collection has no products yet.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section aria-labelledby="collection-add-products">
                                <h3
                                    id="collection-add-products"
                                    className="mb-3 font-semibold"
                                >
                                    Add products
                                </h3>
                                <form
                                    onSubmit={applyProductSearch}
                                    className="mb-3 flex gap-2"
                                >
                                    <label
                                        className="sr-only"
                                        htmlFor="collection-product-search"
                                    >
                                        Search products
                                    </label>
                                    <input
                                        id="collection-product-search"
                                        value={productSearchDraft}
                                        onChange={(event) =>
                                            setProductSearchDraft(
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Search products by name"
                                        className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    />
                                    <Button
                                        type="submit"
                                        variant="outline"
                                        disabled={productsLoading}
                                        aria-label="Search products"
                                    >
                                        <Search aria-hidden="true" />
                                    </Button>
                                </form>
                                <div className="max-h-[48vh] space-y-2 overflow-y-auto rounded-lg border p-3">
                                    {productsLoading ? (
                                        Array.from(
                                            { length: 4 },
                                            (_, index) => (
                                                <Skeleton
                                                    key={index}
                                                    className="h-16 w-full"
                                                />
                                            ),
                                        )
                                    ) : products.length ? (
                                        products.map((product) => {
                                            const alreadyAdded =
                                                attachedProductIds.has(
                                                    product.id,
                                                );
                                            const isSelected =
                                                selectedProductIds.includes(
                                                    product.id,
                                                );

                                            return (
                                                <label
                                                    key={product.id}
                                                    className={`flex items-center gap-3 rounded-md border p-2 ${
                                                        alreadyAdded
                                                            ? "cursor-not-allowed opacity-50"
                                                            : "cursor-pointer hover:bg-muted/40"
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        disabled={alreadyAdded}
                                                        onChange={() =>
                                                            toggleProductSelection(
                                                                product.id,
                                                            )
                                                        }
                                                        className="size-4 shrink-0"
                                                    />
                                                    {product.image ? (
                                                        // eslint-disable-next-line @next/next/no-img-element -- Product images are provided by the API.
                                                        <img
                                                            src={product.image}
                                                            alt=""
                                                            width={48}
                                                            height={48}
                                                            className="size-12 rounded object-cover"
                                                        />
                                                    ) : (
                                                        <span className="flex size-12 items-center justify-center rounded bg-muted text-muted-foreground">
                                                            <ImageIcon className="size-4" />
                                                        </span>
                                                    )}
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-sm font-medium">
                                                            {product.name}
                                                        </span>
                                                        <span className="block truncate text-xs text-muted-foreground">
                                                            {alreadyAdded
                                                                ? "Already in collection"
                                                                : product.slug}
                                                        </span>
                                                    </span>
                                                </label>
                                            );
                                        })
                                    ) : (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            No products found.
                                        </p>
                                    )}
                                </div>
                                <div className="mt-3 flex items-center justify-between gap-3">
                                    <p className="text-xs text-muted-foreground">
                                        {productMeta.total} products
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setProductPage((current) =>
                                                    Math.max(1, current - 1),
                                                )
                                            }
                                            disabled={
                                                productsLoading ||
                                                productPage <= 1
                                            }
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setProductPage((current) =>
                                                    Math.min(
                                                        productTotalPages,
                                                        current + 1,
                                                    ),
                                                )
                                            }
                                            disabled={
                                                productsLoading ||
                                                productPage >= productTotalPages
                                            }
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    className="mt-3 w-full"
                                    onClick={() => void handleAddProducts()}
                                    disabled={
                                        selectedProductIds.length === 0 ||
                                        savingProducts ||
                                        detailsLoading
                                    }
                                >
                                    {savingProducts && (
                                        <LoaderCircle
                                            aria-hidden="true"
                                            className="animate-spin"
                                        />
                                    )}
                                    Add selected products
                                    {selectedProductIds.length > 0 &&
                                        ` (${selectedProductIds.length})`}
                                </Button>
                            </section>
                        </div>
                        <DialogFooter showCloseButton />
                    </DialogContent>
                )}
            </Dialog>
        </main>
    );
}
