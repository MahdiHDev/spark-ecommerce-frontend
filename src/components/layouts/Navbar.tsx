"use client";

import {
    getStoreProducts,
    type StoreProduct,
} from "@/app/(store)/products/_actions";
import { useCart } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/common/CartDrawer";
import { Heart, Search, ShoppingBag, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    type FormEvent,
    type RefObject,
    useEffect,
    useRef,
    useState,
} from "react";
import { Profilemodel } from "../navbar/Profilemodel";

export const navLinks = [
    { name: "Home", href: "/" },
    { name: "Shop", href: "/products" },
    { name: "New Arrivals", href: "/products?sort=newest" },
    { name: "Collections", href: "/collections" },
    { name: "About", href: "/about" },
];

type ProductSearchBoxProps = {
    id: string;
    inputRef: RefObject<HTMLInputElement | null>;
    mobile?: boolean;
    query: string;
    products: StoreProduct[];
    loading: boolean;
    error: string;
    open: boolean;
    onQueryChange: (value: string) => void;
    onSearch: () => void;
    onOpen: () => void;
    onCloseResults: () => void;
    onChooseProduct: (productId: string) => void;
};

function ProductSearchBox({
    id,
    inputRef,
    mobile = false,
    query,
    products,
    loading,
    error,
    open,
    onQueryChange,
    onSearch,
    onOpen,
    onCloseResults,
    onChooseProduct,
}: ProductSearchBoxProps) {
    const showResults = open && query.trim().length >= 2;
    const [activeResultIndex, setActiveResultIndex] = useState(-1);

    return (
        <div
            className="relative w-full"
            onBlur={(event) => {
                if (
                    !(event.relatedTarget instanceof Node) ||
                    !event.currentTarget.contains(event.relatedTarget)
                ) {
                    onCloseResults();
                }
            }}
        >
            <form
                onSubmit={(event: FormEvent<HTMLFormElement>) => {
                    event.preventDefault();
                    onSearch();
                }}
                role="search"
                className={`flex h-11 w-full items-center overflow-hidden rounded-3xl bg-white p-0.5 ${
                    mobile ? "border border-zinc-200" : ""
                }`}
            >
                <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(event) => {
                        setActiveResultIndex(-1);
                        onQueryChange(event.target.value);
                    }}
                    onFocus={onOpen}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            onCloseResults();
                        } else if (
                            showResults &&
                            products.length > 0 &&
                            event.key === "ArrowDown"
                        ) {
                            event.preventDefault();
                            setActiveResultIndex((index) =>
                                index < 0 ? 0 : (index + 1) % products.length,
                            );
                        } else if (
                            showResults &&
                            products.length > 0 &&
                            event.key === "ArrowUp"
                        ) {
                            event.preventDefault();
                            setActiveResultIndex((index) =>
                                index < 0
                                    ? products.length - 1
                                    : (index - 1 + products.length) %
                                      products.length,
                            );
                        } else if (
                            showResults &&
                            event.key === "Enter" &&
                            products[activeResultIndex]
                        ) {
                            event.preventDefault();
                            onChooseProduct(
                                products[activeResultIndex].slug,
                            );
                        }
                    }}
                    role="combobox"
                    aria-label="Search products"
                    aria-expanded={showResults}
                    aria-controls={`${id}-results`}
                    aria-autocomplete="list"
                    aria-activedescendant={
                        products[activeResultIndex]
                            ? `${id}-result-${products[activeResultIndex].id}`
                            : undefined
                    }
                    autoComplete="off"
                    placeholder="Search for products..."
                    className="h-full min-w-0 flex-1 px-4 text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
                />
                <button
                    type="submit"
                    aria-label="Search products"
                    className="mx-0.5 flex h-full w-12 shrink-0 items-center justify-center rounded-3xl bg-orange-500 text-white transition-colors hover:bg-orange-600 sm:w-14"
                >
                    <Search size={19} aria-hidden="true" />
                </button>
                {mobile && (
                    <button
                        type="button"
                        aria-label="Close search"
                        onClick={onCloseResults}
                        className="flex size-10 shrink-0 items-center justify-center text-zinc-600 transition-colors hover:text-zinc-950"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                )}
            </form>

            {showResults && (
                <div
                    id={`${id}-results`}
                    className="absolute left-0 right-0 top-full z-[60] mt-2 max-h-[min(70vh,28rem)] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-2 text-zinc-900 shadow-xl"
                >
                    {loading ? (
                        <div
                            role="status"
                            className="space-y-2 p-3 text-sm text-zinc-500"
                        >
                            <span>Searching products…</span>
                            <div className="h-12 animate-pulse rounded-md bg-zinc-100" />
                            <div className="h-12 animate-pulse rounded-md bg-zinc-100" />
                        </div>
                    ) : error ? (
                        <p role="alert" className="p-3 text-sm text-red-600">
                            {error}
                        </p>
                    ) : products.length > 0 ? (
                        <ul role="listbox" aria-label="Product suggestions">
                            {products.map((product, index) => (
                                <li
                                    key={product.id}
                                    id={`${id}-result-${product.id}`}
                                    role="option"
                                    aria-selected={activeResultIndex === index}
                                    tabIndex={-1}
                                    onMouseDown={(event) =>
                                        event.preventDefault()
                                    }
                                    onClick={() =>
                                        onChooseProduct(product.slug)
                                    }
                                    className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 text-left transition-colors ${
                                        activeResultIndex === index
                                            ? "bg-zinc-100"
                                            : "hover:bg-zinc-100"
                                    }`}
                                >
                                    <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-zinc-100">
                                        {product.image ? (
                                            <Image
                                                src={product.image}
                                                alt=""
                                                fill
                                                unoptimized
                                                sizes="48px"
                                                className="object-cover"
                                            />
                                        ) : (
                                            <ShoppingBag
                                                aria-hidden="true"
                                                className="absolute inset-0 m-auto size-5 text-zinc-400"
                                            />
                                        )}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium">
                                            {product.name}
                                        </span>
                                        <span className="mt-1 block text-xs text-zinc-500">
                                            ৳
                                            {product.minPrice.toLocaleString(
                                                "en-BD",
                                            )}
                                            {product.maxPrice !==
                                                product.minPrice &&
                                                ` - ৳${product.maxPrice.toLocaleString("en-BD")}`}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="p-3 text-sm text-zinc-500">
                            No products found for “{query.trim()}”.
                        </p>
                    )}
                    {!loading && !error && (
                        <button
                            type="button"
                            onClick={onSearch}
                            className="mt-1 w-full border-t border-zinc-100 px-3 py-3 text-left text-sm font-medium text-orange-600 transition-colors hover:bg-zinc-50"
                        >
                            View all results for “{query.trim()}”
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export function Navbar() {
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
    const [isSearchResultsOpen, setIsSearchResultsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<StoreProduct[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchError, setSearchError] = useState("");
    const desktopSearchInputRef = useRef<HTMLInputElement>(null);
    const mobileSearchInputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();
    const { itemCount } = useCart();

    useEffect(() => {
        if (isMobileSearchOpen) {
            mobileSearchInputRef.current?.focus();
        }
    }, [isMobileSearchOpen]);

    useEffect(() => {
        const searchTerm = searchQuery.trim();
        if (searchTerm.length < 2) return;

        let isCurrentRequest = true;

        async function loadSearchResults() {
            try {
                const result = await getStoreProducts({
                    searchTerm,
                    categorySlug: "",
                    minPrice: "",
                    maxPrice: "",
                    page: 1,
                    limit: 5,
                    sortBy: "name",
                    sortOrder: "asc",
                });
                if (isCurrentRequest) {
                    setSearchResults(result.products);
                }
            } catch (caught) {
                if (isCurrentRequest) {
                    setSearchError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to search products.",
                    );
                }
            } finally {
                if (isCurrentRequest) setSearchLoading(false);
            }
        }

        const timeout = window.setTimeout(() => {
            void loadSearchResults();
        }, 300);

        return () => {
            isCurrentRequest = false;
            window.clearTimeout(timeout);
        };
    }, [searchQuery]);

    function handleSearchQueryChange(value: string) {
        setSearchQuery(value);
        setSearchResults([]);
        setSearchError("");
        setSearchLoading(value.trim().length >= 2);
        setIsSearchResultsOpen(true);
    }

    function openProduct(productSlug: string) {
        setIsSearchResultsOpen(false);
        setIsMobileSearchOpen(false);
        router.push(`/products/${encodeURIComponent(productSlug)}`);
    }

    function searchCatalog() {
        const searchTerm = searchQuery.trim();
        if (!searchTerm) return;

        setIsSearchResultsOpen(false);
        setIsMobileSearchOpen(false);
        router.push(`/products?searchTerm=${encodeURIComponent(searchTerm)}`);
    }

    function closeMobileSearch() {
        setIsMobileSearchOpen(false);
        setIsSearchResultsOpen(false);
        setSearchQuery("");
        setSearchResults([]);
        setSearchError("");
        setSearchLoading(false);
    }

    function closeSearchResults() {
        setIsSearchResultsOpen(false);
    }

    return (
        <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-primary text-white">
            <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-2 px-4 md:px-8">
                <Link
                    href="/"
                    className="relative block h-11 w-32 shrink-0"
                    aria-label="SPARK Men's Fashion home"
                >
                    <Image
                        src="/images/logo.png"
                        alt="SPARK Men's Fashion"
                        fill
                        priority
                        className="object-contain object-left"
                    />
                </Link>

                <div className="hidden max-w-xl flex-1 md:block">
                    <ProductSearchBox
                        id="desktop-product-search"
                        inputRef={desktopSearchInputRef}
                        query={searchQuery}
                        products={searchResults}
                        loading={searchLoading}
                        error={searchError}
                        open={isSearchResultsOpen}
                        onQueryChange={handleSearchQueryChange}
                        onSearch={searchCatalog}
                        onOpen={() => setIsSearchResultsOpen(true)}
                        onCloseResults={closeSearchResults}
                        onChooseProduct={openProduct}
                    />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={() => setIsCartOpen(true)}
                        aria-label={`Open shopping cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
                        className="relative hidden size-10 shrink-0 items-center justify-center p-0 text-white transition hover:text-zinc-300 lg:flex"
                    >
                        <ShoppingBag size={21} aria-hidden="true" />
                        {itemCount > 0 && (
                            <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-orange-500 text-[10px] font-semibold text-white">
                                {itemCount > 99 ? "99+" : itemCount}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            if (isMobileSearchOpen) {
                                closeMobileSearch();
                            } else {
                                setIsMobileSearchOpen(true);
                                setIsSearchResultsOpen(true);
                            }
                        }}
                        aria-label={
                            isMobileSearchOpen ? "Close search" : "Open search"
                        }
                        aria-expanded={isMobileSearchOpen}
                        className="flex size-10 shrink-0 items-center justify-center p-0 text-orange-500 transition hover:text-orange-600 md:hidden"
                    >
                        {isMobileSearchOpen ? (
                            <X size={21} aria-hidden="true" />
                        ) : (
                            <Search size={21} aria-hidden="true" />
                        )}
                    </button>

                    <button
                        type="button"
                        aria-label="Wishlist"
                        className="flex size-10 shrink-0 items-center justify-center p-0 text-white transition hover:text-zinc-300"
                    >
                        <Heart size={21} />
                    </button>

                    <Profilemodel />
                </div>
            </div>

            {isMobileSearchOpen && (
                <div className="px-4 pb-4 md:hidden">
                    <ProductSearchBox
                        id="mobile-product-search"
                        inputRef={mobileSearchInputRef}
                        mobile
                        query={searchQuery}
                        products={searchResults}
                        loading={searchLoading}
                        error={searchError}
                        open={isSearchResultsOpen}
                        onQueryChange={handleSearchQueryChange}
                        onSearch={searchCatalog}
                        onOpen={() => setIsSearchResultsOpen(true)}
                        onCloseResults={closeMobileSearch}
                        onChooseProduct={openProduct}
                    />
                </div>
            )}

            <div className="hidden border-t border-white/10 bg-white lg:block">
                <nav className="mx-auto flex h-12 max-w-7xl items-center justify-center gap-10 px-8">
                    {navLinks.map((link) => (
                        <Link
                            key={link.name}
                            href={link.href}
                            className="relative text-sm font-medium text-primary/80 transition hover:text-primary after:absolute after:bottom-0 after:left-1/2 after:h-px after:w-full after:-translate-x-1/2 after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:content-[''] hover:after:scale-x-100"
                        >
                            {link.name}
                        </Link>
                    ))}
                </nav>
            </div>

            <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
            />
        </header>
    );
}
