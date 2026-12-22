import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
    ArrowRight,
    ArrowUpRight,
    Clock3,
    MapPin,
    MessageCircle,
    PackageCheck,
    Shirt,
    Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
    title: "About SPARK Fashion",
    description:
        "Get to know SPARK Fashion, a men's clothing and lifestyle brand from Sylhet, Bangladesh.",
};

const collections = [
    {
        number: "01",
        icon: Shirt,
        title: "Casual & streetwear",
        description:
            "Easy everyday staples, from boxy tees and polos to relaxed cargos and joggers.",
    },
    {
        number: "02",
        icon: Sparkles,
        title: "Layers for every season",
        description:
            "Reach for shackets, zip-up jackets, hoodies, and sweatshirts when the weather calls for a layer.",
    },
    {
        number: "03",
        icon: PackageCheck,
        title: "Formal & traditional",
        description:
            "Look sharp in wrinkle-free shirts and tailored trousers, or choose a classic Panjabi.",
    },
];

const locations = [
    {
        name: "Sylhet Outlet",
        address:
            "Shop 18, Ground Floor, West World Shopping City, Zindabazar, Sylhet",
        hours: "Saturday–Thursday, 11:00 AM–9:00 PM",
    },
    {
        name: "Bishwanath Outlet",
        address: "3rd Floor, Alhera Shopping City, Bishwanath, Sylhet",
        hours: null,
    },
];

