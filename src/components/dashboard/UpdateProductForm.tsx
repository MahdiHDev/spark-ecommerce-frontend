"use client";

import {
    getBrands,
    type Brand,
} from "@/app/(dashboard)/dashboard/brands/_actions";
import {
    getCategories,
    type CategoryListItem,
} from "@/app/(dashboard)/dashboard/categories/_actions";
import {
    updateProduct,
    type ProductDetails,
} from "@/app/(dashboard)/dashboard/products/_actions";
import { Button } from "@/components/ui/button";
import { shouldShowOptionImages } from "@/lib/product-option-utils";
import { updateProductSchema } from "@/zod/product.validation";
import {
    AlertCircle,
    ArrowLeft,
    LoaderCircle,
    Plus,
    RotateCcw,
    Trash2,
    X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useEffect,
    useRef,
    useState,
    useTransition,
    type ChangeEvent,
    type FormEvent,
} from "react";

const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024 - 20 * 1024;
const INPUT_CLASS_NAME =
    "h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

type UpdateOptionValueDraft = {
    key: string;
    id?: string;
    value: string;
};

type UpdateOptionDraft = {
    key: string;
    id?: string;
    name: string;
    values: UpdateOptionValueDraft[];
};

type UpdateVariantDraft = {
    id: string;
    sku: string;
    price: string;
    compareAtPrice: string;
    stockQuantity: string;
    position: number;
    attributes: Record<string, string>;
};

type ExistingImageDraft = ProductDetails["images"][number] & {
    isDeleted: boolean;
};

type ImagePreview = {
    file: File;
    url: string;
};

type FieldErrors = Record<string, string>;

function flattenCategoryOptions(
    categories: CategoryListItem[],
    depth = 0,
): { id: string; label: string }[] {
    return categories.flatMap((category) => [
        { id: category.id, label: `${"— ".repeat(depth)}${category.name}` },
        ...(category.children?.length
            ? flattenCategoryOptions(category.children, depth + 1)
            : []),
    ]);
}

function getFieldError(errors: FieldErrors, path: string): string | undefined {
    return (
        errors[path] ??
        Object.entries(errors).find(([key]) =>
            key.startsWith(`${path}.`),
        )?.[1]
    );
}

function FieldError({
    id,
    message,
}: {
    id: string;
    message?: string;
}) {
    if (!message) return null;

    return (
        <p id={id} role="alert" className="text-xs text-red-600">
            {message}
        </p>
    );
}

function getInitialOptions(product: ProductDetails): UpdateOptionDraft[] {
    return product.productOptions.map((option) => ({
        key: `option-${option.id}`,
        id: option.id,
        name: option.name,
        values: option.values.map((value) => ({
            key: `value-${value.id}`,
            id: value.id,
            value: value.value,
        })),
    }));
}

function getInitialVariants(product: ProductDetails): UpdateVariantDraft[] {
    return product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        price: String(variant.price),
        compareAtPrice:
            variant.compareAtPrice == null
                ? ""
                : String(variant.compareAtPrice),
        stockQuantity: String(variant.stockQuantity),
        position: variant.position,
        attributes: variant.attributes ?? {},
    }));
}

function getSelectedImageBytes(form: HTMLFormElement): number {
    let totalBytes = 0;
    for (const [fieldName, entry] of new FormData(form).entries()) {
        if (
            (fieldName === "productImages" ||
                fieldName.startsWith("optionImages:")) &&
            typeof entry !== "string"
        ) {
            totalBytes += entry.size;
        }
    }
    return totalBytes;
}

