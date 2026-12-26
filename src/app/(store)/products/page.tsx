"use client";

import {
    getCategories,
    type CategoryListItem,
} from "@/app/(dashboard)/dashboard/categories/_actions";
import { getStoreProductBySlug } from "@/app/(store)/products/_actions";
import { useCart } from "@/components/cart/CartProvider";
import { FilterPanel, formatPrice } from "@/components/products/FilterPanel";
import { Skeleton } from "@/components/ui/skeleton";
import { getVariantOptions } from "@/lib/product-option-utils";
import type { PaginationMeta } from "@/types/api.types";
import {
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Image as ImageIcon,
    ShoppingBag,
    SlidersHorizontal,
    X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getStoreProducts, type StoreProduct } from "./_actions";

const PRODUCTS_PER_PAGE = 20;

const initialMeta: PaginationMeta = {
    page: 1,
    limit: PRODUCTS_PER_PAGE,
    total: 0,
    totalPages: 1,
};

type CategoryOption = {
    id: string;
    name: string;
    slug: string;
    depth: number;
};

type SortOption = "name-asc" | "newest" | "price-low" | "price-high";

function isSortOption(value: string): value is SortOption {
    return (
        value === "name-asc" ||
        value === "newest" ||
        value === "price-low" ||
        value === "price-high"
    );
}

function getFiltersFromUrl(searchParams: Pick<URLSearchParams, "get">) {
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const sort = searchParams.get("sort") ?? "";
    const page = Number(searchParams.get("page"));

    return {
        searchTerm: searchParams.get("searchTerm") ?? "",
        category: searchParams.get("category") ?? "",
        minPrice:
            minPrice !== null &&
            minPrice.trim() !== "" &&
            Number.isFinite(Number(minPrice)) &&
            Number(minPrice) >= 0
                ? minPrice
                : "",
        maxPrice:
            maxPrice !== null &&
            maxPrice.trim() !== "" &&
            Number.isFinite(Number(maxPrice)) &&
            Number(maxPrice) >= 0
                ? maxPrice
                : "25000",
        sort: isSortOption(sort) ? sort : "name-asc",
        page: Number.isInteger(page) && page > 0 ? page : 1,
    };
}

function flattenCategories(
    categories: CategoryListItem[],
    depth = 0,
): CategoryOption[] {
    return categories.flatMap((category) => [
        {
            id: category.id,
            name: category.name,
            slug: category.slug,
            depth,
        },
        ...(category.children?.length
            ? flattenCategories(category.children, depth + 1)
            : []),
    ]);
}

function getSortParams(sort: SortOption) {
    switch (sort) {
        case "newest":
            return { sortBy: "createdAt" as const, sortOrder: "desc" as const };
        case "price-low":
            return { sortBy: "price" as const, sortOrder: "asc" as const };
        case "price-high":
            return { sortBy: "price" as const, sortOrder: "desc" as const };
        default:
            return { sortBy: "name" as const, sortOrder: "asc" as const };
    }
}

function formatProductPrice(product: StoreProduct): string {
    return product.minPrice === product.maxPrice
        ? formatPrice(product.minPrice)
        : `${formatPrice(product.minPrice)} - ${formatPrice(product.maxPrice)}`;
}

function getProductDiscount(
    product: StoreProduct,
): { compareAtPrice: number; percentage: number } | null {
    const compareAtPrice = product.compareAtPrice;
    if (
        typeof compareAtPrice !== "number" ||
        !Number.isFinite(compareAtPrice) ||
        compareAtPrice <= product.minPrice
    ) {
        return null;
    }

    return {
        compareAtPrice,
        percentage: Math.round(
            ((compareAtPrice - product.minPrice) / compareAtPrice) * 100,
        ),
    };
}

function getVisiblePages(
    currentPage: number,
    totalPages: number,
): (number | "ellipsis")[] {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    if (currentPage <= 3) {
        return [1, 2, 3, 4, "ellipsis", totalPages];
    }
    if (currentPage >= totalPages - 2) {
        return [
            1,
            "ellipsis",
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages,
        ];
    }
    return [
        1,
        "ellipsis",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "ellipsis",
        totalPages,
    ];
}

