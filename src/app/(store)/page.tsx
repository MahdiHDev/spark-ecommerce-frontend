import Collection from "@/components/modules/home/Collection";
import FAQSection from "@/components/modules/home/FAQSection";
import { FeaturedCategories } from "@/components/modules/home/FeaturedCategories";
import { HeroCarousel } from "@/components/modules/home/HeroCarousel";
import MissionVision from "@/components/modules/home/MissionVision";
import NewArrivals from "@/components/modules/home/NewArrivals";
import ShoesSection from "@/components/modules/home/ShoeSection";

const page = () => {
    return (
        <div>
            <HeroCarousel />
            <FeaturedCategories />
            <NewArrivals />
            <ShoesSection />
            <Collection />
            <FAQSection />
            <MissionVision />
        </div>
    );
};

export default page;
