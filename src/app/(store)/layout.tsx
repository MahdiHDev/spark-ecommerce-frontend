import { Suspense } from "react";
import { Footer } from "@/components/layouts/Footer";
import { Navbar } from "@/components/layouts/Navbar";
import BottomTabNavigation from "@/components/layouts/BottomTabNavigation";
import { CartProvider } from "@/components/cart/CartProvider";

const StoreLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <CartProvider>
            <>
                {/* <AnnouncementBar /> */}
                <Navbar />

                <main className="pb-[72px] lg:pb-0">{children}</main>

                <Footer />
                <Suspense
                    fallback={
                        <div
                            aria-hidden="true"
                            className="fixed inset-x-0 bottom-0 h-[72px] border-t border-zinc-200 bg-white lg:hidden"
                        />
                    }
                >
                    <BottomTabNavigation />
                </Suspense>
            </>
        </CartProvider>
    );
};

export default StoreLayout;