export default function ProductsPage() {
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const searchParamsKey = searchParams.toString();
    const filtersFromUrl = getFiltersFromUrl(searchParams);
    const [search, setSearch] = useState(filtersFromUrl.searchTerm);
    const [searchTerm, setSearchTerm] = useState(
        filtersFromUrl.searchTerm.trim(),
    );
    const [categories, setCategories] = useState<CategoryOption[]>([]);
    const [categoriesError, setCategoriesError] = useState("");
    const [selectedCategory, setSelectedCategory] = useState(
        filtersFromUrl.category,
    );
    const [sort, setSort] = useState<SortOption>(filtersFromUrl.sort);
    const [minPrice, setMinPrice] = useState(filtersFromUrl.minPrice);
    const [maxPrice, setMaxPrice] = useState(filtersFromUrl.maxPrice);
    const [page, setPage] = useState(filtersFromUrl.page);
    const [mobileFilters, setMobileFilters] = useState(false);
    const [cartMessage, setCartMessage] = useState("");
    const [addingProductId, setAddingProductId] = useState("");
    const {
        addItem,
        itemCount,
        isLoading: isCartLoading,
        isMutating,
    } = useCart();
    const [products, setProducts] = useState<StoreProduct[]>([]);
    const [meta, setMeta] = useState(initialMeta);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [previousSearchParamsKey, setPreviousSearchParamsKey] =
        useState(searchParamsKey);

    if (searchParamsKey !== previousSearchParamsKey) {
        setPreviousSearchParamsKey(searchParamsKey);
        setSearch(filtersFromUrl.searchTerm);
        setSearchTerm(filtersFromUrl.searchTerm.trim());
        setSelectedCategory(filtersFromUrl.category);
        setSort(filtersFromUrl.sort);
        setMinPrice(filtersFromUrl.minPrice);
        setMaxPrice(filtersFromUrl.maxPrice);
        setPage(filtersFromUrl.page);
    }

    const selectCategory = (category: string) => {
        setSelectedCategory(category);
        setPage(1);
        setMobileFilters(false);
    };

    const clearFilters = () => {
        setSearch("");
        setSelectedCategory("");
        setMinPrice("");
        setMaxPrice("2500");
        setSort("name-asc");
        setPage(1);
    };

    const handleAddToCart = async (product: StoreProduct) => {
        setCartMessage("");
        setAddingProductId(product.id);
        try {
            const details = await getStoreProductBySlug(product.slug);
            const orderedVariants = [...details.variants].sort(
                (first, second) => first.position - second.position,
            );
            const defaultVariant = orderedVariants.find(
                (item) => item.id === product.defaultVariantId,
            );
            const variant =
                (defaultVariant && defaultVariant.stockQuantity > 0
                    ? defaultVariant
                    : undefined) ??
                orderedVariants.find((item) => item.stockQuantity > 0) ??
                defaultVariant ??
                orderedVariants[0];

            if (!variant) {
                throw new Error("This product has no available variant.");
            }
            if (variant.stockQuantity < 1) {
                throw new Error("This product is out of stock.");
            }

            await addItem({
                variantId: variant.id,
                quantity: 1,
                image: product.image ?? details.images[0]?.url ?? null,
                variant: {
                    id: variant.id,
                    sku: variant.sku,
                    price: variant.price,
                    compareAtPrice: variant.compareAtPrice,
                    stockQuantity: variant.stockQuantity,
                    product: {
                        id: details.id,
                        name: details.name,
                        slug: details.slug,
                    },
                    options: getVariantOptions(details, variant),
                },
            });
            setCartMessage(`${product.name} added to your cart.`);
        } catch (caught) {
            setCartMessage(
                caught instanceof Error
                    ? caught.message
                    : "Unable to add this item to your cart.",
            );
        } finally {
            setAddingProductId("");
        }
    };

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setSearchTerm(search.trim());
        }, 300);
        return () => window.clearTimeout(timeout);
    }, [search]);

    useEffect(() => {
        const params = new URLSearchParams(searchParamsKey);
        const filters: [string, string][] = [
            ["searchTerm", searchTerm.trim()],
            ["category", selectedCategory],
            ["minPrice", minPrice.trim()],
            ["maxPrice", maxPrice.trim() === "2500" ? "" : maxPrice.trim()],
            ["sort", sort === "name-asc" ? "" : sort],
            ["page", page > 1 ? String(page) : ""],
        ];

        for (const [key, value] of filters) {
            if (value) {
                params.set(key, value);
            } else {
                params.delete(key);
            }
        }

        const query = params.toString();
        const currentUrl = searchParamsKey
            ? `${pathname}?${searchParamsKey}`
            : pathname;
        const nextUrl = query ? `${pathname}?${query}` : pathname;

        if (nextUrl !== currentUrl) {
            router.replace(nextUrl, { scroll: false });
        }
    }, [
        maxPrice,
        minPrice,
        page,
        pathname,
        router,
        searchParamsKey,
        searchTerm,
        selectedCategory,
        sort,
    ]);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadCategories() {
            setCategoriesError("");
            try {
                const result = await getCategories(1, 100);
                if (isCurrentRequest) {
                    setCategories(flattenCategories(result.categories));
                }
            } catch (caught) {
                if (!isCurrentRequest) return;
                setCategoriesError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load product categories.",
                );
            }
        }

        void loadCategories();
        return () => {
            isCurrentRequest = false;
        };
    }, []);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadProducts() {
            setLoading(true);
            setError("");

            try {
                const result = await getStoreProducts({
                    searchTerm,
                    categorySlug: selectedCategory,
                    minPrice,
                    maxPrice,
                    page,
                    limit: PRODUCTS_PER_PAGE,
                    ...getSortParams(sort),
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
    }, [
        searchTerm,
        selectedCategory,
        minPrice,
        maxPrice,
        page,
        sort,
        refreshKey,
    ]);

    const totalPages = Math.max(1, meta.totalPages);
    const selectedCategoryName =
        categories.find((category) => category.slug === selectedCategory)
            ?.name ?? "All Products";
    const setSearchAndResetPage = (value: string) => {
        setSearch(value);
        setPage(1);
    };
    const setMinPriceAndResetPage = (value: string) => {
        setMinPrice(value);
        setPage(1);
    };
    const setMaxPriceAndResetPage = (value: string) => {
        setMaxPrice(value);
        setPage(1);
    };

    return (
        <main className="min-h-screen bg-white text-gray-950">
            {/* Page heading */}
            <section className="border-b border-gray-200 px-5 py-10 sm:py-14">
                <div className="mx-auto max-w-7xl text-center">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-gray-500">
                        SPARK MENS FASHION
                    </p>

                    <h1 className="text-3xl font-bold uppercase tracking-[0.15em] sm:text-5xl">
                        {selectedCategoryName}
                    </h1>

                    <p className="mt-3 text-sm text-gray-500">
                        Discover your style. Wear your confidence.
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Toolbar */}
                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-semibold">
                            {selectedCategoryName}
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                            Showing {meta.total} products
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileFilters(true)}
                            className="flex h-10 items-center gap-2 rounded-md border border-gray-300 px-3 text-sm font-medium lg:hidden"
                        >
                            <SlidersHorizontal size={16} />
                            Filters
                        </button>

                        <label className="flex h-10 items-center gap-2 rounded-md border border-gray-300 px-3">
                            <span className="hidden text-xs text-gray-500 sm:inline">
                                Sort by
                            </span>
                            <select
                                value={sort}
                                onChange={(e) => {
                                    if (isSortOption(e.target.value)) {
                                        setSort(e.target.value);
                                        setPage(1);
                                    }
                                }}
                                className="max-w-[125px] bg-transparent text-sm outline-none"
                            >
                                <option value="name-asc">Name: A to Z</option>
                                <option value="newest">Newest</option>
                                <option value="price-low">
                                    Price: Low to High
                                </option>
                                <option value="price-high">
                                    Price: High to Low
                                </option>
                            </select>
                        </label>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
                    {/* Desktop sidebar */}
                    <aside className="hidden lg:block">
                        <FilterPanel
                            categories={categories}
                            search={search}
                            setSearch={setSearchAndResetPage}
                            selectedCategory={selectedCategory}
                            selectCategory={selectCategory}
                            minPrice={minPrice}
                            setMinPrice={setMinPriceAndResetPage}
                            maxPrice={maxPrice}
                            setMaxPrice={setMaxPriceAndResetPage}
                            clearFilters={clearFilters}
                        />
                    </aside>

                    {/* Product grid */}
                    <section>
                        {categoriesError && (
                            <p
                                role="alert"
                                className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
                            >
                                Product categories could not be loaded:{" "}
                                {categoriesError}
                            </p>
                        )}
                        {loading ? (
                            <div>
                                <span role="status" className="sr-only">
                                    Loading products
                                </span>
                                <div
                                    aria-hidden="true"
                                    className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:gap-5"
                                >
                                    {Array.from({ length: 6 }, (_, index) => (
                                        <article
                                            key={index}
                                            className="overflow-hidden rounded-lg border border-gray-200 bg-white"
                                        >
                                            <Skeleton className="aspect-[4/5] w-full rounded-none bg-gray-200" />
                                            <div className="space-y-3 p-3 sm:p-4">
                                                <Skeleton className="h-3 w-1/3 bg-gray-200" />
                                                <Skeleton className="h-10 w-full bg-gray-200" />
                                                <Skeleton className="h-5 w-1/2 bg-gray-200" />
                                                <Skeleton className="h-10 w-full bg-gray-200" />
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </div>
                        ) : error ? (
                            <div
                                role="alert"
                                className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800"
                            >
                                <AlertCircle className="mb-3 size-6" />
                                <p>{error}</p>
                                <button
                                    onClick={() =>
                                        setRefreshKey((current) => current + 1)
                                    }
                                    className="mt-4 font-semibold underline underline-offset-4"
                                >
                                    Try again
                                </button>
                            </div>
                        ) : products.length > 0 ? (
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:gap-5">
                                {products.map((product) => {
                                    const discount =
                                        getProductDiscount(product);

                                    return (
                                        <article
                                            key={product.id}
                                            className="group flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition duration-300 hover:border-gray-400 hover:shadow-lg"
                                        >
                                            <Link
                                                href={`/products/${encodeURIComponent(product.slug)}`}
                                                className="relative block aspect-[4/5] overflow-hidden bg-gray-100"
                                            >
                                                {product.image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element -- Product images are hosted by the API.
                                                    <img
                                                        src={product.image}
                                                        alt={product.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="size-full object-cover transition duration-500 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <span className="flex size-full items-center justify-center text-gray-300">
                                                        <ImageIcon className="size-10" />
                                                    </span>
                                                )}

                                                {!product.inStock && (
                                                    <span className="absolute left-3 top-3 rounded-sm bg-black px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                                                        Out of stock
                                                    </span>
                                                )}
                                            </Link>

                                            <div className="flex flex-1 flex-col p-3 sm:p-4">
                                                <p className="mb-1 text-[10px] uppercase tracking-widest text-gray-400">
                                                    {product.category.name}
                                                </p>

                                                <Link
                                                    href={`/products/${encodeURIComponent(product.slug)}`}
                                                >
                                                    <h3 className="line-clamp-2 min-h-10 text-xs font-semibold leading-5 text-gray-900 transition hover:text-gray-500 sm:text-sm">
                                                        {product.name}
                                                    </h3>
                                                </Link>

                                                <div className="my-2 flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-bold">
                                                        {formatProductPrice(
                                                            product,
                                                        )}
                                                    </span>
                                                    {discount && (
                                                        <>
                                                            <span className="text-xs text-gray-400 line-through">
                                                                {formatPrice(
                                                                    discount.compareAtPrice,
                                                                )}
                                                            </span>
                                                            <span className="rounded-sm bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                                                                {
                                                                    discount.percentage
                                                                }
                                                                % OFF
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                <button
                                                    onClick={() =>
                                                        void handleAddToCart(
                                                            product,
                                                        )
                                                    }
                                                    disabled={
                                                        !product.inStock ||
                                                        isCartLoading ||
                                                        isMutating ||
                                                        addingProductId ===
                                                            product.id
                                                    }
                                                    className="mt-auto flex h-10 w-full items-center justify-center gap-2 rounded-md bg-black text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
                                                >
                                                    <ShoppingBag size={15} />
                                                    {!product.inStock
                                                        ? "Out of Stock"
                                                        : isCartLoading
                                                          ? "Loading Cart..."
                                                          : addingProductId ===
                                                              product.id
                                                            ? "Adding..."
                                                            : "Add to Cart"}
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 text-center">
                                <ShoppingBag
                                    size={35}
                                    className="mb-4 text-gray-300"
                                />
                                <h3 className="text-lg font-semibold">
                                    No products found
                                </h3>
                                <p className="mt-2 text-sm text-gray-500">
                                    Try changing your search or filters.
                                </p>
                                <button
                                    onClick={clearFilters}
                                    className="mt-5 text-sm font-semibold underline underline-offset-4"
                                >
                                    Clear all filters
                                </button>
                            </div>
                        )}

                        {/* Pagination */}
                        {!loading && !error && products.length > 0 && (
                            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
                                <p className="text-xs text-gray-500">
                                    Page {page} of {totalPages}
                                </p>

                                <div className="flex items-center gap-1">
                                    <button
                                        disabled={loading || page === 1}
                                        onClick={() =>
                                            setPage((p) => Math.max(1, p - 1))
                                        }
                                        className="flex h-9 items-center gap-1 rounded-md border border-gray-300 px-3 text-xs disabled:opacity-40"
                                    >
                                        <ChevronLeft size={15} />
                                        <span className="hidden sm:inline">
                                            Previous
                                        </span>
                                    </button>

                                    {getVisiblePages(page, totalPages).map(
                                        (pageNumber, index) =>
                                            pageNumber === "ellipsis" ? (
                                                <span
                                                    key={`ellipsis-${index}`}
                                                    aria-hidden="true"
                                                    className="px-1 text-xs text-gray-500"
                                                >
                                                    ...
                                                </span>
                                            ) : (
                                                <button
                                                    key={pageNumber}
                                                    onClick={() =>
                                                        setPage(pageNumber)
                                                    }
                                                    aria-current={
                                                        page === pageNumber
                                                            ? "page"
                                                            : undefined
                                                    }
                                                    className={`h-9 min-w-9 rounded-md border px-2 text-xs ${
                                                        page === pageNumber
                                                            ? "border-black bg-black text-white"
                                                            : "border-gray-300 hover:bg-gray-100"
                                                    }`}
                                                >
                                                    {pageNumber}
                                                </button>
                                            ),
                                    )}

                                    <button
                                        disabled={
                                            loading || page === totalPages
                                        }
                                        onClick={() =>
                                            setPage((p) =>
                                                Math.min(totalPages, p + 1),
                                            )
                                        }
                                        className="flex h-9 items-center gap-1 rounded-md border border-gray-300 px-3 text-xs disabled:opacity-40"
                                    >
                                        <span className="hidden sm:inline">
                                            Next
                                        </span>
                                        <ChevronRight size={15} />
                                    </button>
                                </div>

                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <span>Per page</span>
                                    <span className="font-semibold text-gray-900">
                                        {PRODUCTS_PER_PAGE}
                                    </span>
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {/* Mobile filter drawer */}
            <div
                className={`fixed inset-0 z-50 lg:hidden transition-[visibility] duration-300 ${
                    mobileFilters ? "visible" : "invisible delay-300"
                }`}
            >
                {/* Background overlay */}
                <button
                    aria-label="Close filters"
                    onClick={() => setMobileFilters(false)}
                    className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${
                        mobileFilters ? "opacity-100" : "opacity-0"
                    }`}
                />

                {/* Drawer */}
                <div
                    className={`absolute right-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-xl
    transform transition-transform duration-300 ease-in-out
    ${mobileFilters ? "translate-x-0" : "translate-x-full"}`}
                >
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-lg font-bold">Filters</h2>

                        <button
                            onClick={() => setMobileFilters(false)}
                            aria-label="Close filters"
                        >
                            <X size={22} />
                        </button>
                    </div>

                    <FilterPanel
                        categories={categories}
                        search={search}
                        setSearch={setSearchAndResetPage}
                        selectedCategory={selectedCategory}
                        selectCategory={selectCategory}
                        minPrice={minPrice}
                        setMinPrice={setMinPriceAndResetPage}
                        maxPrice={maxPrice}
                        setMaxPrice={setMaxPriceAndResetPage}
                        clearFilters={clearFilters}
                    />

                    <button
                        onClick={() => setMobileFilters(false)}
                        className="mt-6 h-12 w-full rounded-md bg-black text-sm font-semibold uppercase tracking-wider text-white"
                    >
                        Show Products
                    </button>
                </div>
            </div>

            {/* Cart indicator */}
            {cartMessage && (
                <div className="fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-lg bg-black px-5 py-3 text-sm text-white shadow-xl">
                    <ShoppingBag size={17} />
                    {cartMessage}
                    <span className="sr-only">Cart has {itemCount} items.</span>
                    <button
                        onClick={() => setCartMessage("")}
                        aria-label="Dismiss cart message"
                        className="ml-2 text-xs text-gray-300 underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}
        </main>
    );
}
