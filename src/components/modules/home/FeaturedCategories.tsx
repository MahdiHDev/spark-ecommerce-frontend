"use client";

import { getFeaturedCategories } from "@/app/(dashboard)/dashboard/featured-categories/_actions";
import type { FeaturedCategory } from "@/app/(dashboard)/dashboard/featured-categories/_actions";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

function FeaturedCategoriesSkeleton() {
    return (
        <section
            aria-label="Loading featured categories"
            className="mx-auto w-full max-w-[1440px] px-4 py-10 md:px-8 md:py-14"
        >
            <div className="mb-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-zinc-200" />
                <div className="flex flex-col items-center gap-2">
                    <Skeleton animation="wave" className="h-3 w-24" />
                    <Skeleton animation="wave" className="h-7 w-52" />
                </div>
                <div className="h-px flex-1 bg-zinc-200" />
            </div>

            <div
                role="status"
                className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6 lg:gap-5"
            >
                <span className="sr-only">Loading featured categories…</span>
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton
                        key={index}
                        animation="wave"
                        className="aspect-square rounded-xl"
                    />
                ))}
            </div>
        </section>
    );
}

export function FeaturedCategories() {
    const [categories, setCategories] = useState<FeaturedCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadVersion, setReloadVersion] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadFeaturedCategories() {
            try {
                const result = await getFeaturedCategories();
                if (isCurrentRequest) {
                    setCategories(
                        [...result].sort(
                            (first, second) => first.position - second.position,
                        ),
                    );
                    setError("");
                }
            } catch (caught) {
                if (isCurrentRequest) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load featured categories.",
                    );
                }
            } finally {
                if (isCurrentRequest) setLoading(false);
            }
        }

        void loadFeaturedCategories();
        return () => {
            isCurrentRequest = false;
        };
    }, [reloadVersion]);

    if (loading) {
        return <FeaturedCategoriesSkeleton />;
    }

    return (
        <section className="mx-auto w-full max-w-[1440px] px-4 py-10 md:px-8 md:py-14">
            {/* Section Heading */}
            <div className="mb-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-zinc-200" />

                <div className="text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-orange-500">
                        Explore SPARK
                    </p>
                    <h2 className="mt-1 text-xl font-bold uppercase tracking-tight text-zinc-900 sm:text-2xl">
                        Featured Categories
                    </h2>
                </div>

                <div className="h-px flex-1 bg-zinc-200" />
            </div>

            {/* Categories Grid */}
            {error ? (
                <div
                    role="alert"
                    className="flex flex-col items-center gap-3 py-10 text-center text-sm text-zinc-600"
                >
                    <AlertCircle className="size-5 text-red-600" />
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setLoading(true);
                            setReloadVersion((version) => version + 1);
                        }}
                        className="rounded-full border border-zinc-300 px-4 py-2 font-semibold text-zinc-900 transition-colors hover:border-zinc-900"
                    >
                        Try again
                    </button>
                </div>
            ) : categories.length === 0 ? (
                <p className="py-10 text-center text-sm text-zinc-600">
                    No featured categories are available right now.
                </p>
            ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6 lg:gap-5">
                    {categories.map((category) => (
                        <Link
                            key={category.id}
                            href={`/products?category=${encodeURIComponent(category.slug)}`}
                            className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-100"
                        >
                            {category.imageUrl ? (
                                <Image
                                    src={category.imageUrl}
                                    alt={category.name}
                                    fill
                                    unoptimized
                                    sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 16vw"
                                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <ImageIcon
                                        aria-hidden="true"
                                        className="size-10 text-zinc-400"
                                    />
                                </div>
                            )}

                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent transition-colors duration-300 group-hover:from-black/80" />

                            <div className="absolute inset-x-0 bottom-0 p-2.5 text-center sm:p-4">
                                <h3 className="text-xs font-bold uppercase tracking-wide text-white sm:text-sm md:text-base">
                                    {category.name}
                                </h3>

                                <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-widest text-orange-400 transition-all duration-300 group-hover:inline-block">
                                    Explore
                                </span>
                            </div>

                            <div className="pointer-events-none absolute inset-0 rounded-xl border border-transparent transition-colors duration-300 group-hover:border-orange-500/70" />
                        </Link>
                    ))}
                </div>
            )}

            {/* View All */}
            <div className="mt-8 flex justify-center">
                <Link
                    href="/products"
                    className="inline-flex items-center justify-center rounded-full border border-zinc-900 px-8 py-3 text-xs font-bold uppercase tracking-wider text-zinc-900 transition-all duration-300 hover:border-orange-500 hover:bg-orange-500 hover:text-white"
                >
                    Explore All Categories
                    <span className="ml-2">→</span>
                </Link>
            </div>
        </section>
    );
}
