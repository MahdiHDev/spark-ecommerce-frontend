export function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    return (
        [parts[0], parts.length > 1 ? parts[parts.length - 1] : undefined]
            .filter(Boolean)
            .map((part) => Array.from(part ?? "")[0] ?? "")
            .join("")
            .toUpperCase() || "U"
    );
}
