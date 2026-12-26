"use client";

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
import { Input } from "@/components/ui/input";
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Grip,
    Image as ImageIcon,
    LoaderCircle,
    Plus,
    RotateCcw,
    Search,
    Trash2,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type DragEvent } from "react";
import {
    addFeaturedCategories,
    deleteFeaturedCategory,
    getAllCategoryOptions,
    getDeletedFeaturedCategories,
    getFeaturedCategories,
    restoreFeaturedCategory,
    updateFeaturedCategoryPositions,
    type FeaturedCategory,
} from "./_actions";

type CategoryOption = {
    id: string;
    name: string;
    depth: number;
};

function reorderCategories(
    categories: FeaturedCategory[],
    fromIndex: number,
    toIndex: number,
): FeaturedCategory[] {
    const reordered = [...categories];
    const [movedCategory] = reordered.splice(fromIndex, 1);
    if (!movedCategory) return categories;

    reordered.splice(toIndex, 0, movedCategory);
    return reordered.map((category, position) => ({ ...category, position }));
}

function hasSameOrder(
    first: FeaturedCategory[],
    second: FeaturedCategory[],
): boolean {
    return (
        first.length === second.length &&
        first.every((category, index) => category.id === second[index]?.id)
    );
}

export default function FeaturedCategoriesPage() {
    const [featuredCategories, setFeaturedCategories] = useState<
        FeaturedCategory[]
    >([]);
    const [deletedFeaturedCategories, setDeletedFeaturedCategories] = useState<
        FeaturedCategory[]
    >([]);
    const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>(
        [],
    );
    const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
        [],
    );
    const [categorySearch, setCategorySearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [actionError, setActionError] = useState("");
    const [adding, setAdding] = useState(false);
    const [savingOrder, setSavingOrder] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [restoringId, setRestoringId] = useState<string | null>(null);
    const [categoryToDelete, setCategoryToDelete] =
        useState<FeaturedCategory | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const featuredCategoriesRef = useRef(featuredCategories);
    const dragStateRef = useRef<{
        id: string;
        original: FeaturedCategory[];
    } | null>(null);
    const isBusy =
        adding || savingOrder || deletingId !== null || restoringId !== null;

    useEffect(() => {
        featuredCategoriesRef.current = featuredCategories;
    }, [featuredCategories]);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadFeaturedCategories() {
            setLoading(true);
            setLoadError("");

            try {
                const [featured, deleted, categories] = await Promise.all([
                    getFeaturedCategories(),
                    getDeletedFeaturedCategories(),
                    getAllCategoryOptions(),
                ]);
                if (!isCurrentRequest) return;

                const orderedFeatured = [...featured].sort(
                    (first, second) => first.position - second.position,
                );
                const orderedDeleted = [...deleted].sort(
                    (first, second) => first.position - second.position,
                );
                setFeaturedCategories(orderedFeatured);
                featuredCategoriesRef.current = orderedFeatured;
                setDeletedFeaturedCategories(orderedDeleted);
                setCategoryOptions(categories);
            } catch (caught) {
                if (!isCurrentRequest) return;
                setLoadError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load featured categories.",
                );
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadFeaturedCategories();
        return () => {
            isCurrentRequest = false;
        };
    }, [refreshKey]);

    const assignedCategoryIds = new Set([
        ...featuredCategories.map((category) => category.id),
        ...deletedFeaturedCategories.map((category) => category.id),
    ]);
    const availableCategories = categoryOptions.filter(
        (category) =>
            !assignedCategoryIds.has(category.id) &&
            category.name.toLowerCase().includes(categorySearch.toLowerCase()),
    );

    async function saveOrder(
        original: FeaturedCategory[],
        reordered: FeaturedCategory[],
    ) {
        if (isBusy || hasSameOrder(original, reordered)) return;

        const positions = original.map((category) =>
            reordered.findIndex((item) => item.id === category.id),
        );
        if (positions.some((position) => position < 0)) {
            setActionError(
                "Unable to save the featured category order. Refresh and try again.",
            );
            setFeaturedCategories(original);
            featuredCategoriesRef.current = original;
            return;
        }

        setFeaturedCategories(reordered);
        featuredCategoriesRef.current = reordered;
        setActionError("");
        setSavingOrder(true);

        try {
            await updateFeaturedCategoryPositions(positions);
        } catch (caught) {
            setFeaturedCategories(original);
            featuredCategoriesRef.current = original;
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to save featured category order.",
            );
        } finally {
            setSavingOrder(false);
        }
    }

    function handleDragStart(
        event: DragEvent<HTMLElement>,
        categoryId: string,
    ) {
        if (isBusy) {
            event.preventDefault();
            return;
        }

        dragStateRef.current = {
            id: categoryId,
            original: [...featuredCategoriesRef.current],
        };
        setDraggingId(categoryId);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", categoryId);
    }

    function handleDragOver(event: DragEvent<HTMLElement>, targetId: string) {
        event.preventDefault();
        const dragState = dragStateRef.current;
        if (!dragState || dragState.id === targetId) return;

        const current = featuredCategoriesRef.current;
        const fromIndex = current.findIndex(
            (category) => category.id === dragState.id,
        );
        const toIndex = current.findIndex(
            (category) => category.id === targetId,
        );
        if (fromIndex < 0 || toIndex < 0) return;

        const reordered = reorderCategories(current, fromIndex, toIndex);
        featuredCategoriesRef.current = reordered;
        setFeaturedCategories(reordered);
    }

    function handleDrop(event: DragEvent<HTMLElement>) {
        event.preventDefault();
        const dragState = dragStateRef.current;
        const reordered = featuredCategoriesRef.current;
        dragStateRef.current = null;
        setDraggingId(null);

        if (dragState) {
            void saveOrder(dragState.original, reordered);
        }
    }

    function handleDragEnd() {
        dragStateRef.current = null;
        setDraggingId(null);
    }

    async function moveCategory(categoryId: string, direction: -1 | 1) {
        if (isBusy) return;

        const current = featuredCategoriesRef.current;
        const fromIndex = current.findIndex(
            (category) => category.id === categoryId,
        );
        const toIndex = fromIndex + direction;
        if (fromIndex < 0 || toIndex < 0 || toIndex >= current.length) return;

        await saveOrder(
            current,
            reorderCategories(current, fromIndex, toIndex),
        );
    }

    async function handleAddFeaturedCategories() {
        if (isBusy || selectedCategoryIds.length === 0) return;

        setAdding(true);
        setActionError("");
        try {
            await addFeaturedCategories(selectedCategoryIds);
            setSelectedCategoryIds([]);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to add featured categories.",
            );
        } finally {
            setAdding(false);
        }
    }

    async function handleDeleteFeaturedCategory() {
        if (!categoryToDelete || isBusy) return;

        setDeletingId(categoryToDelete.categoryId!);
        setActionError("");
        try {
            await deleteFeaturedCategory(categoryToDelete.categoryId!);
            setCategoryToDelete(null);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to remove the featured category.",
            );
        } finally {
            setDeletingId(null);
        }
    }

    async function handleRestoreFeaturedCategory(categoryId: string) {
        if (isBusy) return;

        setRestoringId(categoryId);
        setActionError("");
        try {
            await restoreFeaturedCategory(categoryId);
            setRefreshKey((current) => current + 1);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to restore the featured category.",
            );
        } finally {
            setRestoringId(null);
        }
    }

    function toggleCategory(categoryId: string) {
        setSelectedCategoryIds((selected) =>
            selected.includes(categoryId)
                ? selected.filter((id) => id !== categoryId)
                : [...selected, categoryId],
        );
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Featured Categories
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Choose categories to feature in your store and drag them to
                    set their display order.
                </p>
            </div>

            {loadError && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 p-4 text-sm text-red-700"
                >
                    <AlertCircle className="size-5 shrink-0" />
                    <span className="flex-1">{loadError}</span>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRefreshKey((current) => current + 1)}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {actionError && (
                <p
                    role="alert"
                    className="flex items-center gap-2 text-sm text-red-600"
                >
                    <AlertCircle className="size-4 shrink-0" />
                    {actionError}
                </p>
            )}

            <section className="space-y-4 rounded-lg border bg-card p-4 md:p-6">
                <div>
                    <h2 className="font-semibold">Add categories</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Select one or more active categories to feature.
                    </p>
                </div>

                <div className="relative max-w-md">
                    <Search
                        aria-hidden="true"
                        className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                        value={categorySearch}
                        onChange={(event) =>
                            setCategorySearch(event.target.value)
                        }
                        placeholder="Search categories"
                        aria-label="Search categories"
                        className="pl-9"
                        disabled={loading || isBusy}
                    />
                </div>

                {loading ? (
                    <div
                        role="status"
                        className="flex items-center gap-2 py-4 text-sm text-muted-foreground"
                    >
                        <LoaderCircle className="size-4 animate-spin" />
                        Loading categories…
                    </div>
                ) : availableCategories.length === 0 ? (
                    <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        {categoryOptions.length === 0
                            ? "No categories are available."
                            : "All matching categories are already featured or deleted."}
                    </p>
                ) : (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {availableCategories.map((category) => (
                            <label
                                key={category.id}
                                className="flex min-w-0 cursor-pointer items-center gap-3 rounded-md border p-3 text-sm transition-colors hover:bg-muted/40"
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedCategoryIds.includes(
                                        category.id,
                                    )}
                                    disabled={isBusy}
                                    onChange={() => toggleCategory(category.id)}
                                    className="size-4 shrink-0 accent-primary"
                                />
                                <span
                                    className="truncate"
                                    style={{
                                        paddingLeft: `${category.depth * 12}px`,
                                    }}
                                >
                                    {category.name}
                                </span>
                            </label>
                        ))}
                    </div>
                )}

                <Button
                    type="button"
                    onClick={() => void handleAddFeaturedCategories()}
                    disabled={
                        loading || isBusy || selectedCategoryIds.length === 0
                    }
                >
                    {adding ? (
                        <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                        <Plus className="size-4" />
                    )}
                    {adding ? "Adding…" : "Add selected"}
                </Button>
            </section>

            <section className="space-y-4">
                <div>
                    <h2 className="font-semibold">Featured categories</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Drag categories into the order you want. The first
                        category is shown first.
                    </p>
                </div>

                {loading ? (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-lg border p-8 text-sm text-muted-foreground"
                    >
                        <LoaderCircle className="size-4 animate-spin" />
                        Loading featured categories…
                    </div>
                ) : featuredCategories.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-10 text-center">
                        <ImageIcon
                            aria-hidden="true"
                            className="mx-auto size-9 text-muted-foreground/60"
                        />
                        <p className="mt-3 font-medium">
                            No featured categories
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Select categories above to add them to your store.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {featuredCategories.map((category, index) => (
                            <article
                                key={category.id}
                                draggable={!isBusy}
                                onDragStart={(event) =>
                                    handleDragStart(event, category.id)
                                }
                                onDragOver={(event) =>
                                    handleDragOver(event, category.id)
                                }
                                onDrop={handleDrop}
                                onDragEnd={handleDragEnd}
                                className={`overflow-hidden rounded-lg border bg-card transition-opacity ${
                                    draggingId === category.id
                                        ? "opacity-50"
                                        : ""
                                }`}
                            >
                                <div className="relative aspect-[4/3] bg-muted">
                                    {category.imageUrl ? (
                                        <Image
                                            src={category.imageUrl}
                                            alt={category.name}
                                            fill
                                            unoptimized
                                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center">
                                            <ImageIcon
                                                aria-hidden="true"
                                                className="size-10 text-muted-foreground/60"
                                            />
                                        </div>
                                    )}
                                    <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white">
                                        Position {index + 1}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                                    <div className="flex min-w-0 items-center gap-2 text-sm">
                                        <Grip
                                            aria-hidden="true"
                                            className="size-4 shrink-0 text-muted-foreground"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">
                                                {category.name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {category.slug}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon-sm"
                                            disabled={isBusy || index === 0}
                                            onClick={() =>
                                                void moveCategory(
                                                    category.id,
                                                    -1,
                                                )
                                            }
                                            aria-label={`Move ${category.name} up`}
                                            title="Move up"
                                        >
                                            <ArrowUp aria-hidden="true" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon-sm"
                                            disabled={
                                                isBusy ||
                                                index ===
                                                    featuredCategories.length -
                                                        1
                                            }
                                            onClick={() =>
                                                void moveCategory(
                                                    category.id,
                                                    1,
                                                )
                                            }
                                            aria-label={`Move ${category.name} down`}
                                            title="Move down"
                                        >
                                            <ArrowDown aria-hidden="true" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon-sm"
                                            disabled={isBusy}
                                            onClick={() =>
                                                setCategoryToDelete(category)
                                            }
                                            aria-label={`Remove ${category.name} from featured`}
                                            title="Remove from featured"
                                        >
                                            <Trash2 aria-hidden="true" />
                                        </Button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {savingOrder && (
                <p
                    role="status"
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                    <LoaderCircle className="size-4 animate-spin" />
                    Saving featured category order…
                </p>
            )}

            <section className="space-y-4">
                <div>
                    <h2 className="font-semibold">
                        Deleted featured categories
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Restore a previously removed featured category.
                    </p>
                </div>

                {loading ? (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-lg border p-6 text-sm text-muted-foreground"
                    >
                        <LoaderCircle className="size-4 animate-spin" />
                        Loading deleted featured categories…
                    </div>
                ) : deletedFeaturedCategories.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                        No deleted featured categories to restore.
                    </p>
                ) : (
                    <div className="divide-y rounded-lg border bg-card">
                        {deletedFeaturedCategories.map((category) => (
                            <div
                                key={category.id}
                                className="flex flex-wrap items-center justify-between gap-3 p-4"
                            >
                                <div>
                                    <p className="font-medium">
                                        {category.name}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {category.slug}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isBusy}
                                    onClick={() =>
                                        void handleRestoreFeaturedCategory(
                                            category.categoryId!,
                                        )
                                    }
                                >
                                    {restoringId === category.id ? (
                                        <LoaderCircle className="size-4 animate-spin" />
                                    ) : (
                                        <RotateCcw className="size-4" />
                                    )}
                                    {restoringId === category.id
                                        ? "Restoring…"
                                        : "Restore"}
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <Dialog
                open={categoryToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && deletingId === null) {
                        setCategoryToDelete(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Remove featured category?</DialogTitle>
                        <DialogDescription>
                            {categoryToDelete
                                ? `${categoryToDelete.name} will be removed from featured categories. You can restore it later.`
                                : "This featured category will be removed."}
                        </DialogDescription>
                    </DialogHeader>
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
                            type="button"
                            variant="destructive"
                            disabled={deletingId !== null}
                            onClick={() => void handleDeleteFeaturedCategory()}
                        >
                            {deletingId ? (
                                <LoaderCircle className="size-4 animate-spin" />
                            ) : (
                                <Trash2 className="size-4" />
                            )}
                            {deletingId ? "Removing…" : "Remove"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
