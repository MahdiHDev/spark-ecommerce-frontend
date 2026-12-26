import Link from "next/link";

export default function CollectionsPage() {
    return (
        <main className="bg-white text-zinc-950">
            <section className="relative isolate flex min-h-[65vh] items-center overflow-hidden bg-[#EDE5E1]">
                <div
                    aria-hidden="true"
                    className="absolute -right-24 -top-32 -z-10 size-[30rem] rounded-full border-[1px] border-black/10 sm:size-[42rem]"
                />
                <div
                    aria-hidden="true"
                    className="absolute -right-12 -top-20 -z-10 size-[26rem] rounded-full border-[1px] border-black/10 sm:size-[38rem]"
                />

                <div className="mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 md:py-32">
                    <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-orange-600">
                        SPARK Men&apos;s Fashion
                    </p>
                    <h1 className="max-w-3xl text-5xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
                        Curated for
                        <br />
                        your every day<span className="text-orange-600">.</span>
                    </h1>
                    <p className="mt-7 max-w-xl text-base leading-7 text-zinc-600 sm:text-lg">
                        We&apos;re putting together collections to make finding
                        your next favorite look effortless. Check back soon,
                        or explore everything available right now.
                    </p>
                    <div className="mt-9 flex flex-wrap gap-3">
                        <Link
                            href="/products"
                            className="inline-flex h-12 items-center justify-center rounded-full bg-zinc-950 px-7 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:bg-orange-600"
                        >
                            Shop all products
                            <span aria-hidden="true" className="ml-2">
                                →
                            </span>
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-950/20 px-7 text-sm font-bold uppercase tracking-wider text-zinc-950 transition-colors hover:border-zinc-950 hover:bg-zinc-950 hover:text-white"
                        >
                            Back to home
                        </Link>
                    </div>
                </div>

                <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-1 w-24 bg-orange-600 sm:w-40"
                />
            </section>

            <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
                <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">
                            Coming soon
                        </p>
                        <h2 className="mt-2 text-2xl font-bold uppercase tracking-tight sm:text-3xl">
                            Collections are on the way
                        </h2>
                    </div>
                    <p className="max-w-md text-sm leading-6 text-zinc-600">
                        In the meantime, discover new arrivals and browse the
                        full catalog.
                    </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                        href="/products?sort=newest"
                        className="rounded-full border border-zinc-200 px-5 py-2.5 text-sm font-semibold transition-colors hover:border-zinc-950"
                    >
                        New arrivals
                    </Link>
                    <Link
                        href="/products"
                        className="rounded-full border border-zinc-200 px-5 py-2.5 text-sm font-semibold transition-colors hover:border-zinc-950"
                    >
                        Browse products
                    </Link>
                </div>
            </section>
        </main>
    );
}
