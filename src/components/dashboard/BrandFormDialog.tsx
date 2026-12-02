"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type {
    Brand,
    BrandActionState,
} from "@/app/(dashboard)/dashboard/brands/_actions";
import { createBrand, updateBrand } from "@/app/(dashboard)/dashboard/brands/_actions";
import { ImagePlus, LoaderCircle } from "lucide-react";
import Image from "next/image";
import {
    startTransition,
    useActionState,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";
import {
    createBrandSchema,
    updateBrandSchema,
} from "@/zod/brand.validation";

type BrandFormDialogProps = {
    brand: Brand | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSaved: () => void;
};

const initialActionState: BrandActionState = {
    status: "idle",
    message: "",
};

export function BrandFormDialog({
    brand,
    open,
    onOpenChange,
    onSaved,
}: BrandFormDialogProps) {
    const [name, setName] = useState(brand?.name ?? "");
    const [slug, setSlug] = useState(brand?.slug ?? "");
    const [description, setDescription] = useState(brand?.description ?? "");
    const [fileError, setFileError] = useState("");
    const [clientFieldErrors, setClientFieldErrors] =
        useState<BrandActionState["fieldErrors"]>({});
    const [logoPreview, setLogoPreview] = useState<{
        url: string;
        name: string;
    } | null>(null);
    const logoPreviewUrl = useRef<string | null>(null);
    const successHandled = useRef(false);
    const isEditing = brand !== null;
    const [createState, createAction, isCreating] = useActionState(
        createBrand,
        initialActionState,
    );
    const [updateState, updateAction, isUpdating] = useActionState(
        updateBrand,
        initialActionState,
    );
    const actionState = isEditing ? updateState : createState;
    const formAction = isEditing ? updateAction : createAction;
    const isPending = isEditing ? isUpdating : isCreating;

    useEffect(() => {
        if (
            actionState.status !== "success" ||
            successHandled.current
        ) {
            return;
        }

        successHandled.current = true;
        if (logoPreviewUrl.current) {
            URL.revokeObjectURL(logoPreviewUrl.current);
            logoPreviewUrl.current = null;
        }
        onSaved();
        startTransition(() => onOpenChange(false));
    }, [actionState, onOpenChange, onSaved]);

    useEffect(
        () => () => {
            if (logoPreviewUrl.current) {
                URL.revokeObjectURL(logoPreviewUrl.current);
            }
        },
        [],
    );

    function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (logoPreviewUrl.current) {
            URL.revokeObjectURL(logoPreviewUrl.current);
            logoPreviewUrl.current = null;
        }
        setLogoPreview(null);

        if (!file) {
            setFileError("");
            return;
        }
        if (!file.type.startsWith("image/")) {
            event.currentTarget.value = "";
            setFileError("Choose a valid image file for the brand logo.");
            return;
        }

        const url = URL.createObjectURL(file);
        logoPreviewUrl.current = url;
        setLogoPreview({ url, name: file.name });
        setFileError("");
    }

    function handleOpenChange(nextOpen: boolean) {
        if (isPending) return;
        if (!nextOpen && logoPreviewUrl.current) {
            URL.revokeObjectURL(logoPreviewUrl.current);
            logoPreviewUrl.current = null;
            setLogoPreview(null);
        }
        onOpenChange(nextOpen);
    }

    function handleValidation(event: FormEvent<HTMLFormElement>) {
        const values = { name, slug, description };
        const result = isEditing
            ? updateBrandSchema.safeParse(values)
            : createBrandSchema.safeParse(values);

        if (!result.success) {
            event.preventDefault();
            setClientFieldErrors(result.error.flatten().fieldErrors);
            return;
        }

        setClientFieldErrors({});
    }

    const nameError =
        clientFieldErrors?.name?.[0] ?? actionState.fieldErrors?.name?.[0];
    const slugError =
        clientFieldErrors?.slug?.[0] ?? actionState.fieldErrors?.slug?.[0];
    const descriptionError =
        clientFieldErrors?.description?.[0] ??
        actionState.fieldErrors?.description?.[0];

    return (
        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? "Edit brand" : "Create brand"}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? "Update the brand name, slug, or description."
                            : "Add a brand to your product catalog."}
                    </DialogDescription>
                </DialogHeader>

                <form
                    action={formAction}
                    onSubmit={handleValidation}
                    noValidate
                    className="space-y-4"
                >
                    {brand && (
                        <input
                            type="hidden"
                            name="brandId"
                            value={brand.id}
                        />
                    )}
                    <div className="space-y-2">
                        <label
                            htmlFor="brand-name"
                            className="text-sm font-medium"
                        >
                            Name
                        </label>
                        <Input
                            id="brand-name"
                            name="name"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            placeholder="e.g. Nike"
                            autoComplete="off"
                            required={!isEditing}
                            aria-invalid={Boolean(nameError)}
                            aria-describedby={
                                nameError ? "brand-name-error" : undefined
                            }
                        />
                        {nameError && (
                            <p
                                id="brand-name-error"
                                className="text-sm text-red-600"
                            >
                                {nameError}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="brand-slug"
                            className="text-sm font-medium"
                        >
                            Slug
                        </label>
                        <Input
                            id="brand-slug"
                            name="slug"
                            value={slug}
                            onChange={(event) => setSlug(event.target.value)}
                            placeholder="e.g. nike"
                            autoComplete="off"
                            required={!isEditing}
                            aria-invalid={Boolean(slugError)}
                            aria-describedby={
                                slugError ? "brand-slug-error" : undefined
                            }
                        />
                        {slugError && (
                            <p
                                id="brand-slug-error"
                                className="text-sm text-red-600"
                            >
                                {slugError}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="brand-description"
                            className="text-sm font-medium"
                        >
                            Description{" "}
                            <span className="font-normal text-muted-foreground">
                                (optional)
                            </span>
                        </label>
                        <textarea
                            id="brand-description"
                            name="description"
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            rows={3}
                            aria-invalid={Boolean(descriptionError)}
                            aria-describedby={
                                descriptionError
                                    ? "brand-description-error"
                                    : undefined
                            }
                            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                        />
                        {descriptionError && (
                            <p
                                id="brand-description-error"
                                className="text-sm text-red-600"
                            >
                                {descriptionError}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="brand-logo"
                            className="text-sm font-medium"
                        >
                            Logo{" "}
                            <span className="font-normal text-muted-foreground">
                                (optional)
                            </span>
                        </label>
                        {brand?.logoUrl && (
                            <div className="flex items-center gap-3 rounded-lg border p-3">
                                <Image
                                    src={brand.logoUrl}
                                    alt={`${brand.name} logo`}
                                    width={48}
                                    height={48}
                                    unoptimized
                                    className="size-12 rounded-md border object-contain p-1"
                                />
                                <p className="text-sm text-muted-foreground">
                                    Current logo
                                </p>
                            </div>
                        )}
                        <Input
                            id="brand-logo"
                            name="brandLogo"
                            type="file"
                            accept="image/*"
                            onChange={handleLogoChange}
                        />
                        {logoPreview ? (
                            <div className="flex items-center gap-3 rounded-lg border p-3">
                                <Image
                                    src={logoPreview.url}
                                    alt="Selected brand logo preview"
                                    width={48}
                                    height={48}
                                    unoptimized
                                    className="size-12 rounded-md border object-contain p-1"
                                />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                        New logo preview
                                    </p>
                                    <p
                                        className="truncate text-xs text-muted-foreground"
                                        title={logoPreview.name}
                                    >
                                        {logoPreview.name}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <ImagePlus
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                                {isEditing
                                    ? "Choose a new image to replace the current logo."
                                    : "Choose an image file for the brand logo."}
                            </p>
                        )}
                    </div>

                    {(fileError || actionState.status === "error") && (
                        <p role="alert" className="text-sm text-red-600">
                            {fileError || actionState.message}
                        </p>
                    )}

                    <DialogFooter className="pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenChange(false)}
                            disabled={isPending}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isPending || Boolean(fileError)}
                        >
                            {isPending && (
                                <LoaderCircle className="size-4 animate-spin" />
                            )}
                            {isPending
                                ? isEditing
                                    ? "Saving…"
                                    : "Creating…"
                                : isEditing
                                  ? "Save changes"
                                  : "Create brand"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
