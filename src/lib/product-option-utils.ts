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
