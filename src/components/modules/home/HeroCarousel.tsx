"use client";

import { getBannerImages } from "@/app/(dashboard)/dashboard/banners/_actions";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

function HeroCarouselSkeleton() {
    return (
        <section
            role="status"
            aria-label="Loading banners"
            className="mx-auto w-full max-w-360 px-4 py-4 md:px-8 md:py-6"
        >
            <div className="relative aspect-[2.9/1] w-full overflow-hidden rounded-lg sm:aspect-[16/7] lg:aspect-[2.93/1]">
                <Skeleton
                    animation="wave"
                    className="absolute inset-0 rounded-lg"
                />
                <Skeleton
                    animation="wave"
                    className="absolute left-3 top-1/2 size-9 -translate-y-1/2 rounded-full sm:left-5 sm:size-11"
                />
                <Skeleton
                    animation="wave"
                    className="absolute right-3 top-1/2 size-9 -translate-y-1/2 rounded-full sm:right-5 sm:size-11"
                />
                <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 sm:bottom-6">
                    <Skeleton
                        animation="wave"
                        className="h-2 w-8 rounded-full"
                    />
                    <Skeleton
                        animation="wave"
                        className="size-2 rounded-full"
                    />
                    <Skeleton
                        animation="wave"
                        className="size-2 rounded-full"
                    />
                </div>
            </div>
            <span className="sr-only">Loading banner images…</span>
        </section>
    );
}

export function HeroCarousel() {
    const [banners, setBanners] = useState<
        Awaited<ReturnType<typeof getBannerImages>>
    >([]);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadVersion, setReloadVersion] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadBanners() {
            try {
                const result = await getBannerImages();
                if (isCurrentRequest) {
                    setBanners(
                        [...result].sort(
                            (first, second) => first.position - second.position,
                        ),
                    );
                    setCurrentSlide(0);
                    setError("");
                }
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load banners.",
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
    }, [reloadVersion]);

    useEffect(() => {
        if (banners.length < 2) return;

        const interval = setInterval(() => {
            setCurrentSlide((previous) => (previous + 1) % banners.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [banners.length]);

    if (loading) {
        return <HeroCarouselSkeleton />;
    }

    if (error) {
        return (
            <section className="mx-auto w-full max-w-360 px-4 py-4 md:px-8 md:py-6">
                <div
                    role="alert"
                    className="flex aspect-[2.9/1] w-full flex-col items-center justify-center gap-3 rounded-lg bg-zinc-100 text-center sm:aspect-[16/7] lg:aspect-[2.93/1]"
                >
                    <p className="text-sm text-zinc-600">
                        {error || "Banners are temporarily unavailable."}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setLoading(true);
                            setReloadVersion((version) => version + 1);
                        }}
                        className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
                    >
                        Try again
                    </button>
                </div>
            </section>
        );
    }

    if (banners.length === 0) {
        return null;
    }

    const nextSlide = () => {
        setCurrentSlide((previous) => (previous + 1) % banners.length);
    };

    const prevSlide = () => {
        setCurrentSlide(
            (previous) => (previous - 1 + banners.length) % banners.length,
        );
    };

    return (
        <section className="mx-auto w-full max-w-360 px-4 py-4 md:px-8 md:py-6">
            <div
                className="group relative aspect-[2.9/1] w-full overflow-hidden rounded-lg bg-zinc-200 sm:aspect-[16/7] lg:aspect-[2.93/1]"
                role="region"
                aria-roledescription="carousel"
                aria-label="Store banners"
            >
                {banners.map((banner, index) => (
                    <div
                        key={banner.id}
                        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                            currentSlide === index
                                ? "opacity-100"
                                : "pointer-events-none opacity-0"
                        }`}
                        aria-hidden={currentSlide !== index}
                    >
                        <Image
                            src={banner.url}
                            alt={`Store banner ${index + 1}`}
                            fill
                            priority={index === currentSlide}
                            unoptimized
                            sizes="(max-width: 768px) 100vw, 1440px"
                            className="object-cover object-center"
                        />
                    </div>
                ))}

                {banners.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={prevSlide}
                            aria-label="Previous banner"
                            className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black opacity-0 shadow-md transition-all hover:bg-orange-500 hover:text-white group-hover:opacity-100 sm:left-5 sm:h-11 sm:w-11"
                        >
                            <ChevronLeft size={22} />
                        </button>
                        <button
                            type="button"
                            onClick={nextSlide}
                            aria-label="Next banner"
                            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black opacity-0 shadow-md transition-all hover:bg-orange-500 hover:text-white group-hover:opacity-100 sm:right-5 sm:h-11 sm:w-11"
                        >
                            <ChevronRight size={22} />
                        </button>

                        <div
                            className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 sm:bottom-6"
                            aria-label="Choose a banner"
                        >
                            {banners.map((banner, index) => (
                                <button
                                    key={banner.id}
                                    type="button"
                                    onClick={() => setCurrentSlide(index)}
                                    aria-label={`Go to banner ${index + 1}`}
                                    aria-current={
                                        currentSlide === index
                                            ? "true"
                                            : undefined
                                    }
                                    className={`h-2 rounded-full transition-all duration-300 ${
                                        currentSlide === index
                                            ? "w-8 bg-orange-500"
                                            : "w-2 bg-white/70 hover:bg-white"
                                    }`}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}
