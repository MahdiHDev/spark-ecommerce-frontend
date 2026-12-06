"use client";

import type { ProductDetails } from "@/app/(dashboard)/dashboard/products/_actions";
import { useCart } from "@/components/cart/CartProvider";
import {
    ArrowLeft,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Heart,
    Image as ImageIcon,
    Minus,
    Plus,
    RotateCcw,
    ShieldCheck,
    ShoppingBag,
    Truck,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

const colorClasses: Record<string, string> = {
    black: "bg-black",
    white: "bg-white",
    grey: "bg-gray-400",
    gray: "bg-gray-400",
    red: "bg-red-600",
    blue: "bg-blue-600",
    green: "bg-green-600",
    yellow: "bg-yellow-400",
    navy: "bg-blue-950",
    pink: "bg-pink-400",
    brown: "bg-amber-900",
};

function formatPrice(price: number): string {
    return `৳ ${price.toLocaleString("en-BD")}`;
}

function normalize(value: string): string {
    return value.trim().toLowerCase();
}

function getVariantAttribute(
    variant: ProductDetails["variants"][number],
    name: string,
): string | undefined {
    const attributeName = Object.keys(variant.attributes).find(
        (attribute) => normalize(attribute) === normalize(name),
    );
    return attributeName ? variant.attributes[attributeName] : undefined;
}

function getOptionCombinationIndex(
    options: ProductDetails["productOptions"],
    selectedOptions: Record<string, string>,
): number | undefined {
    let index = 0;

    for (const option of options) {
        if (option.values.length === 0) return undefined;

        const valueIndex = option.values.findIndex(
            (value) =>
                normalize(value.value) ===
                normalize(selectedOptions[option.name] ?? ""),
        );
        if (valueIndex < 0) return undefined;

        index = index * option.values.length + valueIndex;
    }

    return index;
}

export default function ProductDetailsClient({
    product,
}: {
    product: ProductDetails;
}) {
    const [activeImage, setActiveImage] = useState(0);
    const [thumbnailStart, setThumbnailStart] = useState(0);
    const [selectedOptions, setSelectedOptions] = useState<
        Record<string, string>
    >(() =>
        Object.fromEntries(
            product.productOptions.map((option) => [
                option.name,
                option.values[0]?.value ?? "",
            ]),
        ),
    );
    const [quantity, setQuantity] = useState(1);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [cartMessage, setCartMessage] = useState("");
    const {
        addItem,
        isLoading: isCartLoading,
        isMutating,
    } = useCart();

    const sortedImages = useMemo(
        () =>
            [...product.images].sort(
                (first, second) => first.position - second.position,
            ),
        [product.images],
    );
    const orderedVariants = useMemo(
        () =>
            [...product.variants].sort(
                (first, second) => first.position - second.position,
            ),
        [product.variants],
    );
    const optionValueNames = useMemo(
        () =>
            new Map(
                product.productOptions.flatMap((option) =>
                    option.values.map(
                        (value) => [value.id, value.value] as const,
                    ),
                ),
            ),
        [product.productOptions],
    );
    const galleryImages = sortedImages;
    const thumbnailsPerView = 4;
    const maxThumbnailStart = Math.max(
        0,
        galleryImages.length - thumbnailsPerView,
    );
    const currentImageIndex =
        galleryImages.length > 0 ? activeImage % galleryImages.length : 0;

    const hasVariantAttributes = orderedVariants.some(
        (variant) => Object.keys(variant.attributes).length > 0,
    );
    const optionCombinationIndex = getOptionCombinationIndex(
        product.productOptions,
        selectedOptions,
    );
    const totalOptionCombinations = product.productOptions.reduce(
        (total, option) => total * option.values.length,
        1,
    );
    const selectedVariant = hasVariantAttributes
        ? orderedVariants.find((variant) =>
              product.productOptions.every((option) => {
                  const selectedValue = selectedOptions[option.name];
                  const variantValue = getVariantAttribute(
                      variant,
                      option.name,
                  );
                  return (
                      selectedValue &&
                      variantValue &&
                      normalize(selectedValue) === normalize(variantValue)
                  );
              }),
          )
        : product.productOptions.length === 0
          ? orderedVariants[0]
          : optionCombinationIndex === undefined
            ? undefined
            : totalOptionCombinations === orderedVariants.length ||
                optionCombinationIndex === 0
              ? orderedVariants[optionCombinationIndex]
              : undefined;
    const stockQuantity = selectedVariant?.stockQuantity ?? 0;
    const isInStock =
        product.status === "ACTIVE" && stockQuantity > 0 && !!selectedVariant;

    const changeImage = (direction: number) => {
        if (galleryImages.length < 2) return;
        const nextImageIndex =
            (currentImageIndex + direction + galleryImages.length) %
            galleryImages.length;
        setActiveImage(nextImageIndex);
        setThumbnailStart((current) => {
            if (nextImageIndex < current) return nextImageIndex;
            if (nextImageIndex >= current + thumbnailsPerView) {
                return Math.min(
                    nextImageIndex - thumbnailsPerView + 1,
                    maxThumbnailStart,
                );
            }
            return current;
        });
    };

    const showThumbnailWindow = (imageIndex: number) => {
        setThumbnailStart(Math.min(Math.max(0, imageIndex), maxThumbnailStart));
    };

    const updateOption = (optionName: string, value: string) => {
        setSelectedOptions((current) => ({ ...current, [optionName]: value }));
        setQuantity(1);
        if (
            product.imageAttribute &&
            normalize(optionName) === normalize(product.imageAttribute)
        ) {
            const matchingImageIndex = sortedImages.findIndex((image) => {
                const groupValue =
                    image.groupValue ??
                    (image.optionValueId
                        ? optionValueNames.get(image.optionValueId)
                        : undefined);
                return groupValue && normalize(groupValue) === normalize(value);
            });
            if (matchingImageIndex >= 0) {
                setActiveImage(matchingImageIndex);
                showThumbnailWindow(matchingImageIndex);
            }
        }
        setCartMessage("");
    };

    const addToCart = async () => {
        const missingOption = product.productOptions.find(
            (option) => !selectedOptions[option.name],
        );
        if (missingOption) {
            setCartMessage(`Please select ${missingOption.name} first.`);
            return;
        }
        if (!selectedVariant) {
            setCartMessage("This option combination is unavailable.");
            return;
        }
        if (!isInStock) {
            setCartMessage("This product is currently out of stock.");
            return;
        }
        if (quantity > stockQuantity) {
            setCartMessage(`Only ${stockQuantity} item(s) are available.`);
            return;
        }

        try {
            await addItem({
                variantId: selectedVariant.id,
                quantity,
                image: galleryImages[currentImageIndex]?.url ?? null,
                variant: {
                    id: selectedVariant.id,
                    sku: selectedVariant.sku,
                    price: selectedVariant.price,
                    compareAtPrice: selectedVariant.compareAtPrice,
                    stockQuantity: selectedVariant.stockQuantity,
                    product: {
                        id: product.id,
                        name: product.name,
                        slug: product.slug,
                    },
                    options: product.productOptions.flatMap((option) => {
                        const value = selectedOptions[option.name];
                        return value ? [{ name: option.name, value }] : [];
                    }),
                },
            });
            setCartMessage(`${quantity} item(s) added to your cart.`);
        } catch (caught) {
            setCartMessage(
                caught instanceof Error
                    ? caught.message
                    : "Unable to add this item to your cart.",
            );
        }
    };

    return (
        <main className="min-h-screen bg-white text-gray-950">
            <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <Link href="/" className="hover:text-black">
                        Home
                    </Link>
                    <span>/</span>
                    <Link href="/products" className="hover:text-black">
                        Shop
                    </Link>
                    <span>/</span>
                    <span className="text-gray-900">
                        {product.category.name}
                    </span>
                    <span>/</span>
                    <span className="font-medium text-gray-900">
                        {product.name}
                    </span>
                </div>
            </div>

            <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14">
                    <div>
                        <div className="group relative aspect-4/4 overflow-hidden rounded-lg bg-gray-100">
                            {galleryImages.length > 0 ? (
                                <>
                                    {sortedImages.map((image) => {
                                        const isActive =
                                            image.id ===
                                            galleryImages[currentImageIndex].id;

                                        return (
                                            // eslint-disable-next-line @next/next/no-img-element -- Load API-hosted product images directly.
                                            <img
                                                key={image.id}
                                                src={image.url}
                                                alt={
                                                    isActive
                                                        ? `${product.name} - Image ${currentImageIndex + 1}`
                                                        : ""
                                                }
                                                aria-hidden={!isActive}
                                                loading={
                                                    isActive ? "eager" : "lazy"
                                                }
                                                decoding="async"
                                                className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${
                                                    isActive
                                                        ? "opacity-100"
                                                        : "pointer-events-none opacity-0"
                                                }`}
                                            />
                                        );
                                    })}
                                    {galleryImages.length > 1 && (
                                        <>
                                            <button
                                                onClick={() => changeImage(-1)}
                                                aria-label="Previous image"
                                                className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-black shadow-sm transition hover:bg-black hover:text-white"
                                            >
                                                <ChevronLeft size={20} />
                                            </button>
                                            <button
                                                onClick={() => changeImage(1)}
                                                aria-label="Next image"
                                                className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-black shadow-sm transition hover:bg-black hover:text-white"
                                            >
                                                <ChevronRight size={20} />
                                            </button>
                                            <span className="absolute bottom-4 right-4 rounded-full bg-black/75 px-3 py-1.5 text-[11px] text-white">
                                                {currentImageIndex + 1} /{" "}
                                                {galleryImages.length}
                                            </span>
                                        </>
                                    )}
                                </>
                            ) : (
                                <div className="flex size-full items-center justify-center text-gray-300">
                                    <ImageIcon className="size-12" />
                                </div>
                            )}
                        </div>

                        {galleryImages.length > 1 && (
                            <div className="mt-4 flex items-center gap-2">
                                {galleryImages.length > thumbnailsPerView && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setThumbnailStart((current) =>
                                                Math.max(0, current - 1),
                                            )
                                        }
                                        disabled={thumbnailStart === 0}
                                        aria-label="Previous product images"
                                        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-black hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft size={18} />
                                    </button>
                                )}
                                <div className="flex min-w-0 flex-1 gap-3 overflow-hidden">
                                    {galleryImages
                                        .slice(
                                            thumbnailStart,
                                            thumbnailStart + thumbnailsPerView,
                                        )
                                        .map((image, index) => {
                                            const imageIndex =
                                                thumbnailStart + index;

                                            return (
                                                <button
                                                    key={image.id}
                                                    onClick={() =>
                                                        setActiveImage(
                                                            imageIndex,
                                                        )
                                                    }
                                                    aria-label={`View product image ${imageIndex + 1}`}
                                                    aria-pressed={
                                                        currentImageIndex ===
                                                        imageIndex
                                                    }
                                                    className={`relative aspect-square min-w-0 flex-1 overflow-hidden rounded-md bg-gray-100 ${
                                                        currentImageIndex ===
                                                        imageIndex
                                                            ? "border-2 border-black"
                                                            : "border border-gray-200 opacity-70 hover:opacity-100"
                                                    }`}
                                                >
                                                    {/* eslint-disable-next-line @next/next/no-img-element -- Load API-hosted product images directly. */}
                                                    <img
                                                        src={image.url}
                                                        alt={
                                                            image.name ||
                                                            product.name
                                                        }
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="size-full object-cover"
                                                    />
                                                </button>
                                            );
                                        })}
                                </div>
                                {galleryImages.length > thumbnailsPerView && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setThumbnailStart((current) =>
                                                Math.min(
                                                    maxThumbnailStart,
                                                    current + 1,
                                                ),
                                            )
                                        }
                                        disabled={
                                            thumbnailStart >= maxThumbnailStart
                                        }
                                        aria-label="Next product images"
                                        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-black hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronRight size={18} />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                                {product.category.name}
                            </span>
                            <button
                                onClick={() =>
                                    setIsWishlisted((current) => !current)
                                }
                                aria-label={
                                    isWishlisted
                                        ? "Remove from wishlist"
                                        : "Add to wishlist"
                                }
                                aria-pressed={isWishlisted}
                                className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                                    isWishlisted
                                        ? "border-black bg-black text-white"
                                        : "border-gray-200 text-gray-600 hover:border-black hover:text-black"
                                }`}
                            >
                                <Heart
                                    size={19}
                                    fill={
                                        isWishlisted ? "currentColor" : "none"
                                    }
                                />
                            </button>
                        </div>

                        <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                            {product.name}
                        </h1>

                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            {selectedVariant ? (
                                <>
                                    <span className="text-2xl font-bold">
                                        {formatPrice(selectedVariant.price)}
                                    </span>
                                    {selectedVariant.compareAtPrice !== null &&
                                        selectedVariant.compareAtPrice >
                                            selectedVariant.price && (
                                            <>
                                                <span className="text-base text-gray-400 line-through">
                                                    {formatPrice(
                                                        selectedVariant.compareAtPrice,
                                                    )}
                                                </span>
                                                <span className="rounded-sm bg-gray-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-700">
                                                    Save{" "}
                                                    {Math.round(
                                                        ((selectedVariant.compareAtPrice -
                                                            selectedVariant.price) /
                                                            selectedVariant.compareAtPrice) *
                                                            100,
                                                    )}
                                                    %
                                                </span>
                                            </>
                                        )}
                                </>
                            ) : (
                                <span className="text-base text-gray-500">
                                    {product.variants.length > 0
                                        ? "Unavailable combination"
                                        : "Price unavailable"}
                                </span>
                            )}
                            {selectedVariant && (
                                <span
                                    className={`text-xs font-medium ${
                                        isInStock
                                            ? "text-emerald-700"
                                            : "text-red-600"
                                    }`}
                                >
                                    {isInStock
                                        ? `${stockQuantity} in stock`
                                        : "Out of stock"}
                                </span>
                            )}
                        </div>

                        <div className="my-5 md:my-5 border-t border-gray-200" />

                        {product.productOptions.map((option) => {
                            const isColor = normalize(option.name) === "color";
                            const isSize = normalize(option.name) === "size";

                            return (
                                <div
                                    key={option.id}
                                    className={
                                        isSize || isColor ? "mt-5" : "mt-6"
                                    }
                                >
                                    <div className="mb-4 flex items-center justify-between">
                                        <h2 className="text-xs font-bold uppercase tracking-widest">
                                            Select {option.name}
                                        </h2>
                                        <span className="text-xs text-gray-500">
                                            {selectedOptions[option.name] ||
                                                `Choose ${option.name.toLowerCase()}`}
                                        </span>
                                    </div>

                                    {option.values.length > 0 ? (
                                        isColor ? (
                                            <div className="flex flex-wrap items-center gap-3">
                                                {option.values.map((value) => (
                                                    <button
                                                        key={value.id}
                                                        onClick={() =>
                                                            updateOption(
                                                                option.name,
                                                                value.value,
                                                            )
                                                        }
                                                        aria-label={`Select ${value.value}`}
                                                        aria-pressed={
                                                            selectedOptions[
                                                                option.name
                                                            ] === value.value
                                                        }
                                                        title={value.value}
                                                        className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                                                            selectedOptions[
                                                                option.name
                                                            ] === value.value
                                                                ? "border-black ring-2 ring-black ring-offset-2"
                                                                : "border-gray-300"
                                                        }`}
                                                    >
                                                        <span
                                                            className={`h-6 w-6 rounded-full border border-gray-200 ${
                                                                colorClasses[
                                                                    normalize(
                                                                        value.value,
                                                                    )
                                                                ] ??
                                                                "bg-gray-300"
                                                            }`}
                                                        />
                                                    </button>
                                                ))}
                                            </div>
                                        ) : (
                                            <div
                                                className={
                                                    isSize
                                                        ? "grid grid-cols-5 gap-2"
                                                        : "flex flex-wrap gap-2"
                                                }
                                            >
                                                {option.values.map((value) => (
                                                    <button
                                                        key={value.id}
                                                        onClick={() =>
                                                            updateOption(
                                                                option.name,
                                                                value.value,
                                                            )
                                                        }
                                                        aria-pressed={
                                                            selectedOptions[
                                                                option.name
                                                            ] === value.value
                                                        }
                                                        className={`min-h-12 rounded-md border px-4 text-sm font-semibold transition ${
                                                            selectedOptions[
                                                                option.name
                                                            ] === value.value
                                                                ? "border-black bg-black text-white"
                                                                : "border-gray-300 text-gray-700 hover:border-black"
                                                        }`}
                                                    >
                                                        {value.value}
                                                    </button>
                                                ))}
                                            </div>
                                        )
                                    ) : (
                                        <p className="text-sm text-gray-500">
                                            No {option.name.toLowerCase()}{" "}
                                            options available.
                                        </p>
                                    )}
                                </div>
                            );
                        })}

                        <div className="mt-8">
                            <h2 className="mb-4 text-xs font-bold uppercase tracking-widest">
                                Quantity
                            </h2>
                            <div className="flex h-12 w-36 items-center justify-between rounded-md border border-gray-300">
                                <button
                                    onClick={() =>
                                        setQuantity((current) =>
                                            Math.max(1, current - 1),
                                        )
                                    }
                                    aria-label="Decrease quantity"
                                    className="flex h-full w-11 items-center justify-center hover:bg-gray-100"
                                >
                                    <Minus size={15} />
                                </button>
                                <span className="text-sm font-semibold">
                                    {quantity}
                                </span>
                                <button
                                    onClick={() =>
                                        setQuantity((current) =>
                                            Math.min(
                                                Math.max(
                                                    1,
                                                    Math.min(10, stockQuantity),
                                                ),
                                                current + 1,
                                            ),
                                        )
                                    }
                                    aria-label="Increase quantity"
                                    className="flex h-full w-11 items-center justify-center hover:bg-gray-100"
                                >
                                    <Plus size={15} />
                                </button>
                            </div>
                        </div>

                        {cartMessage && (
                            <p
                                className="mt-4 text-sm font-medium text-gray-700"
                                role="status"
                            >
                                {cartMessage}
                            </p>
                        )}

                        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <button
                                onClick={addToCart}
                                disabled={
                                    !isInStock ||
                                    isCartLoading ||
                                    isMutating
                                }
                                className="flex h-14 items-center justify-center gap-3 rounded-md bg-black px-5 text-xs font-bold uppercase tracking-[0.15em] text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
                            >
                                <ShoppingBag size={18} />
                                {isCartLoading
                                    ? "Loading Cart..."
                                    : isMutating
                                      ? "Adding..."
                                      : "Add to Cart"}
                            </button>
                            <button
                                onClick={() =>
                                    setIsWishlisted((current) => !current)
                                }
                                aria-pressed={isWishlisted}
                                className="flex h-14 items-center justify-center gap-3 rounded-md border border-gray-300 px-5 text-xs font-bold uppercase tracking-[0.15em] transition hover:border-black"
                            >
                                <Heart
                                    size={18}
                                    fill={
                                        isWishlisted ? "currentColor" : "none"
                                    }
                                />
                                {isWishlisted ? "Wishlisted" : "Wishlist"}
                            </button>
                        </div>

                        <div className="mt-8 space-y-5 border-t border-gray-200 pt-6">
                            <div className="flex items-center gap-4">
                                <Truck
                                    size={20}
                                    className="shrink-0 text-gray-500"
                                />
                                <div>
                                    <p className="text-sm font-semibold">
                                        Delivery Information
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500">
                                        Available delivery options are shown at
                                        checkout.
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <RotateCcw
                                    size={20}
                                    className="shrink-0 text-gray-500"
                                />
                                <div>
                                    <p className="text-sm font-semibold">
                                        Returns &amp; Exchanges
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500">
                                        Check our return policy before placing
                                        your order.
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <ShieldCheck
                                    size={20}
                                    className="shrink-0 text-gray-500"
                                />
                                <div>
                                    <p className="text-sm font-semibold">
                                        Secure Checkout
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500">
                                        Complete your purchase through our
                                        secure checkout.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 border-t border-gray-200">
                            <details className="group border-b border-gray-200 py-5">
                                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold uppercase tracking-widest">
                                    Product Description
                                    <ChevronDown
                                        size={17}
                                        className="transition group-open:rotate-180"
                                    />
                                </summary>
                                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                                    {product.description?.trim() ||
                                        "No description provided."}
                                </p>
                            </details>
                            <details className="group border-b border-gray-200 py-5">
                                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold uppercase tracking-widest">
                                    Product Details
                                    <ChevronDown
                                        size={17}
                                        className="transition group-open:rotate-180"
                                    />
                                </summary>
                                <dl className="mt-4 space-y-2 text-sm text-gray-600">
                                    <div className="flex gap-2">
                                        <dt className="font-medium">SKU:</dt>
                                        <dd>{selectedVariant?.sku ?? "N/A"}</dd>
                                    </div>
                                    {product.brand && (
                                        <div className="flex gap-2">
                                            <dt className="font-medium">
                                                Brand:
                                            </dt>
                                            <dd>{product.brand.name}</dd>
                                        </div>
                                    )}
                                    <div className="flex gap-2">
                                        <dt className="font-medium">
                                            Category:
                                        </dt>
                                        <dd>{product.category.name}</dd>
                                    </div>
                                </dl>
                            </details>
                        </div>
                    </div>
                </div>
            </section>

            <section className="border-t border-gray-200 px-5 py-10">
                <div className="mx-auto max-w-7xl">
                    <Link
                        href="/products"
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gray-600 transition hover:text-black"
                    >
                        <ArrowLeft size={16} />
                        Continue Shopping
                    </Link>
                </div>
            </section>
        </main>
    );
}
