import Image from "next/image";

export default function Loading() {
    return (
        <div
            role="status"
            aria-label="Loading"
            className="fixed inset-0 z-100 flex flex-col items-center justify-center  bg-white"
        >
            <div className="relative size-24">
                <Image
                    src="/images/logo.png"
                    alt="SPARK Men's Fashion"
                    fill
                    priority
                    className="h-auto w-44 animate-pulse object-contain brightness-0"
                />
            </div>
            <div aria-hidden="true" className="flex items-center gap-2">
                <span className="bg-gray-400 size-2 animate-bounce rounded-full [animation-delay:0ms]" />
                <span className="bg-gray-400 size-2 animate-bounce rounded-full [animation-delay:150ms]" />
                <span className="bg-gray-400 size-2 animate-bounce rounded-full [animation-delay:300ms]" />
            </div>
        </div>
    );
}
