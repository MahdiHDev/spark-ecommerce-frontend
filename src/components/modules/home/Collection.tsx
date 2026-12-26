"use client";

import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Swiper as SwiperType } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";

import { GrFormNext, GrFormPrevious } from "react-icons/gr";
import {
    getSeasonalCollection,
    type CollectionProduct,
    type HomeCollection,
} from "./_actions";
import "swiper/css";

function CollectionIntro({
    collection,
    swiper,
    showControls,
    isLoading,
}: {
    collection: HomeCollection | null;
    swiper: SwiperType | null;
    showControls: boolean;
    isLoading: boolean;
}) {
    return (
        <div className="relative z-10 self-start px-5 md:px-10 lg:sticky lg:top-40 lg:h-fit lg:px-0 lg:pl-10 xl:pl-16">
            <div className="flex items-center justify-between md:flex-col md:items-start md:justify-start">
                {isLoading ? (
                    <div className="w-full">
                        <Skeleton
                            animation="wave"
                            className="h-10 w-56 md:h-16 md:w-80"
                        />
                        <Skeleton
                            animation="wave"
                            className="mt-6 hidden h-24 w-full max-w-sm md:block"
                        />
                    </div>
                ) : (
                    <div>
                        {collection && (
                            <>
                                <h2 className="w-full text-3xl font-extrabold leading-[0.95] text-black md:max-w-[500px] md:text-6xl">
                                    {collection.name}
                                    <span className="text-orange-600">.</span>
                                </h2>
                                {collection.description && (
                                    <p className="mt-6 hidden max-w-sm text-base leading-7 text-gray-600 md:block md:text-lg">
                                        {collection.description}
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                )}

                <Link
                    href="/collections/seasonal-collections"
                    className="group mt-8 hidden w-fit items-center gap-3 border-b border-black pb-2 text-sm font-bold uppercase tracking-wider text-black md:flex"
                >
                    Shop Collection
                    <span className="transition-transform duration-300 group-hover:translate-x-1">
                        →
                    </span>
                </Link>

                {showControls && (
                    <div className="flex gap-3 md:mt-12">
                        <button
                            type="button"
                            onClick={() => swiper?.slidePrev()}
                            aria-label="Previous products"
                            className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-black/20 text-xl text-black transition-all duration-300 hover:border-black hover:bg-black hover:text-white"
                        >
                            <GrFormPrevious className="text-2xl" />
                        </button>

                        <button
                            type="button"
                            onClick={() => swiper?.slideNext()}
                            aria-label="Next products"
                            className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-black/20 text-xl text-black transition-all duration-300 hover:border-black hover:bg-black hover:text-white"
                        >
                            <GrFormNext className="text-2xl" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

function CollectionSkeleton() {
    return (
        <section
            aria-label="Loading seasonal collection"
            className="relative w-full overflow-x-clip bg-[#EDE5E1] py-16 md:py-24 lg:py-28"
        >
            <div className="mx-auto max-w-[1800px]">
                <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,2fr)] lg:gap-12">
                    <CollectionIntro
                        collection={null}
                        swiper={null}
                        showControls={false}
                        isLoading
                    />
                    <div
                        role="status"
                        className="relative z-0 min-w-0 overflow-hidden pl-5 md:pl-10 lg:pl-0"
                    >
                        <span className="sr-only">
                            Loading seasonal collection products…
                        </span>
                        <div className="flex gap-6 overflow-hidden">
                            {Array.from({ length: 3 }, (_, index) => (
                                <div
                                    key={index}
                                    className="w-[75vw] shrink-0 sm:w-[350px] xl:w-[420px]"
                                >
                                    <Skeleton
                                        animation="wave"
                                        className="aspect-[3/4] w-full rounded-2xl"
                                    />
                                    <div className="mt-5 flex items-start justify-between gap-4">
                                        <Skeleton
                                            animation="wave"
                                            className="h-5 w-3/4"
                                        />
                                        <Skeleton
                                            animation="wave"
                                            className="h-5 w-1/4"
                                        />
                                    </div>
                                    <Skeleton
                                        animation="wave"
                                        className="mt-3 h-4 w-1/3"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

function formatProductPrice(product: CollectionProduct): string {
    if (product.minPrice === null) return "Price unavailable";

    const minPrice = `৳${product.minPrice.toLocaleString("en-BD")}`;
    if (product.maxPrice === null || product.maxPrice === product.minPrice) {
        return minPrice;
    }

    return `${minPrice} - ৳${product.maxPrice.toLocaleString("en-BD")}`;
}

export default function Collection() {
    const [swiper, setSwiper] = useState<SwiperType | null>(null);
    const [collection, setCollection] = useState<HomeCollection | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadVersion, setReloadVersion] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadCollection() {
            try {
                const result = await getSeasonalCollection();
                if (isCurrentRequest) {
                    setCollection(result);
                    setError("");
                }
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load the seasonal collection.",
                    );
                }
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadCollection();
        return () => {
            isCurrentRequest = false;
        };
    }, [reloadVersion]);

    function retryLoading() {
        setError("");
        setLoading(true);
        setReloadVersion((version) => version + 1);
    }

    if (loading) {
        return <CollectionSkeleton />;
    }

    if (error || !collection || collection.products.length === 0) {
        return (
            <section className="relative w-full overflow-x-clip bg-[#EDE5E1] py-16 md:py-24 lg:py-28">
                <div className="mx-auto grid max-w-[1800px] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,2fr)] lg:gap-12">
                    <CollectionIntro
                        collection={collection}
                        swiper={null}
                        showControls={false}
                        isLoading={false}
                    />
                    <div className="px-5 text-center md:px-10 lg:px-0">
                        <p
                            role={error ? "alert" : undefined}
                            className="text-sm text-gray-600"
                        >
                            {error ||
                                "No seasonal collection products are available right now."}
                        </p>
                        {error && (
                            <button
                                type="button"
                                onClick={retryLoading}
                                className="mt-4 rounded-full border border-black/20 px-4 py-2 text-sm font-semibold text-black transition-colors hover:bg-black hover:text-white"
                            >
                                Try again
                            </button>
                        )}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="relative w-full overflow-x-clip bg-[#EDE5E1] py-16 md:py-24 lg:py-28">
            <div className="mx-auto max-w-[1800px]">
                <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,2fr)] lg:gap-12">
                    <CollectionIntro
                        collection={collection}
                        swiper={swiper}
                        showControls={collection.products.length > 1}
                        isLoading={false}
                    />

                    <div className="relative z-0 min-w-0 overflow-hidden pl-5 md:pl-10 lg:pl-0">
                        <Swiper
                            onSwiper={setSwiper}
                            spaceBetween={24}
                            slidesPerView="auto"
                            grabCursor
                            speed={700}
                            breakpoints={{
                                640: { spaceBetween: 24 },
                                1024: { spaceBetween: 28 },
                            }}
                            className="w-full overflow-hidden!"
                        >
                            {collection.products.map((product) => (
                                <SwiperSlide
                                    key={product.id}
                                    className="!w-[75vw] sm:!w-[350px] xl:!w-[420px]"
                                >
                                    <div className="group">
                                        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#D9D2CD]">
                                            {product.image ? (
                                                <Image
                                                    src={product.image}
                                                    alt={product.name}
                                                    fill
                                                    unoptimized
                                                    sizes="(max-width: 640px) 75vw, (max-width: 1280px) 350px, 420px"
                                                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                                                />
                                            ) : (
                                                <span className="absolute inset-0 flex items-center justify-center text-sm text-gray-600">
                                                    Image unavailable
                                                </span>
                                            )}

                                            <div className="absolute inset-x-0 bottom-0 p-3 opacity-100 transition-all duration-300 md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
                                                <button
                                                    type="button"
                                                    className="w-full cursor-pointer rounded-full bg-black/60 px-5 py-4 text-xs font-bold uppercase tracking-wider text-white/90 shadow-lg backdrop-blur-xs transition-all duration-300 hover:bg-black/80 hover:text-white md:text-sm"
                                                >
                                                    Add to Cart
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-5 flex items-start justify-between gap-4">
                                            <Link
                                                href={`/products/${encodeURIComponent(product.slug)}`}
                                                className="max-w-[75%] text-base font-semibold leading-6 text-gray-900 transition-colors hover:text-gray-500 md:text-lg"
                                            >
                                                {product.name}
                                            </Link>

                                            <span className="shrink-0 text-base font-bold text-black">
                                                {formatProductPrice(product)}
                                            </span>
                                        </div>
                                    </div>
                                </SwiperSlide>
                            ))}

                            <SwiperSlide className="!w-[75vw] sm:!w-[350px] xl:!w-[420px]">
                                <Link
                                    href="/collections/seasonal-collections"
                                    className="group flex aspect-[3/4] flex-col items-center justify-center rounded-2xl bg-[#DCD3CD] transition-colors duration-500 hover:bg-[#171717]"
                                >
                                    <span className="text-3xl font-extrabold tracking-tight text-black transition-colors group-hover:text-white md:text-4xl">
                                        Browse All
                                    </span>

                                    <span className="mt-6 flex h-14 w-14 items-center justify-center rounded-full border border-black text-2xl text-black transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-black">
                                        →
                                    </span>

                                    <span className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-gray-600 transition-colors group-hover:text-gray-300">
                                        Explore all seasonal products
                                    </span>
                                </Link>
                            </SwiperSlide>
                        </Swiper>
                    </div>
                </div>
            </div>
        </section>
    );
}
