"use client";

import {
    createProduct,
} from "@/app/(dashboard)/dashboard/products/_actions";
import { getBrands } from "@/app/(dashboard)/dashboard/brands/_actions";
import {
    getCategories,
    type CategoryListItem,
} from "@/app/(dashboard)/dashboard/categories/_actions";
import { Button } from "@/components/ui/button";
import type { Brand } from "@/app/(dashboard)/dashboard/brands/_actions";
import {
    AlertCircle,
    ArrowLeft,
    LoaderCircle,
    Plus,
    Trash2,
    X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Toast } from "@base-ui/react/toast";
import {
    useEffect,
    useState,
    type ChangeEvent,
    useTransition,
    type FormEvent,
    useRef,
} from "react";
import { createProductSchema } from "@/zod/product.validation";
import { shouldShowOptionImages } from "@/lib/product-option-utils";

const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024 - 20 * 1024;
const IMAGE_SIZE_TOAST_ID = "product-image-size-limit";
const IMAGE_SIZE_ERROR =
    "Combined product and option images must be under 5 MB. Remove some files or choose smaller images.";
type ProductOptionDraft = {
    id: string;
    name: string;
    valuesText: string;
};

type ProductVariantDraft = {
    sku: string;
    price: string;
    compareAtPrice: string;
    stockQuantity: string;
    position: number;
    attributes: Record<string, string>;
    optionValues: Record<string, string>;
};

type ProductImagePreview = {
    file: File;
    url: string;
};

type ProductFieldErrors = Record<string, string>;

