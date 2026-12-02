"use client";

import {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    type CategoryDetails,
    type CategoryListItem,
} from "@/app/(dashboard)/dashboard/categories/_actions";
import { AlertCircle, ArrowLeft, LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";

type CategoryFormProps = {
    categoryId?: string;
};

function findCategory(
    categories: CategoryListItem[],
    id: string,
): CategoryListItem | undefined {
    for (const category of categories) {
        if (category.id === id) return category;
        const childMatch = category.children
            ? findCategory(category.children, id)
            : undefined;
        if (childMatch) return childMatch;
    }

    return undefined;
}

function getCategoryTreeIds(category: CategoryListItem): Set<string> {
    const ids = new Set([category.id]);

    function addDescendants(current: CategoryListItem) {
        current.children?.forEach((child) => {
            ids.add(child.id);
            addDescendants(child);
        });
    }

    addDescendants(category);
    return ids;
}

function flattenCategories(
    categories: CategoryListItem[],
    depth = 0,
): { id: string; label: string }[] {
    return categories.flatMap((category) => [
        { id: category.id, label: `${"— ".repeat(depth)}${category.name}` },
        ...(category.children?.length
            ? flattenCategories(category.children, depth + 1)
            : []),
    ]);
}

function getImageUrl(category: CategoryDetails): string {
    return category.img?.uri ?? category.imageUrl ?? "";
}

export function CategoryForm({ categoryId }: CategoryFormProps) {
    const router = useRouter();
    const isEditing = Boolean(categoryId);
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [imagePreview, setImagePreview] = useState("");
    const [parentId, setParentId] = useState("");
    const [categories, setCategories] = useState<CategoryListItem[]>([]);
    const [categoryDetails, setCategoryDetails] =
        useState<CategoryDetails | null>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const imageReaderRef = useRef<FileReader | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadFormData() {
            setIsLoading(true);
            setLoadError("");

            try {
                const [categoryResponse, details] = await Promise.all([
                    getCategories(1, 100),
                    categoryId ? getCategoryById(categoryId) : null,
                ]);
                if (!isCurrentRequest) return;

                setCategories(categoryResponse.categories);
                if (details) {
                    setCategoryDetails(details);
                    setName(details.name);
                    setSlug(details.slug);
                    setImageUrl(getImageUrl(details));
                    setParentId(details.parent?.id ?? details.parentId ?? "");
                }
            } catch (caught) {
                if (!isCurrentRequest) return;
                setLoadError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load categories.",
                );
            } finally {
                if (isCurrentRequest) setIsLoading(false);
            }
        }

        void loadFormData();
        return () => {
            isCurrentRequest = false;
        };
    }, [categoryId]);

    useEffect(
        () => () => {
            imageReaderRef.current?.abort();
        },
        [],
    );

    function clearSelectedImage() {
        imageReaderRef.current?.abort();
        imageReaderRef.current = null;
        if (imageInputRef.current) {
            imageInputRef.current.value = "";
        }
        setImagePreview("");
        setError("");
    }

    function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            clearSelectedImage();
            setError("Choose a valid image file.");
            return;
        }

        imageReaderRef.current?.abort();
        const reader = new FileReader();
        imageReaderRef.current = reader;
        reader.onload = () => {
            if (imageReaderRef.current !== reader) return;
            if (typeof reader.result !== "string") {
                setError("Unable to read the selected image.");
                return;
            }

            setImagePreview(reader.result);
            setError("");
        };
        reader.onerror = () => {
            if (imageReaderRef.current !== reader) return;
            setImagePreview("");
            setError("Unable to read the selected image.");
        };
        reader.readAsDataURL(file);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const formData = new FormData(event.currentTarget);
            if (categoryId) {
                await updateCategory(categoryId, formData);
            } else {
                await createCategory(formData);
            }

            router.push("/dashboard/categories");
            router.refresh();
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : `Unable to ${isEditing ? "update" : "create"} the category.`,
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    if (isLoading || loadError) {
        return (
            <main className="flex-1 space-y-4 p-4 md:p-8">
                {isLoading ? (
                    <p className="text-sm text-muted-foreground">
                        Loading category…
                    </p>
                ) : (
                    <>
                        <p
                            role="alert"
                            className="flex items-center gap-2 text-sm text-red-600"
                        >
                            <AlertCircle className="size-4" />
                            {loadError}
                        </p>
                        <Link
                            href="/dashboard/categories"
                            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                        >
                            <ArrowLeft className="size-4" />
                            Back to categories
                        </Link>
                    </>
                )}
            </main>
        );
    }

    const categoryBeingEdited = categoryId
        ? findCategory(categories, categoryId)
        : undefined;
    const excludedParentIds = categoryBeingEdited
        ? getCategoryTreeIds(categoryBeingEdited)
        : new Set<string>();
    const parentOptions = flattenCategories(categories)
        .filter((category) => !excludedParentIds.has(category.id))
        .map((category) => ({ ...category }));

    if (
        categoryDetails?.parent &&
        !parentOptions.some((category) => category.id === categoryDetails.parent?.id)
    ) {
        parentOptions.push({
            id: categoryDetails.parent.id,
            label: categoryDetails.parent.name,
        });
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div>
                <Link
                    href="/dashboard/categories"
                    className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to categories
                </Link>
                <h1 className="text-2xl font-semibold tracking-tight">
                    {isEditing ? "Edit category" : "Create category"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {isEditing
                        ? "Update this category’s details."
                        : "Add a category to organize your products."}
                </p>
            </div>

            <form
                onSubmit={(event) => void handleSubmit(event)}
                className="max-w-2xl space-y-5 rounded-lg border bg-white p-5 md:p-6"
            >
                <div className="space-y-2">
                    <label
                        htmlFor="category-name"
                        className="text-sm font-medium"
                    >
                        Category name
                    </label>
                    <input
                        id="category-name"
                        name="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Shirts"
                        required
                        maxLength={100}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                    />
                </div>

                <div className="space-y-2">
                    <label
                        htmlFor="category-image"
                        className="text-sm font-medium"
                    >
                        Category image{" "}
                        <span className="font-normal text-muted-foreground">
                            (optional)
                        </span>
                    </label>
                    <input
                        id="category-image"
                        name="categoryImg"
                        type="file"
                        accept="image/*"
                        ref={imageInputRef}
                        onChange={handleImageChange}
                        className="block w-full cursor-pointer rounded-md border bg-background text-sm file:mr-4 file:h-10 file:border-0 file:border-r file:px-3 file:text-sm file:font-medium"
                    />
                    <p className="text-xs text-muted-foreground">
                        {isEditing
                            ? "Choose an image only if you want to replace the current one."
                            : "Choose an image to upload with this category."}
                    </p>
                    {(imagePreview || imageUrl) && (
                        <div className="relative mt-3 size-32 overflow-hidden rounded-md border bg-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element -- Load API-hosted images directly. */}
                            <img
                                src={imagePreview || imageUrl}
                                alt="Category image preview"
                                width={128}
                                height={128}
                                className="size-32 object-cover"
                            />
                            {imagePreview && (
                                <button
                                    type="button"
                                    onClick={clearSelectedImage}
                                    aria-label="Clear selected category image"
                                    title="Clear selected image"
                                    className="absolute right-1 top-1 inline-flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    <label
                        htmlFor="category-slug"
                        className="text-sm font-medium"
                    >
                        Category slug
                    </label>
                    <input
                        id="category-slug"
                        name="slug"
                        value={slug}
                        onChange={(event) => setSlug(event.target.value)}
                        placeholder="e.g. shirts"
                        required
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <p className="text-xs text-muted-foreground">
                        Use a URL-friendly value, such as{" "}
                        <code className="rounded bg-muted px-1 py-0.5">
                            check-shirt
                        </code>
                        .
                    </p>
                </div>

                <div className="space-y-2">
                    <label
                        htmlFor="category-parent"
                        className="text-sm font-medium"
                    >
                        Parent category{" "}
                        <span className="font-normal text-muted-foreground">
                            (optional)
                        </span>
                    </label>
                    <select
                        id="category-parent"
                        name="parentId"
                        value={parentId}
                        onChange={(event) => setParentId(event.target.value)}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <option value="">None (top-level category)</option>
                        {parentOptions.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.label}
                            </option>
                        ))}
                    </select>
                </div>

                {error && (
                    <p role="alert" className="text-sm text-red-600">
                        {error}
                    </p>
                )}

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                    <Link
                        href="/dashboard/categories"
                        className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60"
                    >
                        {isSubmitting && (
                            <LoaderCircle className="size-4 animate-spin" />
                        )}
                        {isSubmitting
                            ? isEditing
                                ? "Saving…"
                                : "Creating…"
                            : isEditing
                              ? "Save changes"
                              : "Create category"}
                    </button>
                </div>
            </form>
        </main>
    );
}
