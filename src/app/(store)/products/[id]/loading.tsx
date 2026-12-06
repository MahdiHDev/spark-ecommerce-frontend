import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingProductDetails() {
    return (
        <main
            aria-busy="true"
            className="min-h-screen bg-white px-4 py-8 text-gray-950 sm:px-6 sm:py-12 lg:px-8"
        >
            <span role="status" className="sr-only">
                Loading product details
            </span>
            <div className="mx-auto max-w-7xl">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-3 w-10 bg-gray-200" />
                    <Skeleton className="h-3 w-3 bg-gray-200" />
                    <Skeleton className="h-3 w-12 bg-gray-200" />
                    <Skeleton className="h-3 w-3 bg-gray-200" />
                    <Skeleton className="h-3 w-24 bg-gray-200" />
                </div>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14">
                    <div>
                        <Skeleton className="aspect-[4/5] w-full rounded-lg bg-gray-200" />
                        <div className="mt-4 grid grid-cols-4 gap-3">
                            {Array.from({ length: 4 }, (_, index) => (
                                <Skeleton
                                    key={index}
                                    className="aspect-square w-full bg-gray-200"
                                />
                            ))}
                        </div>
                    </div>
                    <div className="space-y-6">
                        <Skeleton className="h-4 w-1/4 bg-gray-200" />
                        <Skeleton className="h-10 w-4/5 bg-gray-200" />
                        <Skeleton className="h-8 w-1/3 bg-gray-200" />
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-full bg-gray-200" />
                            <Skeleton className="h-4 w-11/12 bg-gray-200" />
                            <Skeleton className="h-4 w-4/5 bg-gray-200" />
                        </div>
                        <Skeleton className="h-4 w-1/4 bg-gray-200" />
                        <div className="flex gap-3">
                            <Skeleton className="size-10 rounded-full bg-gray-200" />
                            <Skeleton className="size-10 rounded-full bg-gray-200" />
                            <Skeleton className="size-10 rounded-full bg-gray-200" />
                        </div>
                        <Skeleton className="h-4 w-1/4 bg-gray-200" />
                        <div className="flex gap-2">
                            <Skeleton className="h-12 w-14 bg-gray-200" />
                            <Skeleton className="h-12 w-14 bg-gray-200" />
                            <Skeleton className="h-12 w-14 bg-gray-200" />
                            <Skeleton className="h-12 w-14 bg-gray-200" />
                        </div>
                        <Skeleton className="h-14 w-full bg-gray-200" />
                    </div>
                </div>
            </div>
        </main>
    );
}
