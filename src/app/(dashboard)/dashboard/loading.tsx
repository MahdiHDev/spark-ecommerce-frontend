import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
    return (
        <main
            aria-busy="true"
            aria-label="Loading dashboard"
            className="flex-1 space-y-6 p-4 md:p-8"
        >
            <div className="space-y-2">
                <Skeleton className="h-8 w-40" />
                <Skeleton className="h-4 w-64 max-w-full" />
            </div>

            <section
                aria-hidden="true"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {Array.from({ length: 4 }, (_, index) => (
                    <div
                        key={index}
                        className="space-y-4 rounded-xl border bg-card p-5 shadow-sm"
                    >
                        <div className="flex items-center justify-between">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="size-9 rounded-lg" />
                        </div>
                        <Skeleton className="h-8 w-28" />
                        <Skeleton className="h-3 w-40 max-w-full" />
                    </div>
                ))}
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                <section
                    aria-hidden="true"
                    className="space-y-5 rounded-xl border bg-card p-5 shadow-sm"
                >
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-36" />
                        <Skeleton className="h-4 w-52 max-w-full" />
                    </div>
                    <div className="space-y-5">
                        {Array.from({ length: 7 }, (_, index) => (
                            <div key={index} className="space-y-2">
                                <div className="flex justify-between">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-4 w-8" />
                                </div>
                                <Skeleton className="h-2 w-full rounded-full" />
                            </div>
                        ))}
                    </div>
                </section>

                <section
                    aria-hidden="true"
                    className="space-y-5 rounded-xl border bg-card p-5 shadow-sm"
                >
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-28" />
                        <Skeleton className="h-4 w-52 max-w-full" />
                    </div>
                    <div className="divide-y">
                        {Array.from({ length: 3 }, (_, index) => (
                            <div
                                key={index}
                                className="flex justify-between gap-4 py-4 first:pt-0 last:pb-0"
                            >
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-3 w-40 max-w-full" />
                                </div>
                                <Skeleton className="h-6 w-10" />
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
}