export default function AboutPage() {
    return (
        <div className="bg-white text-zinc-950">
            <section className="px-4 pb-12 pt-6 sm:px-6 sm:pb-16 lg:px-8 lg:pt-8">
                <div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl bg-[#111111] text-white lg:grid-cols-[1.05fr_0.95fr]">
                    <div className="flex flex-col items-start justify-center px-6 py-12 sm:px-10 sm:py-16 lg:px-16 lg:py-20">
                        <p className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-orange-400">
                            <span className="h-px w-7 bg-orange-400" />
                            Born in Sylhet, Bangladesh
                        </p>
                        <h1 className="max-w-xl text-5xl font-black leading-[0.98] tracking-[-0.06em] sm:text-6xl lg:text-7xl">
                            Your style.
                            <br />
                            Your{" "}
                            <span className="text-orange-400">SPARK.</span>
                        </h1>
                        <p className="mt-7 max-w-lg text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
                            We bring together modern menswear, everyday comfort,
                            and the confidence to make every look your own.
                            Discover considered casualwear, street style, and
                            timeless pieces for the moments that matter.
                        </p>
                        <div className="mt-9 flex flex-wrap items-center gap-3">
                            <Link
                                href="/products"
                                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-orange-500 px-6 text-sm font-semibold text-white transition hover:bg-orange-600"
                            >
                                Explore the collection
                                <ArrowRight size={17} />
                            </Link>
                            <a
                                href="tel:+8801638064207"
                                className="inline-flex min-h-12 items-center rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10"
                            >
                                Call SPARK
                            </a>
                        </div>
                        <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-xs font-medium text-white/60 sm:text-sm">
                            <span className="inline-flex items-center gap-2">
                                <PackageCheck
                                    size={16}
                                    className="text-orange-400"
                                />
                                Nationwide cash on delivery
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <ArrowUpRight
                                    size={16}
                                    className="text-orange-400"
                                />
                                International shipping
                            </span>
                        </div>
                    </div>
                    <div className="relative min-h-[330px] bg-zinc-800 sm:min-h-[440px] lg:min-h-[620px]">
                        <Image
                            src="/images/our-mission-cover.jpg"
                            alt="A look at the SPARK Fashion brand"
                            fill
                            priority
                            sizes="(max-width: 1024px) 100vw, 48vw"
                            className="object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/5" />
                        <p className="absolute bottom-6 left-6 text-xs font-semibold uppercase tracking-[0.2em] text-white/90 sm:bottom-8 sm:left-8">
                            Made for your every day
                        </p>
                    </div>
                </div>
            </section>

            <section className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
                <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
                            More than what you wear
                        </p>
                        <h2 className="mt-4 max-w-md text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                            Good style should feel like you.
                        </h2>
                    </div>
                    <div className="max-w-2xl">
                        <p className="text-base leading-8 text-zinc-600">
                            SPARK Fashion is a men&apos;s clothing and lifestyle
                            brand based in Sylhet. We believe getting dressed
                            should feel effortless: pieces should look
                            considered, feel comfortable, and work for real
                            life. That&apos;s why our collections move from
                            relaxed everyday essentials to polished formalwear
                            and traditional styles.
                        </p>
                        <p className="mt-5 text-base leading-8 text-zinc-600">
                            Visit us in Sylhet or Bishwanath, or shop from
                            wherever you are. We offer nationwide cash on
                            delivery and international shipping, so your next
                            favorite look is never far away.
                        </p>
                    </div>
                </div>
            </section>

            <section className="bg-[#f6f4f1] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-10 flex flex-col justify-between gap-5 sm:mb-12 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
                                Find your fit
                            </p>
                            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                                A little SPARK for every occasion.
                            </h2>
                        </div>
                        <Link
                            href="/products"
                            className="inline-flex w-fit items-center gap-2 border-b border-zinc-900 pb-1 text-sm font-semibold transition hover:text-orange-600 hover:border-orange-600"
                        >
                            Shop all
                            <ArrowUpRight size={16} />
                        </Link>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        {collections.map((collection) => {
                            const Icon = collection.icon;

                            return (
                                <article
                                    key={collection.number}
                                    className="group flex min-h-[245px] flex-col rounded-2xl border border-zinc-200/80 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg sm:p-8"
                                >
                                    <div className="flex items-start justify-between">
                                        <span className="text-xs font-bold tracking-[0.18em] text-zinc-400">
                                            {collection.number}
                                        </span>
                                        <span className="flex size-11 items-center justify-center rounded-full bg-orange-50 text-orange-600 transition group-hover:bg-orange-500 group-hover:text-white">
                                            <Icon size={20} />
                                        </span>
                                    </div>
                                    <h3 className="mt-8 text-xl font-bold tracking-tight">
                                        {collection.title}
                                    </h3>
                                    <p className="mt-3 text-sm leading-6 text-zinc-600">
                                        {collection.description}
                                    </p>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
                <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
                            Come say hello
                        </p>
                        <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                            Find us in Sylhet.
                        </h2>
                        <p className="mt-4 max-w-md text-sm leading-7 text-zinc-600">
                            Stop by one of our outlets to explore the collection
                            and find your next favorite fit.
                        </p>
                        <a
                            href="https://www.facebook.com/sparkmensfashionbd/"
                            target="_blank"
                            rel="noreferrer"
                            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-zinc-900 transition hover:text-orange-600"
                        >
                            <MessageCircle size={17} />
                            Follow SPARK on Facebook
                            <ArrowUpRight size={15} />
                        </a>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {locations.map((location) => (
                            <article
                                key={location.name}
                                className="rounded-2xl border border-zinc-200 p-6 sm:p-7"
                            >
                                <span className="flex size-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-900">
                                    <MapPin size={20} />
                                </span>
                                <h3 className="mt-6 text-lg font-bold">
                                    {location.name}
                                </h3>
                                <p className="mt-3 text-sm leading-6 text-zinc-600">
                                    {location.address}
                                </p>
                                {location.hours && (
                                    <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-zinc-500">
                                        <Clock3
                                            size={15}
                                            className="mt-0.5 shrink-0"
                                        />
                                        {location.hours}
                                    </p>
                                )}
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24">
                <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-orange-500 px-6 py-9 text-white sm:px-10 sm:py-11 md:flex-row md:items-center">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/75">
                            Ready when you are
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                            Your next look starts here.
                        </h2>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/products"
                            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
                        >
                            Shop SPARK
                            <ArrowRight size={16} />
                        </Link>
                        <a
                            href="tel:+8801638064207"
                            className="inline-flex min-h-12 items-center rounded-full border border-white/60 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
                        >
                            +880 1638-064207
                        </a>
                    </div>
                </div>
            </section>
        </div>
    );
}