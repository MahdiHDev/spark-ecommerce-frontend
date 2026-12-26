"use client";

import * as React from "react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
} from "@/components/ui/sidebar";
import { useProfileUser } from "@/hooks/useProfileUser";
import {
    BoxIcon,
    CarTaxiFront,
    Home,
    Settings2Icon,
    Users2,
} from "lucide-react";
import Image from "next/image";

// This is sample data.
const data = {
    navMain: [
        {
            title: "Catelog",
            url: "#",
            icon: <BoxIcon />,
            isActive: true,
            items: [
                {
                    title: "Products",
                    url: "/dashboard/products",
                },
                {
                    title: "Categories",
                    url: "/dashboard/categories",
                },
                {
                    title: "Featured Categories",
                    url: "/dashboard/featured-categories",
                },
                {
                    title: "Brands",
                    url: "/dashboard/brands",
                },
                {
                    title: "Collections",
                    url: "/dashboard/collection",
                },
                {
                    title: "Banners",
                    url: "/dashboard/banners",
                },
            ],
        },
        {
            title: "Orders",
            url: "#",
            icon: <CarTaxiFront />,
            items: [
                {
                    title: "All Orders",
                    url: "/dashboard/orders",
                },
            ],
        },
        {
            title: "Users",
            url: "/dashboard/users",
            icon: <Users2 />,
            // items: [],
        },
        {
            title: "Settings",
            url: "#",
            icon: <Settings2Icon />,
            items: [
                {
                    title: "Shipping Charge",
                    url: "/dashboard/shipping-charge",
                },
                {
                    title: "Coupon",
                    url: "/dashboard/coupons",
                },
            ],
        },
        {
            title: "Homepage",
            url: "/",
            icon: <Home />,
            // items: [],
        },
    ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { user, isLoading, clearUser } = useProfileUser();

    return (
        <Sidebar collapsible="icon" {...props}>
            <SidebarHeader className="flex items-center justify-center">
                <Image
                    src="/images/logo.png"
                    alt="Spark Ecommerce logo"
                    width={120}
                    height={40}
                    className="brightness-0"
                />
            </SidebarHeader>
            <SidebarContent>
                <NavMain items={data.navMain} />
            </SidebarContent>
            <SidebarFooter>
                <NavUser
                    user={user}
                    isLoading={isLoading}
                    clearUser={clearUser}
                />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
