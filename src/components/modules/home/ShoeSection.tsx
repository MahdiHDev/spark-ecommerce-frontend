"use client";

import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Swiper as SwiperType } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";

import { GrFormNext, GrFormPrevious } from "react-icons/gr";
import "swiper/css";
import { getShoes, type ShoeCollection, type ShoeProduct } from "./_actions";

function ShoesHeader({
    swiper,
    showControls,
    collectionName,
    description,
    isLoading,
}: {
    swiper: SwiperType | null;
    showControls: boolean;
    collectionName: string | null;
    description: string | null;
    isLoading: boolean;
}) {
    return (
        <div className="mb-10 flex items-end justify-between px-5 md:mb-14 md:px-10 lg:px-16">
            <div>
                <p className="mb-3 hidden text-xs font-bold uppercase tracking-[0.3em] text-orange-600 md:block">
                    Walk Your Own Way
                </p>

                {isLoading ? (
                    <>
                        <Skeleton
                            animation="wave"
                            className="h-10 w-48 md:h-16 md:w-72 xl:h-20 xl:w-80"
                        />
                        <Skeleton
                            animation="wave"
                            className="mt-4 hidden h-5 w-72 md:block"
                        />
                    </>
                ) : (
                    <>
                        {collectionName && (
                            <h2 className="capitalize text-4xl font-extrabold tracking-tight text-black md:text-6xl xl:text-7xl">
                                {collectionName}
                                <span className="text-orange-600">.</span>
                            </h2>
                        )}
                        {description && (
                            <p className="mt-4 hidden text-sm text-gray-600 md:block md:text-base">
                                {description}
                            </p>
                        )}
                    </>
                )}
            </div>

            {showControls && (
                <div className="flex shrink-0 gap-3">
                    <button
                        type="button"
                        onClick={() => swiper?.slidePrev()}
                        aria-label="Previous shoes"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-black/20 text-xl transition-all hover:bg-black hover:text-white md:h-14 md:w-14"
                    >
                        <GrFormPrevious className="text-2xl" />
                    </button>

                    <button
                        type="button"
                        onClick={() => swiper?.slideNext()}
                        aria-label="Next shoes"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-black/20 text-xl transition-all hover:bg-black hover:text-white md:h-14 md:w-14"
                    >
                        <GrFormNext className="text-2xl" />
                    </button>
                </div>
            )}
        </div>
    );
}

