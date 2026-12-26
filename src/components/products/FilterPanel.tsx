type FilterPanelProps = {
    categories: { id: string; name: string; slug: string; depth: number }[];
    search: string;
    setSearch: (value: string) => void;
    selectedCategory: string;
    selectCategory: (value: string) => void;
    minPrice: string;
    setMinPrice: (value: string) => void;
    maxPrice: string;
    setMaxPrice: (value: string) => void;
    clearFilters: () => void;
};

export const formatPrice = (price: number) =>
    `৳ ${price.toLocaleString("en-BD")}`;

export function FilterPanel({
    categories,
    search,
    setSearch,
    selectedCategory,
    selectCategory,
    minPrice,
    setMinPrice,
    maxPrice,
    setMaxPrice,
    clearFilters,
}: FilterPanelProps) {
    const numericMaxPrice = Number(maxPrice);
    const sliderMaxPrice =
        maxPrice.trim() && Number.isFinite(numericMaxPrice)
            ? numericMaxPrice
            : 25000;
    const sliderMax = Math.max(2500, sliderMaxPrice);
    const sliderValue = Math.min(sliderMax, Math.max(300, sliderMaxPrice));

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="mb-5 flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider">
                    Filter Products
                </h3>
                <button
                    onClick={clearFilters}
                    className="text-xs text-gray-500 underline underline-offset-4 hover:text-black"
                >
                    Clear all
                </button>
            </div>

            <label className="mb-7 block text-xs font-bold uppercase tracking-widest">
                Search
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products"
                    className="mt-3 h-10 w-full rounded-md border border-gray-300 px-3 text-sm font-normal normal-case tracking-normal outline-none focus:border-black"
                />
            </label>

            {/* Categories */}
            <div className="mb-7">
                <h4 className="mb-4 text-xs font-bold uppercase tracking-widest">
                    Categories
                </h4>

                <div className="space-y-3">
                    <button
                        onClick={() => selectCategory("")}
                        className="flex w-full items-center justify-between text-left text-sm"
                    >
                        <span className="flex items-center gap-2">
                            <span
                                className={`h-3.5 w-3.5 rounded-full border ${
                                    selectedCategory === ""
                                        ? "border-black bg-black shadow-[inset_0_0_0_3px_white]"
                                        : "border-gray-400"
                                }`}
                            />
                            All Products
                        </span>
                    </button>

                    {categories.map((category) => (
                        <button
                            key={category.id}
                            onClick={() => selectCategory(category.slug)}
                            className="flex w-full items-center justify-between gap-2 text-left text-sm text-gray-600 transition hover:text-black"
                        >
                            <span className="flex items-center gap-2">
                                <span
                                    className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                                        selectedCategory === category.slug
                                            ? "border-black bg-black shadow-[inset_0_0_0_3px_white]"
                                            : "border-gray-400"
                                    }`}
                                />
                                <span
                                    style={{ paddingLeft: category.depth * 12 }}
                                >
                                    {category.name}
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Price filter */}
            <div className="space-y-4 border-t border-gray-200 pt-6">
                <h4 className="mb-4 text-xs font-bold uppercase tracking-widest">
                    Price Range
                </h4>

                <label className="block text-xs text-gray-500">
                    Minimum price
                    <input
                        type="number"
                        min="0"
                        step="100"
                        value={minPrice}
                        onChange={(event) => setMinPrice(event.target.value)}
                        placeholder="No minimum"
                        className="mt-2 h-9 w-full rounded-md border border-gray-300 px-2 text-sm text-gray-900 outline-none focus:border-black"
                    />
                </label>
                <label className="block text-xs text-gray-500">
                    Maximum price
                    <input
                        type="number"
                        min="0"
                        step="100"
                        value={maxPrice}
                        onChange={(event) => setMaxPrice(event.target.value)}
                        placeholder="No maximum"
                        className="mt-2 h-9 w-full rounded-md border border-gray-300 px-2 text-sm text-gray-900 outline-none focus:border-black"
                    />
                </label>
                <input
                    type="range"
                    min="300"
                    max={sliderMax}
                    step="100"
                    value={sliderValue}
                    onChange={(event) => setMaxPrice(event.target.value)}
                    className="w-full accent-black"
                />

                <div className="mt-2 flex justify-between text-xs text-gray-500">
                    <span>৳ 300</span>
                    <span className="font-semibold text-black">
                        {maxPrice.trim()
                            ? `Up to ${formatPrice(numericMaxPrice)}`
                            : "No maximum price"}
                    </span>
                </div>
            </div>
        </div>
    );
}