export function UpdateProductForm({
    product,
}: {
    product: ProductDetails;
}) {
    const router = useRouter();
    const [name, setName] = useState(product.name);
    const [slug, setSlug] = useState(product.slug);
    const [description, setDescription] = useState(product.description ?? "");
    const [categoryId, setCategoryId] = useState(product.categoryId);
    const [brandId, setBrandId] = useState(product.brandId ?? "");
    const [status, setStatus] = useState(product.status);
    const [categories, setCategories] = useState<CategoryListItem[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [options, setOptions] = useState(() => getInitialOptions(product));
    const [variants, setVariants] = useState(() =>
        getInitialVariants(product),
    );
    const [existingImages, setExistingImages] = useState<ExistingImageDraft[]>(
        () =>
            product.images.map((image) => ({
                ...image,
                isDeleted: false,
            })),
    );
    const optionValueNames = new Map(
        product.productOptions.flatMap((option) =>
            option.values.map((value) => [value.id, value.value] as const),
        ),
    );
    const [productImagePreviews, setProductImagePreviews] = useState<
        ImagePreview[]
    >([]);
    const [optionImagePreviews, setOptionImagePreviews] = useState<
        Record<string, ImagePreview>
    >({});
    const [referenceError, setReferenceError] = useState("");
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [loadingReferences, setLoadingReferences] = useState(true);
    const [isPending, startTransition] = useTransition();
    const nextDraftId = useRef(1);
    const productImageInputRef = useRef<HTMLInputElement>(null);
    const optionImageInputRefs = useRef<Map<string, HTMLInputElement>>(
        new Map(),
    );
    const objectUrls = useRef(new Set<string>());

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadReferences() {
            setReferenceError("");
            try {
                const [categoryResponse, brandResponse] = await Promise.all([
                    getCategories(1, 100),
                    getBrands(1, 100),
                ]);
                if (!isCurrentRequest) return;

                setCategories(categoryResponse.categories);
                setBrands(brandResponse.brands);
            } catch (caught) {
                if (!isCurrentRequest) return;
                setReferenceError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load categories and brands.",
                );
            } finally {
                if (isCurrentRequest) setLoadingReferences(false);
            }
        }

        void loadReferences();
        return () => {
            isCurrentRequest = false;
        };
    }, []);

    useEffect(
        () => () => {
            objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
            objectUrls.current.clear();
        },
        [],
    );

    const categoryOptions = flattenCategoryOptions(categories);

    function clearFieldErrors(...paths: string[]) {
        setFieldErrors((current) =>
            Object.fromEntries(
                Object.entries(current).filter(
                    ([key]) =>
                        !paths.some(
                            (path) =>
                                key === path || key.startsWith(`${path}.`),
                        ),
                ),
            ),
        );
        setError("");
    }

    function createPreview(file: File): ImagePreview {
        const url = URL.createObjectURL(file);
        objectUrls.current.add(url);
        return { file, url };
    }

    function revokePreview(url: string) {
        URL.revokeObjectURL(url);
        objectUrls.current.delete(url);
    }

    function removeOptionPreview(previewKey: string) {
        const preview = optionImagePreviews[previewKey];
        if (preview) revokePreview(preview.url);

        const input = optionImageInputRefs.current.get(previewKey);
        if (input) input.value = "";

        setOptionImagePreviews((current) => {
            const next = { ...current };
            delete next[previewKey];
            return next;
        });
    }

    function updateOption(
        optionKey: string,
        update: (option: UpdateOptionDraft) => UpdateOptionDraft,
    ) {
        clearFieldErrors("options");
        setOptions((current) =>
            current.map((option) =>
                option.key === optionKey ? update(option) : option,
            ),
        );
    }

    function removeOptionValue(optionKey: string, value: UpdateOptionValueDraft) {
        removeOptionPreview(`${optionKey}:${value.key}`);
        if (value.id) {
            setExistingImages((current) =>
                current.map((image) =>
                    image.optionValueId === value.id
                        ? { ...image, isDeleted: true }
                        : image,
                ),
            );
        }
        updateOption(optionKey, (option) => ({
            ...option,
            values: option.values.filter((item) => item.key !== value.key),
        }));
    }

    function removeOption(option: UpdateOptionDraft) {
        option.values.forEach((value) => {
            removeOptionPreview(`${option.key}:${value.key}`);
            if (value.id) {
                setExistingImages((current) =>
                    current.map((image) =>
                        image.optionValueId === value.id
                            ? { ...image, isDeleted: true }
                            : image,
                    ),
                );
            }
        });
        clearFieldErrors("options");
        setOptions((current) =>
            current.filter((item) => item.key !== option.key),
        );
    }

    function handleProductImageChange(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        productImagePreviews.forEach((preview) =>
            revokePreview(preview.url),
        );
        const files = Array.from(event.currentTarget.files ?? []);
        if (files.some((file) => !file.type.startsWith("image/"))) {
            event.currentTarget.value = "";
            setProductImagePreviews([]);
            setError("Choose valid image files.");
            return;
        }
        setProductImagePreviews(
            files.map(createPreview),
        );
        setError("");
    }

    function removeProductImage(index: number) {
        const input = productImageInputRef.current;
        if (!input) return;

        const remainingFiles = Array.from(input.files ?? []).filter(
            (_, fileIndex) => fileIndex !== index,
        );
        const dataTransfer = new DataTransfer();
        remainingFiles.forEach((file) => dataTransfer.items.add(file));
        input.files = dataTransfer.files;

        productImagePreviews.forEach((preview) =>
            revokePreview(preview.url),
        );
        setProductImagePreviews(remainingFiles.map(createPreview));
    }

    function handleOptionImageChange(
        event: ChangeEvent<HTMLInputElement>,
        previewKey: string,
    ) {
        const previousPreview = optionImagePreviews[previewKey];
        if (previousPreview) revokePreview(previousPreview.url);

        const file = event.currentTarget.files?.[0];
        if (!file) {
            setOptionImagePreviews((current) => {
                const next = { ...current };
                delete next[previewKey];
                return next;
            });
            return;
        }
        if (!file.type.startsWith("image/")) {
            event.currentTarget.value = "";
            setOptionImagePreviews((current) => {
                const next = { ...current };
                delete next[previewKey];
                return next;
            });
            setError("Choose a valid image file.");
            return;
        }

        setOptionImagePreviews((current) => ({
            ...current,
            [previewKey]: createPreview(file),
        }));
        setError("");
    }

    function toggleExistingImage(imageId: string) {
        setExistingImages((current) =>
            current.map((image) =>
                image.id === imageId
                    ? { ...image, isDeleted: !image.isDeleted }
                    : image,
            ),
        );
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setFieldErrors({});

        if (getSelectedImageBytes(event.currentTarget) > MAX_IMAGE_UPLOAD_BYTES) {
            setError(
                "Combined product and option images must be under 5 MB.",
            );
            return;
        }

        const payload = {
            name,
            slug,
            description: description.trim() || null,
            categoryId,
            brandId: brandId || null,
            status,
            options: options.map((option) => ({
                ...(option.id ? { id: option.id } : {}),
                name: option.name,
                values: option.values.map((value) => ({
                    ...(value.id ? { id: value.id } : {}),
                    value: value.value,
                })),
            })),
            variants: variants.map((variant) => ({
                sku: variant.sku,
                price: Number(variant.price),
                compareAtPrice:
                    variant.compareAtPrice.trim() === ""
                        ? null
                        : Number(variant.compareAtPrice),
                stockQuantity: Number(variant.stockQuantity),
                position: variant.position,
                attributes: variant.attributes,
            })),
            images: existingImages.map((image) => ({
                id: image.id,
                url: image.url,
                urlName: image.name,
                publicId: image.publicId,
                type: image.type,
                position: image.position,
                optionValueId: image.optionValueId,
                groupValue: image.groupValue,
                isDeleted: image.isDeleted,
            })),
        };

        const parsedPayload = updateProductSchema.safeParse(payload);
        if (!parsedPayload.success) {
            setFieldErrors(
                Object.fromEntries(
                    parsedPayload.error.issues.map((issue) => [
                        issue.path.map(String).join("."),
                        issue.message,
                    ]),
                ),
            );
            setError("Please correct the highlighted fields.");
            return;
        }

        const formData = new FormData(event.currentTarget);
        formData.set("data", JSON.stringify(parsedPayload.data));

        startTransition(async () => {
            try {
                await updateProduct(product.id, formData);
                router.push(`/dashboard/products/${encodeURIComponent(product.id)}`);
                router.refresh();
            } catch (caught) {
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to update the product.",
                );
            }
        });
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <div>
                <Link
                    href={`/dashboard/products/${encodeURIComponent(product.id)}`}
                    className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to product
                </Link>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Edit product
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Update product details, images, options, and inventory.
                </p>
            </div>

            {referenceError && (
                <p role="alert" className="text-sm text-red-600">
                    {referenceError}
                </p>
            )}

            <form
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
                className="max-w-5xl space-y-6"
            >
                <section className="space-y-5 rounded-lg border bg-card p-5 md:p-6">
                    <h2 className="font-semibold">Product details</h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <label htmlFor="edit-product-name" className="text-sm font-medium">
                                Name
                            </label>
                            <input
                                id="edit-product-name"
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value);
                                    clearFieldErrors("name");
                                }}
                                aria-invalid={Boolean(fieldErrors.name)}
                                required
                                className={INPUT_CLASS_NAME}
                            />
                            <FieldError
                                id="edit-product-name-error"
                                message={fieldErrors.name}
                            />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="edit-product-slug" className="text-sm font-medium">
                                Slug
                            </label>
                            <input
                                id="edit-product-slug"
                                value={slug}
                                onChange={(event) => {
                                    setSlug(event.target.value);
                                    clearFieldErrors("slug");
                                }}
                                aria-invalid={Boolean(fieldErrors.slug)}
                                required
                                className={INPUT_CLASS_NAME}
                            />
                            <FieldError
                                id="edit-product-slug-error"
                                message={fieldErrors.slug}
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="edit-product-description" className="text-sm font-medium">
                            Description
                        </label>
                        <textarea
                            id="edit-product-description"
                            value={description}
                            onChange={(event) => {
                                setDescription(event.target.value);
                                clearFieldErrors("description");
                            }}
                            rows={4}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                            <label htmlFor="edit-product-category" className="text-sm font-medium">
                                Category
                            </label>
                            <select
                                id="edit-product-category"
                                value={categoryId}
                                onChange={(event) => {
                                    setCategoryId(event.target.value);
                                    clearFieldErrors("categoryId");
                                }}
                                disabled={loadingReferences}
                                className={INPUT_CLASS_NAME}
                            >
                                {!categoryOptions.some(
                                    (category) => category.id === categoryId,
                                ) &&
                                    categoryId && (
                                        <option value={categoryId}>
                                            {product.category.name}
                                        </option>
                                    )}
                                {categoryOptions.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.label}
                                    </option>
                                ))}
                            </select>
                            <FieldError
                                id="edit-product-category-error"
                                message={fieldErrors.categoryId}
                            />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="edit-product-brand" className="text-sm font-medium">
                                Brand
                            </label>
                            <select
                                id="edit-product-brand"
                                value={brandId}
                                onChange={(event) => {
                                    setBrandId(event.target.value);
                                    clearFieldErrors("brandId");
                                }}
                                disabled={loadingReferences}
                                className={INPUT_CLASS_NAME}
                            >
                                <option value="">No brand</option>
                                {brandId &&
                                    !brands.some(
                                        (brand) => brand.id === brandId,
                                    ) && (
                                        <option value={brandId}>
                                            {product.brand?.name ??
                                                "Current brand"}
                                        </option>
                                    )}
                                {brands.map((brand) => (
                                    <option key={brand.id} value={brand.id}>
                                        {brand.name}
                                    </option>
                                ))}
                            </select>
                            <FieldError
                                id="edit-product-brand-error"
                                message={fieldErrors.brandId}
                            />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="edit-product-status" className="text-sm font-medium">
                                Status
                            </label>
                            <select
                                id="edit-product-status"
                                value={status}
                                onChange={(event) => {
                                    setStatus(event.target.value);
                                    clearFieldErrors("status");
                                }}
                                className={INPUT_CLASS_NAME}
                            >
                                <option value="DRAFT">Draft</option>
                                <option value="ACTIVE">Active</option>
                                <option value="ARCHIVED">Archived</option>
                            </select>
                            <FieldError
                                id="edit-product-status-error"
                                message={fieldErrors.status}
                            />
                        </div>
                    </div>
                </section>

                <section className="space-y-4 rounded-lg border bg-card p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Product images</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Remove existing images or add new product images.
                        </p>
                    </div>
                    {existingImages.length > 0 && (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {existingImages.map((image) => {
                                const groupLabel =
                                    image.groupValue ??
                                    (image.optionValueId
                                        ? optionValueNames.get(
                                              image.optionValueId,
                                          )
                                        : undefined);

                                return (
                                    <div
                                        key={image.id}
                                        className={`overflow-hidden rounded-md border ${image.isDeleted ? "opacity-50" : ""}`}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element -- Load API-hosted product images directly. */}
                                        <img
                                            src={image.url}
                                            alt={image.name}
                                            width={320}
                                            height={240}
                                            className="aspect-[4/3] w-full object-cover"
                                        />
                                        <div className="flex items-center justify-between gap-2 p-2">
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs">
                                                    {image.name}
                                                </p>
                                                {groupLabel && (
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {product.imageAttribute ??
                                                            "Option"}
                                                        : {groupLabel}
                                                    </p>
                                                )}
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    toggleExistingImage(
                                                        image.id,
                                                    )
                                                }
                                            >
                                                {image.isDeleted ? (
                                                    <RotateCcw aria-hidden="true" />
                                                ) : (
                                                    <Trash2 aria-hidden="true" />
                                                )}
                                                {image.isDeleted
                                                    ? "Restore"
                                                    : "Remove"}
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    <div className="space-y-2">
                        <label htmlFor="edit-product-images" className="text-sm font-medium">
                            Add product images
                        </label>
                        <input
                            ref={productImageInputRef}
                            id="edit-product-images"
                            name="productImages"
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleProductImageChange}
                            className="block w-full cursor-pointer rounded-md border bg-background text-sm file:mr-4 file:h-10 file:border-0 file:border-r file:px-3 file:text-sm file:font-medium"
                        />
                        {productImagePreviews.length > 0 && (
                            <ul className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                                {productImagePreviews.map((preview, index) => (
                                    <li
                                        key={`${preview.file.name}-${preview.file.lastModified}-${index}`}
                                        className="flex min-w-0 items-center gap-3 rounded-md border p-3"
                                    >
                                        <Image
                                            src={preview.url}
                                            alt={`Preview of ${preview.file.name}`}
                                            width={56}
                                            height={56}
                                            unoptimized
                                            className="size-14 shrink-0 rounded-md border object-cover"
                                        />
                                        <span className="min-w-0 flex-1 truncate text-sm">
                                            {preview.file.name}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label={`Remove ${preview.file.name}`}
                                            onClick={() =>
                                                removeProductImage(index)
                                            }
                                        >
                                            <X aria-hidden="true" />
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </section>

                <section className="space-y-5 rounded-lg border bg-card p-5 md:p-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="font-semibold">Options</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Update option names and values. Removing an option value also marks its existing images for deletion.
                            </p>
                            <FieldError
                                id="edit-product-options-error"
                                message={fieldErrors.options}
                            />
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                const key = `new-option-${nextDraftId.current++}`;
                                setOptions((current) => [
                                    ...current,
                                    { key, name: "", values: [] },
                                ]);
                                clearFieldErrors("options");
                            }}
                        >
                            <Plus aria-hidden="true" />
                            Add option
                        </Button>
                    </div>

                    {options.length === 0 ? (
                        <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                            This product has no options.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {options.map((option, optionIndex) => (
                                <div
                                    key={option.key}
                                    className="space-y-4 rounded-lg border p-4"
                                >
                                    <div className="flex items-end gap-3">
                                        <div className="flex-1 space-y-2">
                                            <label
                                                htmlFor={`${option.key}-name`}
                                                className="text-sm font-medium"
                                            >
                                                Option name
                                            </label>
                                            <input
                                                id={`${option.key}-name`}
                                                value={option.name}
                                                onChange={(event) =>
                                                    updateOption(
                                                        option.key,
                                                        (current) => ({
                                                            ...current,
                                                            name: event.target.value,
                                                        }),
                                                    )
                                                }
                                                aria-invalid={Boolean(
                                                    getFieldError(
                                                        fieldErrors,
                                                        `options.${optionIndex}.name`,
                                                    ),
                                                )}
                                                className={INPUT_CLASS_NAME}
                                            />
                                            <FieldError
                                                id={`${option.key}-name-error`}
                                                message={getFieldError(
                                                    fieldErrors,
                                                    `options.${optionIndex}.name`,
                                                )}
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Remove ${option.name || "option"}`}
                                            onClick={() => removeOption(option)}
                                        >
                                            <Trash2 aria-hidden="true" />
                                        </Button>
                                    </div>

                                    <div className="space-y-3">
                                        {option.values.map(
                                            (value, valueIndex) => {
                                                const previewKey = `${option.key}:${value.key}`;
                                                const fieldName = `optionImages:${option.name.trim()}:${value.value.trim()}`;
                                                const preview =
                                                    optionImagePreviews[
                                                        previewKey
                                                    ];

                                                return (
                                                    <div
                                                        key={value.key}
                                                        className="rounded-md border p-3"
                                                    >
                                                        <div className="flex items-end gap-3">
                                                            <div className="flex-1 space-y-2">
                                                                <label
                                                                    htmlFor={`${value.key}-value`}
                                                                    className="text-sm font-medium"
                                                                >
                                                                    Value
                                                                </label>
                                                                <input
                                                                    id={`${value.key}-value`}
                                                                    value={value.value}
                                                                    onChange={(event) =>
                                                                        updateOption(
                                                                            option.key,
                                                                            (current) => ({
                                                                                ...current,
                                                                                values: current.values.map(
                                                                                    (item) =>
                                                                                        item.key ===
                                                                                        value.key
                                                                                            ? {
                                                                                                  ...item,
                                                                                                  value: event.target.value,
                                                                                              }
                                                                                            : item,
                                                                                ),
                                                                            }),
                                                                        )
                                                                    }
                                                                    aria-invalid={Boolean(
                                                                        getFieldError(
                                                                            fieldErrors,
                                                                            `options.${optionIndex}.values.${valueIndex}.value`,
                                                                        ),
                                                                    )}
                                                                    className={INPUT_CLASS_NAME}
                                                                />
                                                                <FieldError
                                                                    id={`${value.key}-error`}
                                                                    message={getFieldError(
                                                                        fieldErrors,
                                                                        `options.${optionIndex}.values.${valueIndex}.value`,
                                                                    )}
                                                                />
                                                            </div>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                aria-label={`Remove option value ${value.value || valueIndex + 1}`}
                                                                onClick={() =>
                                                                    removeOptionValue(
                                                                        option.key,
                                                                        value,
                                                                    )
                                                                }
                                                            >
                                                                <X aria-hidden="true" />
                                                            </Button>
                                                        </div>
                                                        {shouldShowOptionImages(
                                                            option.name,
                                                        ) && (
                                                            <div className="mt-3 space-y-2 border-t pt-3">
                                                                <label
                                                                    htmlFor={`${value.key}-image`}
                                                                    className="text-xs font-medium text-muted-foreground"
                                                                >
                                                                    New image for this value (optional)
                                                                </label>
                                                                <input
                                                                    ref={(input) => {
                                                                        if (input) {
                                                                            optionImageInputRefs.current.set(
                                                                                previewKey,
                                                                                input,
                                                                            );
                                                                        } else {
                                                                            optionImageInputRefs.current.delete(
                                                                                previewKey,
                                                                            );
                                                                        }
                                                                    }}
                                                                    id={`${value.key}-image`}
                                                                    name={fieldName}
                                                                    type="file"
                                                                    accept="image/*"
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        handleOptionImageChange(
                                                                            event,
                                                                            previewKey,
                                                                        )
                                                                    }
                                                                    className="block w-full cursor-pointer rounded-md border bg-background text-xs file:mr-3 file:h-9 file:border-0 file:border-r file:px-2 file:text-xs file:font-medium"
                                                                />
                                                                {preview && (
                                                                    <div className="flex items-center gap-2 rounded-md border p-2">
                                                                        <Image
                                                                            src={preview.url}
                                                                            alt={`Preview of ${preview.file.name}`}
                                                                            width={48}
                                                                            height={48}
                                                                            unoptimized
                                                                            className="size-12 shrink-0 rounded border object-cover"
                                                                        />
                                                                        <span className="min-w-0 flex-1 truncate text-xs">
                                                                            {preview.file.name}
                                                                        </span>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon-sm"
                                                                            aria-label={`Remove ${preview.file.name}`}
                                                                            onClick={() =>
                                                                                removeOptionPreview(
                                                                                    previewKey,
                                                                                )
                                                                            }
                                                                        >
                                                                            <X aria-hidden="true" />
                                                                        </Button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            },
                                        )}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                updateOption(
                                                    option.key,
                                                    (current) => ({
                                                        ...current,
                                                        values: [
                                                            ...current.values,
                                                            {
                                                                key: `new-value-${nextDraftId.current++}`,
                                                                value: "",
                                                            },
                                                        ],
                                                    }),
                                                )
                                            }
                                        >
                                            <Plus aria-hidden="true" />
                                            Add value
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="space-y-4 rounded-lg border bg-card p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Variants</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Update SKU, pricing, and stock. Variants are matched by SKU.
                        </p>
                        <FieldError
                            id="edit-product-variants-error"
                            message={fieldErrors.variants}
                        />
                    </div>
                    {variants.length === 0 ? (
                        <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                            This product has no variant inventory.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {variants.map((variant, index) => (
                                <div
                                    key={variant.id}
                                    className="space-y-4 rounded-lg border p-4"
                                >
                                    <p className="text-xs text-muted-foreground">
                                        Position {variant.position}
                                    </p>
                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                        {(
                                            [
                                                ["sku", "SKU"],
                                                ["price", "Price"],
                                                [
                                                    "compareAtPrice",
                                                    "Compare-at price",
                                                ],
                                                [
                                                    "stockQuantity",
                                                    "Stock quantity",
                                                ],
                                            ] as const
                                        ).map(([field, label]) => {
                                            const fieldPath = `variants.${index}.${field}`;
                                            const fieldError = getFieldError(
                                                fieldErrors,
                                                fieldPath,
                                            );
                                            const isNumberField =
                                                field !== "sku";

                                            return (
                                                <div
                                                    key={field}
                                                    className="space-y-2"
                                                >
                                                    <label
                                                        htmlFor={`${variant.id}-${field}`}
                                                        className="text-sm font-medium"
                                                    >
                                                        {label}
                                                        {field ===
                                                            "compareAtPrice" &&
                                                            " (optional)"}
                                                    </label>
                                                    <input
                                                        id={`${variant.id}-${field}`}
                                                        type={
                                                            isNumberField
                                                                ? "number"
                                                                : "text"
                                                        }
                                                        min={
                                                            field === "price" ||
                                                            field ===
                                                                "compareAtPrice"
                                                                ? "0.01"
                                                                : field ===
                                                                    "stockQuantity"
                                                                  ? "0"
                                                                  : undefined
                                                        }
                                                        step={
                                                            field ===
                                                            "stockQuantity"
                                                                ? "1"
                                                                : isNumberField
                                                                  ? "0.01"
                                                                  : undefined
                                                        }
                                                        value={variant[field]}
                                                        onChange={(event) =>
                                                            setVariants(
                                                                (current) =>
                                                                    current.map(
                                                                        (
                                                                            item,
                                                                            itemIndex,
                                                                        ) =>
                                                                            itemIndex ===
                                                                            index
                                                                                ? {
                                                                                      ...item,
                                                                                      [field]: event.target.value,
                                                                                  }
                                                                                : item,
                                                                    ),
                                                            )
                                                        }
                                                        aria-invalid={Boolean(
                                                            fieldError,
                                                        )}
                                                        className={INPUT_CLASS_NAME}
                                                    />
                                                    <FieldError
                                                        id={`${variant.id}-${field}-error`}
                                                        message={fieldError}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {error && (
                    <p
                        role="alert"
                        className="flex items-center gap-2 text-sm text-red-600"
                    >
                        <AlertCircle aria-hidden="true" className="size-4" />
                        {error}
                    </p>
                )}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Link
                        href={`/dashboard/products/${encodeURIComponent(product.id)}`}
                        className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
                    >
                        Cancel
                    </Link>
                    <Button
                        type="submit"
                        disabled={isPending || loadingReferences}
                    >
                        {isPending ? (
                            <>
                                <LoaderCircle className="size-4 animate-spin" />
                                Saving…
                            </>
                        ) : (
                            "Save changes"
                        )}
                    </Button>
                </div>
            </form>
        </main>
    );
}