function getFieldError(
    fieldErrors: ProductFieldErrors,
    path: string,
): string | undefined {
    return (
        fieldErrors[path] ??
        Object.entries(fieldErrors).find(([key]) =>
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

function getOptionValues(valuesText: string): string[] {
    return [
        ...new Set(
            valuesText
                .split(",")
                .map((value) => value.trim())
                .filter(Boolean),
        ),
    ];
}

function getVariantKey(optionValues: Record<string, string>): string {
    return JSON.stringify(
        Object.entries(optionValues).sort(([first], [second]) =>
            first.localeCompare(second),
        ),
    );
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

function buildVariantRows(
    options: ProductOptionDraft[],
    current: ProductVariantDraft[],
): ProductVariantDraft[] | null {
    if (
        options.some(
            (option) =>
                !option.name.trim() || getOptionValues(option.valuesText).length === 0,
        )
    ) {
        return null;
    }

    let combinations: Record<string, string>[] = [{}];
    for (const option of options) {
        const values = getOptionValues(option.valuesText);
        combinations = combinations.flatMap((combination) =>
            values.map((value) => ({
                ...combination,
                [option.name.trim()]: value,
            })),
        );
    }

    const currentByKey = new Map(
        current.map((variant) => [
            getVariantKey(variant.optionValues),
            variant,
        ]),
    );

    return combinations.map((optionValues, position) => {
        const existing = currentByKey.get(getVariantKey(optionValues));
        return existing
            ? { ...existing, position, optionValues }
            : {
                  sku: "",
                  price: "",
                  compareAtPrice: "",
                  stockQuantity: "0",
                  position,
                  attributes: {},
                  optionValues,
              };
    });
}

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

export function ProductForm() {
    return (
        <Toast.Provider timeout={6000} limit={1}>
            <ProductFormContent />
        </Toast.Provider>
    );
}

function ProductFormContent() {
    const router = useRouter();
    const toastManager = Toast.useToastManager();
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    const [description, setDescription] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [brandId, setBrandId] = useState("");
    const [status, setStatus] = useState("ACTIVE");
    const [categories, setCategories] = useState<CategoryListItem[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [options, setOptions] = useState<ProductOptionDraft[]>([]);
    const [variants, setVariants] = useState<ProductVariantDraft[]>([
        {
            sku: "",
            price: "",
            compareAtPrice: "",
            stockQuantity: "0",
            position: 0,
            attributes: {},
            optionValues: {},
        },
    ]);
    const [nextOptionId, setNextOptionId] = useState(1);
    const [loadingReferences, setLoadingReferences] = useState(true);
    const [referenceError, setReferenceError] = useState("");
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<ProductFieldErrors>({});
    const [isPending, startTransition] = useTransition();
    const [productImagePreviews, setProductImagePreviews] = useState<
        ProductImagePreview[]
    >([]);
    const [optionImagePreviews, setOptionImagePreviews] = useState<
        Record<string, ProductImagePreview>
    >({});
    const productImageInputRef = useRef<HTMLInputElement>(null);
    const productImageUrls = useRef<string[]>([]);
    const optionImageInputRefs = useRef<Map<string, HTMLInputElement>>(
        new Map(),
    );
    const optionImageUrls = useRef<Record<string, string>>({});

    useEffect(
        () => () => {
            productImageUrls.current.forEach((url) =>
                URL.revokeObjectURL(url),
            );
            Object.values(optionImageUrls.current).forEach((url) =>
                URL.revokeObjectURL(url),
            );
        },
        [],
    );

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadReferences() {
            setLoadingReferences(true);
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

    const categoryOptions = flattenCategoryOptions(categories);

    function clearFieldErrors(...paths: string[]) {
        setFieldErrors((current) =>
            Object.fromEntries(
                Object.entries(current).filter(
                    ([key]) => !paths.includes(key),
                ),
            ),
        );
        setError("");
    }

    function clearFieldErrorPrefixes(...prefixes: string[]) {
        setFieldErrors((current) =>
            Object.fromEntries(
                Object.entries(current).filter(
                    ([key]) =>
                        !prefixes.some(
                            (prefix) =>
                                key === prefix ||
                                key.startsWith(`${prefix}.`),
                        ),
                ),
            ),
        );
        setError("");
    }

    function replaceOptions(nextOptions: ProductOptionDraft[]) {
        clearFieldErrorPrefixes("options", "variants");
        const validImageKeys = new Set(
            nextOptions.flatMap((option) =>
                option.name.trim() && shouldShowOptionImages(option.name)
                    ? getOptionValues(option.valuesText).map(
                          (value) => `${option.id}:${value}`,
                      )
                    : [],
            ),
        );
        for (const [key, url] of Object.entries(optionImageUrls.current)) {
            if (!validImageKeys.has(key)) {
                URL.revokeObjectURL(url);
                delete optionImageUrls.current[key];
            }
        }
        setOptionImagePreviews((current) =>
            Object.fromEntries(
                Object.entries(current).filter(([key]) =>
                    validImageKeys.has(key),
                ),
            ),
        );

        setOptions(nextOptions);
        const nextVariants = buildVariantRows(nextOptions, variants);
        if (nextVariants) setVariants(nextVariants);
    }

    function validateSelectedImages(form: HTMLFormElement): boolean {
        if (getSelectedImageBytes(form) > MAX_IMAGE_UPLOAD_BYTES) {
            toastManager.add({
                id: IMAGE_SIZE_TOAST_ID,
                title: "Image upload is too large",
                description: IMAGE_SIZE_ERROR,
                type: "error",
                priority: "high",
            });
            return false;
        }

        toastManager.close(IMAGE_SIZE_TOAST_ID);
        return true;
    }

    function replaceProductImagePreviews(files: File[]) {
        productImageUrls.current.forEach((url) => URL.revokeObjectURL(url));

        const previews = files.map((file) => ({
            file,
            url: URL.createObjectURL(file),
        }));
        productImageUrls.current = previews.map((preview) => preview.url);
        setProductImagePreviews(previews);
    }

    function handleImageSelectionChange(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        if (event.currentTarget.name === "productImages") {
            replaceProductImagePreviews(
                Array.from(event.currentTarget.files ?? []),
            );
        }

        if (event.currentTarget.form) {
            validateSelectedImages(event.currentTarget.form);
        }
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

        replaceProductImagePreviews(remainingFiles);
        if (input.form) validateSelectedImages(input.form);
    }

    function handleOptionImageSelectionChange(
        event: ChangeEvent<HTMLInputElement>,
        previewKey: string,
    ) {
        const previousUrl = optionImageUrls.current[previewKey];
        if (previousUrl) URL.revokeObjectURL(previousUrl);

        const file = event.currentTarget.files?.[0];
        if (file) {
            const url = URL.createObjectURL(file);
            optionImageUrls.current[previewKey] = url;
            setOptionImagePreviews((current) => ({
                ...current,
                [previewKey]: { file, url },
            }));
        } else {
            delete optionImageUrls.current[previewKey];
            setOptionImagePreviews((current) => {
                const next = { ...current };
                delete next[previewKey];
                return next;
            });
        }

        if (event.currentTarget.form) {
            validateSelectedImages(event.currentTarget.form);
        }
    }

    function removeOptionImage(previewKey: string) {
        const input = optionImageInputRefs.current.get(previewKey);
        if (!input) return;

        input.value = "";
        const url = optionImageUrls.current[previewKey];
        if (url) URL.revokeObjectURL(url);
        delete optionImageUrls.current[previewKey];
        setOptionImagePreviews((current) => {
            const next = { ...current };
            delete next[previewKey];
            return next;
        });

        if (input.form) validateSelectedImages(input.form);
    }

    function updateOption(id: string, updates: Partial<ProductOptionDraft>) {
        replaceOptions(
            options.map((option) =>
                option.id === id ? { ...option, ...updates } : option,
            ),
        );
    }

    function updateVariant(
        index: number,
        updates: Partial<ProductVariantDraft>,
    ) {
        clearFieldErrors(
            "variants",
            ...Object.keys(updates).map(
                (key) => `variants.${index}.${key}`,
            ),
        );
        setVariants((current) =>
            current.map((variant, variantIndex) =>
                variantIndex === index
                    ? { ...variant, ...updates }
                    : variant,
            ),
        );
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setFieldErrors({});

        if (!validateSelectedImages(event.currentTarget)) return;

        const payload = {
            name,
            slug,
            description,
            categoryId,
            brandId: brandId || null,
            status,
            options: options.map((option) => ({
                name: option.name.trim(),
                values: getOptionValues(option.valuesText),
            })),
            variants: variants.map((variant) => ({
                sku: variant.sku.trim(),
                price: Number(variant.price),
                compareAtPrice:
                    variant.compareAtPrice.trim() === ""
                        ? null
                        : Number(variant.compareAtPrice),
                stockQuantity: Number(variant.stockQuantity),
                position: variant.position,
                attributes: variant.attributes,
                optionValues: variant.optionValues,
            })),
        };
        const parsedPayload = createProductSchema.safeParse(payload);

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
                await createProduct(formData);
                router.push("/dashboard/products");
                router.refresh();
            } catch (caught) {
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to create the product.",
                );
            }
        });
    }

    return (
        <main className="flex-1 space-y-6 p-4 md:p-8">
            <Toast.Portal>
                <Toast.Viewport className="fixed bottom-4 right-4 z-[100] w-[min(22rem,calc(100vw-2rem))]">
                    {toastManager.toasts.map((toast) => (
                        <Toast.Root
                            key={toast.id}
                            toast={toast}
                            className="mb-3 rounded-lg border border-red-200 bg-background text-foreground shadow-lg"
                        >
                            <Toast.Content className="flex items-start gap-3 p-4">
                                <div className="min-w-0 flex-1 space-y-1">
                                    <Toast.Title className="text-sm font-semibold text-red-700" />
                                    <Toast.Description className="text-sm text-muted-foreground" />
                                </div>
                                <Toast.Close
                                    aria-label="Dismiss notification"
                                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </Toast.Close>
                            </Toast.Content>
                        </Toast.Root>
                    ))}
                </Toast.Viewport>
            </Toast.Portal>
            <div>
                <Link
                    href="/dashboard/products"
                    className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to products
                </Link>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Create product
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Add product details, option images, and variant inventory.
                </p>
            </div>

            {referenceError && (
                <p
                    role="alert"
                    className="flex items-center gap-2 text-sm text-red-600"
                >
                    <AlertCircle className="size-4" />
                    {referenceError}
                </p>
            )}

            <form
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
                className="max-w-5xl space-y-6"
            >
                <section className="space-y-5 rounded-lg border bg-card p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Product details</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Basic information shown in your catalog.
                        </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <label
                                htmlFor="product-name"
                                className="text-sm font-medium"
                            >
                                Name
                            </label>
                            <input
                                id="product-name"
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value)
                                    clearFieldErrors("name");
                                }}
                                aria-invalid={Boolean(fieldErrors.name)}
                                aria-describedby={
                                    fieldErrors.name
                                        ? "product-name-error"
                                        : undefined
                                }
                                required
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                            <FieldError
                                id="product-name-error"
                                message={fieldErrors.name}
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="product-slug"
                                className="text-sm font-medium"
                            >
                                Slug
                            </label>
                            <input
                                id="product-slug"
                                value={slug}
                                onChange={(event) => {
                                    setSlug(event.target.value)
                                    clearFieldErrors("slug");
                                }}
                                aria-invalid={Boolean(fieldErrors.slug)}
                                aria-describedby={
                                    fieldErrors.slug
                                        ? "product-slug-error"
                                        : undefined
                                }
                                required
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                            <FieldError
                                id="product-slug-error"
                                message={fieldErrors.slug}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="product-description"
                            className="text-sm font-medium"
                        >
                            Description
                        </label>
                        <textarea
                            id="product-description"
                            value={description}
                            onChange={(event) => {
                                setDescription(event.target.value)
                                clearFieldErrors("description");
                            }}
                            aria-invalid={Boolean(fieldErrors.description)}
                            aria-describedby={
                                fieldErrors.description
                                    ? "product-description-error"
                                    : undefined
                            }
                            rows={4}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <FieldError
                            id="product-description-error"
                            message={fieldErrors.description}
                        />
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                            <label
                                htmlFor="product-category"
                                className="text-sm font-medium"
                            >
                                Category
                            </label>
                            <select
                                id="product-category"
                                value={categoryId}
                                onChange={(event) => {
                                    setCategoryId(event.target.value)
                                    clearFieldErrors("categoryId");
                                }}
                                aria-invalid={Boolean(fieldErrors.categoryId)}
                                aria-describedby={
                                    fieldErrors.categoryId
                                        ? "product-category-error"
                                        : undefined
                                }
                                required
                                disabled={loadingReferences}
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                            >
                                <option value="">Select a category</option>
                                {categoryOptions.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.label}
                                    </option>
                                ))}
                            </select>
                            <FieldError
                                id="product-category-error"
                                message={fieldErrors.categoryId}
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="product-brand"
                                className="text-sm font-medium"
                            >
                                Brand
                            </label>
                            <select
                                id="product-brand"
                                value={brandId}
                                onChange={(event) => {
                                    setBrandId(event.target.value)
                                    clearFieldErrors("brandId");
                                }}
                                aria-invalid={Boolean(fieldErrors.brandId)}
                                aria-describedby={
                                    fieldErrors.brandId
                                        ? "product-brand-error"
                                        : undefined
                                }
                                disabled={loadingReferences}
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                            >
                                <option value="">No brand (optional)</option>
                                {brands.map((brand) => (
                                    <option key={brand.id} value={brand.id}>
                                        {brand.name}
                                    </option>
                                ))}
                            </select>
                            <FieldError
                                id="product-brand-error"
                                message={fieldErrors.brandId}
                            />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="product-status"
                                className="text-sm font-medium"
                            >
                                Status
                            </label>
                            <select
                                id="product-status"
                                value={status}
                                onChange={(event) => {
                                    setStatus(event.target.value)
                                    clearFieldErrors("status");
                                }}
                                aria-invalid={Boolean(fieldErrors.status)}
                                aria-describedby={
                                    fieldErrors.status
                                        ? "product-status-error"
                                        : undefined
                                }
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <option value="ACTIVE">Active</option>
                                <option value="DRAFT">Draft</option>
                            </select>
                            <FieldError
                                id="product-status-error"
                                message={fieldErrors.status}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="product-images"
                            className="text-sm font-medium"
                        >
                            Product images
                        </label>
                        <input
                            ref={productImageInputRef}
                            id="product-images"
                            name="productImages"
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImageSelectionChange}
                            className="block w-full cursor-pointer rounded-md border bg-background text-sm file:mr-4 file:h-10 file:border-0 file:border-r file:px-3 file:text-sm file:font-medium"
                        />
                        <p className="text-xs text-muted-foreground">
                            Select one or more images for the product gallery.
                            Combined product and option images must stay under
                            5 MB.
                        </p>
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
                                            width={64}
                                            height={64}
                                            unoptimized
                                            className="size-16 shrink-0 rounded-md border object-cover"
                                        />
                                        <span
                                            className="min-w-0 flex-1 truncate text-sm"
                                            title={preview.file.name}
                                        >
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
                                Add choices such as color and size. Values are
                                comma-separated.
                            </p>
                            <FieldError
                                id="product-options-error"
                                message={fieldErrors.options}
                            />
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                const id = `option-${nextOptionId}`;
                                setNextOptionId((current) => current + 1);
                                replaceOptions([
                                    ...options,
                                    { id, name: "", valuesText: "" },
                                ]);
                            }}
                        >
                            <Plus className="size-4" />
                            Add option
                        </Button>
                    </div>

                    {options.length === 0 ? (
                        <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                            This product will have one variant. Add options to
                            generate combinations.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {options.map((option, index) => {
                                const optionValues = getOptionValues(
                                    option.valuesText,
                                );
                                const optionNameError = getFieldError(
                                    fieldErrors,
                                    `options.${index}.name`,
                                );
                                const optionValuesError = getFieldError(
                                    fieldErrors,
                                    `options.${index}.values`,
                                );

                                return (
                                    <div
                                        key={option.id}
                                        className="space-y-4 rounded-lg border p-4"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="grid flex-1 gap-4 md:grid-cols-2">
                                                <div className="space-y-2">
                                                    <label
                                                        htmlFor={`${option.id}-name`}
                                                        className="text-sm font-medium"
                                                    >
                                                        Option name
                                                    </label>
                                                    <input
                                                        id={`${option.id}-name`}
                                                        value={option.name}
                                                        onChange={(event) =>
                                                            updateOption(
                                                                option.id,
                                                                {
                                                                    name: event
                                                                        .target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                        aria-invalid={Boolean(
                                                            optionNameError,
                                                        )}
                                                        aria-describedby={
                                                            optionNameError
                                                                ? `${option.id}-name-error`
                                                                : undefined
                                                        }
                                                        placeholder="e.g. Color"
                                                        required
                                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                    />
                                                    <FieldError
                                                        id={`${option.id}-name-error`}
                                                        message={
                                                            optionNameError
                                                        }
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label
                                                        htmlFor={`${option.id}-values`}
                                                        className="text-sm font-medium"
                                                    >
                                                        Values
                                                    </label>
                                                    <input
                                                        id={`${option.id}-values`}
                                                        value={
                                                            option.valuesText
                                                        }
                                                        onChange={(event) =>
                                                            updateOption(
                                                                option.id,
                                                                {
                                                                    valuesText:
                                                                        event
                                                                            .target
                                                                            .value,
                                                                },
                                                            )
                                                        }
                                                        aria-invalid={Boolean(
                                                            optionValuesError,
                                                        )}
                                                        aria-describedby={
                                                            optionValuesError
                                                                ? `${option.id}-values-error`
                                                                : undefined
                                                        }
                                                        placeholder="Navy Blue, Olive Green, Maroon"
                                                        required
                                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                    />
                                                    <FieldError
                                                        id={`${option.id}-values-error`}
                                                        message={
                                                            optionValuesError
                                                        }
                                                    />
                                                </div>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                onClick={() =>
                                                    replaceOptions(
                                                        options.filter(
                                                            (item) =>
                                                                item.id !==
                                                                option.id,
                                                        ),
                                                    )
                                                }
                                                aria-label={`Remove option ${index + 1}`}
                                                title="Remove option"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>

                                        {option.name.trim() &&
                                            shouldShowOptionImages(
                                                option.name,
                                            ) &&
                                            optionValues.length > 0 && (
                                                <div className="space-y-3 border-t pt-4">
                                                    <p className="text-sm font-medium">
                                                        Option images{" "}
                                                        <span className="font-normal text-muted-foreground">
                                                            (optional)
                                                        </span>
                                                    </p>
                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        {optionValues.map(
                                                            (
                                                                value,
                                                                valueIndex,
                                                            ) => {
                                                                const inputId = `${option.id}-image-${valueIndex}`;
                                                                const previewKey = `${option.id}:${value}`;
                                                                const fieldName = `optionImages:${option.name.trim()}:${value}`;
                                                                const preview = optionImagePreviews[previewKey];

                                                                return (
                                                                    <div
                                                                        key={`${option.id}-${value}`}
                                                                        className="space-y-2"
                                                                    >
                                                                        <label
                                                                            htmlFor={
                                                                                inputId
                                                                            }
                                                                            className="text-xs font-medium text-muted-foreground"
                                                                        >
                                                                            {
                                                                                value
                                                                            }
                                                                        </label>
                                                                        <input
                                                                            ref={(input) => {
                                                                                if (input) {
                                                                                    optionImageInputRefs.current.set(previewKey, input);
                                                                                } else {
                                                                                    optionImageInputRefs.current.delete(previewKey);
                                                                                }
                                                                            }}
                                                                            id={
                                                                                inputId
                                                                            }
                                                                            name={
                                                                                fieldName
                                                                            }
                                                                            type="file"
                                                                            accept="image/*"
                                                                            onChange={
                                                                                (event) =>
                                                                                    handleOptionImageSelectionChange(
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
                                                                                <span
                                                                                    className="min-w-0 flex-1 truncate text-xs"
                                                                                    title={preview.file.name}
                                                                                >
                                                                                    {preview.file.name}
                                                                                </span>
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="ghost"
                                                                                    size="icon-sm"
                                                                                    aria-label={`Remove ${preview.file.name}`}
                                                                                    onClick={() =>
                                                                                        removeOptionImage(
                                                                                            previewKey,
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    <X aria-hidden="true" />
                                                                                </Button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className="space-y-5 rounded-lg border bg-card p-5 md:p-6">
                    <div>
                        <h2 className="font-semibold">Variants</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Each option combination creates a variant. Add a
                            unique SKU, pricing, and stock quantity.
                        </p>
                        <FieldError
                            id="product-variants-error"
                            message={fieldErrors.variants}
                        />
                    </div>

                    {variants.length === 0 ? (
                        <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                            Complete each option name and value list to generate
                            variants.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {variants.map((variant, index) => {
                                const variantPath = `variants.${index}`;
                                const optionValuesError = getFieldError(
                                    fieldErrors,
                                    `${variantPath}.optionValues`,
                                );
                                const skuError = getFieldError(
                                    fieldErrors,
                                    `${variantPath}.sku`,
                                );
                                const priceError = getFieldError(
                                    fieldErrors,
                                    `${variantPath}.price`,
                                );
                                const compareAtPriceError = getFieldError(
                                    fieldErrors,
                                    `${variantPath}.compareAtPrice`,
                                );
                                const stockQuantityError = getFieldError(
                                    fieldErrors,
                                    `${variantPath}.stockQuantity`,
                                );

                                return (
                                    <div
                                        key={`${index}-${getVariantKey(variant.optionValues)}`}
                                        className="space-y-4 rounded-lg border p-4"
                                    >
                                    <div className="flex flex-wrap gap-2">
                                        {Object.keys(variant.optionValues)
                                            .length > 0 ? (
                                            Object.entries(
                                                variant.optionValues,
                                            ).map(([optionName, value]) => (
                                                <span
                                                    key={optionName}
                                                    className="rounded-full bg-muted px-3 py-1 text-xs"
                                                >
                                                    {optionName}: {value}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-sm font-medium">
                                                Single variant
                                            </span>
                                        )}
                                        <span className="ml-auto text-xs text-muted-foreground">
                                            Position {variant.position}
                                        </span>
                                    </div>
                                    <FieldError
                                        id={`variant-${index}-options-error`}
                                        message={optionValuesError}
                                    />

                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`variant-${index}-sku`}
                                                className="text-sm font-medium"
                                            >
                                                SKU
                                            </label>
                                            <input
                                                id={`variant-${index}-sku`}
                                                value={variant.sku}
                                                onChange={(event) =>
                                                    updateVariant(index, {
                                                        sku: event.target.value,
                                                    })
                                                }
                                                aria-invalid={Boolean(skuError)}
                                                aria-describedby={
                                                    skuError
                                                        ? `variant-${index}-sku-error`
                                                        : undefined
                                                }
                                                required
                                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            />
                                            <FieldError
                                                id={`variant-${index}-sku-error`}
                                                message={skuError}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`variant-${index}-price`}
                                                className="text-sm font-medium"
                                            >
                                                Price
                                            </label>
                                            <input
                                                id={`variant-${index}-price`}
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={variant.price}
                                                onChange={(event) =>
                                                    updateVariant(index, {
                                                        price: event.target.value,
                                                    })
                                                }
                                                aria-invalid={Boolean(
                                                    priceError,
                                                )}
                                                aria-describedby={
                                                    priceError
                                                        ? `variant-${index}-price-error`
                                                        : undefined
                                                }
                                                required
                                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            />
                                            <FieldError
                                                id={`variant-${index}-price-error`}
                                                message={priceError}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`variant-${index}-compare`}
                                                className="text-sm font-medium"
                                            >
                                                Compare-at price (optional)
                                            </label>
                                            <input
                                                id={`variant-${index}-compare`}
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={variant.compareAtPrice}
                                                onChange={(event) =>
                                                    updateVariant(index, {
                                                        compareAtPrice:
                                                            event.target.value,
                                                    })
                                                }
                                                aria-invalid={Boolean(
                                                    compareAtPriceError,
                                                )}
                                                aria-describedby={
                                                    compareAtPriceError
                                                        ? `variant-${index}-compare-error`
                                                        : undefined
                                                }
                                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            />
                                            <FieldError
                                                id={`variant-${index}-compare-error`}
                                                message={compareAtPriceError}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`variant-${index}-stock`}
                                                className="text-sm font-medium"
                                            >
                                                Stock quantity
                                            </label>
                                            <input
                                                id={`variant-${index}-stock`}
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={variant.stockQuantity}
                                                onChange={(event) =>
                                                    updateVariant(index, {
                                                        stockQuantity:
                                                            event.target.value,
                                                    })
                                                }
                                                aria-invalid={Boolean(
                                                    stockQuantityError,
                                                )}
                                                aria-describedby={
                                                    stockQuantityError
                                                        ? `variant-${index}-stock-error`
                                                        : undefined
                                                }
                                                required
                                                className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            />
                                            <FieldError
                                                id={`variant-${index}-stock-error`}
                                                message={stockQuantityError}
                                            />
                                        </div>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {error && (
                    <p role="alert" className="flex items-center gap-2 text-sm text-red-600">
                        <AlertCircle className="size-4" />
                        {error}
                    </p>
                )}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Link
                        href="/dashboard/products"
                        className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
                    >
                        Cancel
                    </Link>
                    <Button type="submit" disabled={isPending || loadingReferences}>
                        {isPending ? (
                            <>
                                <LoaderCircle className="size-4 animate-spin" />
                                Creating…
                            </>
                        ) : (
                            "Create product"
                        )}
                    </Button>
                </div>
            </form>
        </main>
    );
}
