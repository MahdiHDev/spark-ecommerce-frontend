"use client";

import { deleteProduct } from "@/app/(dashboard)/dashboard/products/_actions";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProductDeleteButton({
    productId,
    productName,
}: {
    productId: string;
    productName: string;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    async function handleDelete() {
        if (isDeleting) return;

        setIsDeleting(true);
        setError("");

        try {
            await deleteProduct(productId);
            router.push("/dashboard/products");
            router.refresh();
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete the product.",
            );
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!isDeleting) {
                    setOpen(nextOpen);
                    if (!nextOpen) setError("");
                }
            }}
        >
            <Button
                type="button"
                variant="destructive"
                onClick={() => setOpen(true)}
            >
                <Trash2 aria-hidden="true" />
                Delete product
            </Button>
            <DialogContent showCloseButton={false}>
                <DialogHeader>
                    <DialogTitle>Delete product?</DialogTitle>
                    <DialogDescription>
                        Delete &quot;{productName}&quot;? You can restore it
                        from the deleted products section.
                    </DialogDescription>
                </DialogHeader>
                {error && (
                    <p role="alert" className="text-sm text-red-600">
                        {error}
                    </p>
                )}
                <DialogFooter>
                    <DialogClose
                        render={
                            <Button variant="outline" disabled={isDeleting} />
                        }
                    >
                        Cancel
                    </DialogClose>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={() => void handleDelete()}
                        disabled={isDeleting}
                    >
                        {isDeleting ? (
                            <>
                                <LoaderCircle className="size-4 animate-spin" />
                                Deleting…
                            </>
                        ) : (
                            "Delete product"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