function ShoesSkeleton() {
    return (
        <section
            aria-label="Loading shoes"
            className="w-full overflow-x-clip bg-white py-16 md:py-24 lg:py-28"
        >
            <div className="mx-auto max-w-[1800px]">
                <ShoesHeader
                    swiper={null}
                    showControls={false}
                    collectionName={null}
                    description={null}
                    isLoading
                />

                <div
                    role="status"
                    className="flex gap-4 overflow-hidden pl-5 md:gap-5 md:pl-10 lg:gap-6 lg:pl-16"
                >
                    <span className="sr-only">Loading shoes…</span>
                    {Array.from({ length: 4 }, (_, index) => (
                        <div
                            key={index}
                            className="w-[75vw] shrink-0 sm:w-[350px] xl:w-[420px]"
                        >
                            <Skeleton
                                animation="wave"
                                className="aspect-square w-full rounded-2xl"
                            />
                            <div className="mt-4 flex items-start justify-between gap-3">
                                <Skeleton
                                    animation="wave"
                                    className="h-5 w-3/4"
                                />
                                <Skeleton
                                    animation="wave"
                                    className="h-5 w-1/4"
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function formatShoePrice(shoe: ShoeProduct): string {
    if (shoe.minPrice === null) return "Price unavailable";

    const minPrice = `৳${shoe.minPrice.toLocaleString("en-BD")}`;
    if (shoe.maxPrice === null || shoe.maxPrice === shoe.minPrice) {
        return minPrice;
    }

    return `${minPrice} - ৳${shoe.maxPrice.toLocaleString("en-BD")}`;
}

export default function ShoesSection() {
    const [swiper, setSwiper] = useState<SwiperType | null>(null);
    const [collection, setCollection] = useState<ShoeCollection | null>(null);
    const shoes = collection?.products ?? [];
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadVersion, setReloadVersion] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadShoes() {
            try {
                const result = await getShoes();
                if (isCurrentRequest) {
                    setCollection(result);
                    setError("");
                }
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load shoes.",
                    );
                }
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadShoes();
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
        return <ShoesSkeleton />;
    }

    if (error || shoes.length === 0) {
        return (
            <section className="w-full overflow-x-clip bg-white py-16 md:py-24 lg:py-28">
                <div className="mx-auto max-w-[1800px]">
                    <ShoesHeader
                        swiper={null}
                        showControls={false}
                        collectionName={collection?.name ?? null}
                        description={collection?.description ?? null}
                        isLoading={false}
                    />
                    <div className="px-5 text-center md:px-10 lg:px-16">
                        <p
                            role={error ? "alert" : undefined}
                            className="text-sm text-gray-600"
                        >
                            {error || "No shoes are available right now."}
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
        <section className="w-full overflow-x-clip bg-white py-16 md:py-24 lg:py-28">
            <div className="mx-auto max-w-[1800px]">
                <ShoesHeader
                    swiper={swiper}
                    showControls={shoes.length > 1}
                    collectionName={collection?.name ?? null}
                    description={collection?.description ?? null}
                    isLoading={false}
                />

                <div className="pl-5 md:pl-10 lg:pl-16">
                    <Swiper
                        onSwiper={setSwiper}
                        slidesPerView={1.2}
                        slidesPerGroup={1}
                        spaceBetween={16}
                        speed={700}
                        simulateTouch={false}
                        allowTouchMove
                        breakpoints={{
                            640: {
                                slidesPerView: 2,
                                spaceBetween: 20,
                            },
                            1024: {
                                slidesPerView: 3,
                                spaceBetween: 24,
                            },
                            1280: {
                                slidesPerView: 4,
                                spaceBetween: 28,
                            },
                        }}
                        className="!overflow-visible"
                    >
                        {shoes.map((shoe) => (
                            <SwiperSlide key={shoe.id}>
                                <div className="group">
                                    <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#DCD3CD]">
                                        {shoe.image ? (
                                            <Image
                                                src={shoe.image}
                                                alt={shoe.name}
                                                fill
                                                unoptimized
                                                sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 25vw"
                                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                            />
                                        ) : (
                                            <span className="absolute inset-0 flex items-center justify-center text-sm text-gray-600">
                                                Image unavailable
                                            </span>
                                        )}

                                        <span className="absolute left-4 top-4 rounded-full bg-white/20 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-black backdrop-blur-md">
                                            New Drop
                                        </span>

                                        <Link
                                            href={`/products/${encodeURIComponent(shoe.slug)}`}
                                            className="absolute inset-x-0 bottom-0 p-3 opacity-100 transition-all duration-300 md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
                                        >
                                            <button className="w-full cursor-pointer rounded-full bg-black/60 px-5 py-4 text-xs font-bold uppercase tracking-wider text-white/90 shadow-lg backdrop-blur-xs transition-all duration-300 hover:bg-black/80 hover:text-white md:text-sm">
                                                View Product
                                            </button>
                                        </Link>
                                    </div>

                                    <div className="mt-4 flex items-start justify-between gap-3">
                                        <Link
                                            href={`/products/${encodeURIComponent(shoe.slug)}`}
                                            className="text-sm font-semibold leading-6 text-gray-900 transition-colors hover:text-gray-500 md:text-base"
                                        >
                                            {shoe.name}
                                        </Link>

                                        <span className="shrink-0 text-sm font-bold text-orange-600 md:text-base">
                                            {formatShoePrice(shoe)}
                                        </span>
                                    </div>
                                </div>
                            </SwiperSlide>
                        ))}

                        <SwiperSlide>
                            <Link
                                href="/collections/shoes"
                                className="group flex aspect-square flex-col items-center justify-center rounded-2xl bg-[#DCD3CD] transition-colors duration-500 hover:bg-black"
                            >
                                <span className="text-2xl font-extrabold tracking-tight text-black transition-colors group-hover:text-white md:text-3xl">
                                    Browse All
                                </span>

                                <span className="mt-5 flex h-12 w-12 items-center justify-center rounded-full border border-black text-xl text-black transition-all group-hover:border-white group-hover:bg-white group-hover:text-black">
                                    →
                                </span>

                                <span className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-gray-600 transition-colors group-hover:text-gray-300">
                                    Explore Shoes
                                </span>
                            </Link>
                        </SwiperSlide>
                    </Swiper>
                </div>
            </div>
        </section>
    );
}
