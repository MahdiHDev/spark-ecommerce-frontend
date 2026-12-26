import type { ProductDetails } from "@/app/(dashboard)/dashboard/products/_actions";

const NON_VISUAL_OPTION_NAME_TOKENS = new Set([
    "size",
    "sizes",
    "weight",
    "weights",
    "length",
    "lengths",
    "width",
    "widths",
    "height",
    "heights",
    "dimension",
    "dimensions",
    "quantity",
    "quantities",
    "count",
    "counts",
    "capacity",
    "capacities",
    "volume",
    "volumes",
]);

export function shouldShowOptionImages(optionName: string): boolean {
    const nameTokens = optionName
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);

    return !nameTokens.some((token) =>
        NON_VISUAL_OPTION_NAME_TOKENS.has(token),
    );
}

export function getVariantOptions(
    product: ProductDetails,
    variant: ProductDetails["variants"][number],
): { name: string; value: string }[] {
    const orderedVariants = [...product.variants].sort(
        (first, second) => first.position - second.position,
    );
    const variantIndex = orderedVariants.findIndex(
        (item) => item.id === variant.id,
    );
    const combinationCount = product.productOptions.reduce(
        (total, option) => total * option.values.length,
        1,
    );
    const canInferByPosition =
        combinationCount === orderedVariants.length && variantIndex >= 0;
    const inferredValues: (string | undefined)[] = Array(
        product.productOptions.length,
    ).fill(undefined);

    if (canInferByPosition) {
        let remainingIndex = variantIndex;
        for (
            let optionIndex = product.productOptions.length - 1;
            optionIndex >= 0;
            optionIndex -= 1
        ) {
            const option = product.productOptions[optionIndex];
            const valuesCount = option.values.length;
            if (valuesCount === 0) continue;

            inferredValues[optionIndex] =
                option.values[remainingIndex % valuesCount]?.value;
            remainingIndex = Math.floor(remainingIndex / valuesCount);
        }
    }

    return product.productOptions.flatMap((option, index) => {
        const attributeName = Object.keys(variant.attributes).find(
            (name) =>
                name.trim().toLowerCase() === option.name.trim().toLowerCase(),
        );
        const value =
            (attributeName ? variant.attributes[attributeName] : undefined) ??
            inferredValues[index] ??
            option.values[0]?.value;

        return value ? [{ name: option.name, value }] : [];
    });
}
