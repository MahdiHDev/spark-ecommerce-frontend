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
    ImageIcon,
    LoaderCircle,
    Trash2,
    Upload,
} from "lucide-react";
import Image from "next/image";
import { type DragEvent, useEffect, useRef, useState } from "react";
import {
    deleteBannerImage,
    getBannerImages,
    updateBannerPositions,
    uploadBannerImages,
    type BannerImage,
} from "./_actions";

function reorderBanners(
    banners: BannerImage[],
    fromIndex: number,
    toIndex: number,
): BannerImage[] {
    const reordered = [...banners];
    const [movedBanner] = reordered.splice(fromIndex, 1);
    if (!movedBanner) return banners;

    reordered.splice(toIndex, 0, movedBanner);
    return reordered.map((banner, position) => ({ ...banner, position }));
}

function hasSameOrder(first: BannerImage[], second: BannerImage[]): boolean {
    return (
        first.length === second.length &&
        first.every((banner, index) => banner.id === second[index]?.id)
    );
}

export default function BannersPage() {
    const [banners, setBanners] = useState<BannerImage[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [actionError, setActionError] = useState("");
    const [selectedFiles, setSelectedFiles] = useState<
        { file: File; preview: string }[]
    >([]);
    const [uploading, setUploading] = useState(false);
    const [savingOrder, setSavingOrder] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [bannerToDelete, setBannerToDelete] = useState<BannerImage | null>(
        null,
    );
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const bannerListRef = useRef(banners);
    const dragStateRef = useRef<{
        id: string;
        original: BannerImage[];
    } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const previewUrlsRef = useRef<string[]>([]);
    const isBusy = uploading || savingOrder || deletingId !== null;

    useEffect(() => {
        bannerListRef.current = banners;
    }, [banners]);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadBanners() {
            setLoading(true);
            setLoadError("");

            try {
                const result = await getBannerImages();
                if (isCurrentRequest) {
                    setBanners(result);
                }
            } catch (caught) {
                if (isCurrentRequest) {
                    setLoadError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load banner images.",
                    );
                }
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadBanners();
        return () => {
            isCurrentRequest = false;
        };
    }, []);

    useEffect(
        () => () => {
            previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        },
        [],
    );

    function replaceSelectedFiles(files: File[]) {
        previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        const filesWithPreviews = files.map((file) => ({
            file,
            preview: URL.createObjectURL(file),
        }));
        previewUrlsRef.current = filesWithPreviews.map(
            ({ preview }) => preview,
        );
        setSelectedFiles(filesWithPreviews);
    }

    async function saveOrder(
        original: BannerImage[],
        reordered: BannerImage[],
    ) {
        if (isBusy || hasSameOrder(original, reordered)) return;

        const positions = original.map((banner) =>
            reordered.findIndex((item) => item.id === banner.id),
        );
        if (positions.some((position) => position < 0)) {
            setActionError("Unable to save the banner order. Refresh and try again.");
            setBanners(original);
            return;
        }

        setBanners(reordered);
        bannerListRef.current = reordered;
        setActionError("");
        setSavingOrder(true);

        try {
            await updateBannerPositions(positions);
        } catch (caught) {
            setBanners(original);
            bannerListRef.current = original;
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to save the banner order.",
            );
        } finally {
            setSavingOrder(false);
        }
    }

    function handleDragStart(event: DragEvent<HTMLElement>, bannerId: string) {
        if (isBusy) {
            event.preventDefault();
            return;
        }

        dragStateRef.current = {
            id: bannerId,
            original: [...bannerListRef.current],
        };
        setDraggingId(bannerId);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", bannerId);
    }

    function handleDragOver(event: DragEvent<HTMLElement>, targetId: string) {
        event.preventDefault();
        const dragState = dragStateRef.current;
        if (!dragState || dragState.id === targetId) return;

        const current = bannerListRef.current;
        const fromIndex = current.findIndex(
            (banner) => banner.id === dragState.id,
        );
        const toIndex = current.findIndex(
            (banner) => banner.id === targetId,
        );
        if (fromIndex < 0 || toIndex < 0) return;

        const reordered = reorderBanners(current, fromIndex, toIndex);
        bannerListRef.current = reordered;
        setBanners(reordered);
    }

    function handleDrop(event: DragEvent<HTMLElement>) {
        event.preventDefault();
        const dragState = dragStateRef.current;
        const reordered = bannerListRef.current;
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

    async function moveBanner(bannerId: string, direction: -1 | 1) {
        if (isBusy) return;

        const current = bannerListRef.current;
        const fromIndex = current.findIndex(
            (banner) => banner.id === bannerId,
        );
        const toIndex = fromIndex + direction;
        if (fromIndex < 0 || toIndex < 0 || toIndex >= current.length) return;

        await saveOrder(current, reorderBanners(current, fromIndex, toIndex));
    }

    async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isBusy || selectedFiles.length === 0) return;

        setUploading(true);
        setActionError("");
        const formData = new FormData();
        selectedFiles.forEach(({ file }) =>
            formData.append("bannerImages", file),
        );

        try {
            const createdBanners = await uploadBannerImages(formData);
            const nextBanners = [...bannerListRef.current, ...createdBanners];
            setBanners(nextBanners);
            bannerListRef.current = nextBanners;
            replaceSelectedFiles([]);
            if (fileInputRef.current) fileInputRef.current.value = "";
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to upload banner images.",
            );
        } finally {
            setUploading(false);
        }
    }

    async function handleDelete() {
        if (!bannerToDelete || isBusy) return;

        const bannerId = bannerToDelete.id;
        setDeletingId(bannerId);
        setActionError("");

        try {
            await deleteBannerImage(bannerId);
            const remainingBanners = bannerListRef.current
                .filter((banner) => banner.id !== bannerId)
                .map((banner, position) => ({ ...banner, position }));
            setBanners(remainingBanners);
            bannerListRef.current = remainingBanners;
            setBannerToDelete(null);
        } catch (caught) {
            setActionError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete the banner image.",
            );
        } finally {
            setDeletingId(null);
        }
    }

    function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.currentTarget.files ?? []);
        setActionError("");

        if (files.some((file) => !file.type.startsWith("image/"))) {
            replaceSelectedFiles([]);
            event.currentTarget.value = "";
            setActionError("Choose image files only.");
            return;
        }

        replaceSelectedFiles(files);
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Banners
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Upload, remove, and arrange the banners shown in your store.
                    </p>
                </div>
            </div>

            <section className="space-y-4 rounded-lg border bg-card p-4 md:p-6">
                <div>
                    <h2 className="font-semibold">Upload banner images</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Select one or more images. Newly uploaded banners are
                        added to the end of the display order.
                    </p>
                </div>
                <form
                    className="flex flex-col gap-3 sm:flex-row sm:items-end"
                    onSubmit={(event) => void handleUpload(event)}
                >
                    <div className="min-w-0 flex-1 space-y-2">
                        <label
                            htmlFor="banner-images"
                            className="text-sm font-medium"
                        >
                            Banner images
                        </label>
                        <Input
                            ref={fileInputRef}
                            id="banner-images"
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={isBusy}
                            onChange={handleFileChange}
                        />
                    </div>
                    <Button
                        type="submit"
                        disabled={isBusy || selectedFiles.length === 0}
                    >
                        {uploading ? (
                            <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                            <Upload className="size-4" />
                        )}
                        {uploading ? "Uploading…" : "Upload banners"}
                    </Button>
                </form>

                {selectedFiles.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {selectedFiles.map(({ file, preview }, index) => (
                            <div
                                key={`${file.name}-${file.lastModified}-${index}`}
                                className="overflow-hidden rounded-md border"
                            >
                                {preview && (
                                    <div className="relative aspect-[16/7] bg-muted">
                                        <Image
                                            src={preview}
                                            alt={`Preview of ${file.name}`}
                                            fill
                                            unoptimized
                                            className="object-cover"
                                        />
                                    </div>
                                )}
                                <p className="truncate px-3 py-2 text-xs text-muted-foreground">
                                    {file.name}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {actionError && (
                <p
                    role="alert"
                    className="flex items-center gap-2 text-sm text-red-600"
                >
                    <AlertCircle className="size-4 shrink-0" />
                    {actionError}
                </p>
            )}

            <section className="space-y-4">
                <div>
                    <h2 className="font-semibold">Current banners</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Drag banners into the order you want. The first banner
                        is shown first.
                    </p>
                </div>

                {loadError ? (
                    <div
                        role="alert"
                        className="flex items-center gap-3 rounded-lg border p-6 text-sm text-red-700"
                    >
                        <AlertCircle className="size-5 shrink-0" />
                        {loadError}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.location.reload()}
                        >
                            Retry
                        </Button>
                    </div>
                ) : loading ? (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-lg border p-8 text-sm text-muted-foreground"
                    >
                        <LoaderCircle className="size-4 animate-spin" />
                        Loading banners…
                    </div>
                ) : banners.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-10 text-center">
                        <ImageIcon
                            aria-hidden="true"
                            className="mx-auto size-9 text-muted-foreground/60"
                        />
                        <p className="mt-3 font-medium">No banners yet</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Upload images to add banners to your store.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {banners.map((banner, index) => (
                            <article
                                key={banner.id}
                                draggable={!isBusy}
                                onDragStart={(event) =>
                                    handleDragStart(event, banner.id)
                                }
                                onDragOver={(event) =>
                                    handleDragOver(event, banner.id)
                                }
                                onDrop={handleDrop}
                                onDragEnd={handleDragEnd}
                                className={`overflow-hidden rounded-lg border bg-card transition-opacity ${
                                    draggingId === banner.id ? "opacity-50" : ""
                                }`}
                            >
                                <div className="relative aspect-[16/7] bg-muted">
                                    <Image
                                        src={banner.url}
                                        alt={`Store banner ${index + 1}`}
                                        fill
                                        unoptimized
                                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                                        className="object-cover"
                                    />
                                    <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white">
                                        Position {index + 1}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 p-3">
                                    <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                                        <Grip
                                            aria-hidden="true"
                                            className="size-4 shrink-0"
                                        />
                                        <span className="truncate">
                                            Drag to reorder
                                        </span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon-sm"
                                            disabled={isBusy || index === 0}
                                            onClick={() =>
                                                void moveBanner(banner.id, -1)
                                            }
                                            aria-label={`Move banner ${index + 1} up`}
                                            title="Move up"
                                        >
                                            <ArrowUp aria-hidden="true" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon-sm"
                                            disabled={
                                                isBusy || index === banners.length - 1
                                            }
                                            onClick={() =>
                                                void moveBanner(banner.id, 1)
                                            }
                                            aria-label={`Move banner ${index + 1} down`}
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
                                                setBannerToDelete(banner)
                                            }
                                            aria-label={`Delete banner ${index + 1}`}
                                            title="Delete banner"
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
                    Saving banner order…
                </p>
            )}

            <Dialog
                open={bannerToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && deletingId === null) setBannerToDelete(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete banner?</DialogTitle>
                        <DialogDescription>
                            This banner will be permanently removed from your
                            store.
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
                            type="button"
                            variant="destructive"
                            disabled={deletingId !== null}
                            onClick={() => void handleDelete()}
                        >
                            {deletingId ? (
                                <LoaderCircle className="size-4 animate-spin" />
                            ) : (
                                <Trash2 className="size-4" />
                            )}
                            {deletingId ? "Deleting…" : "Delete banner"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
