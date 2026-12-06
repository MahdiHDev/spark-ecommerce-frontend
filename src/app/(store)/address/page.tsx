"use client";

import {
    AlertCircle,
    ArrowLeft,
    LoaderCircle,
    MapPin,
    Trash2,
} from "lucide-react";
import Link from "next/link";
import {
    startTransition,
    useEffect,
    useState,
    type FormEvent,
} from "react";
import {
    createCustomerAddress,
    deleteCustomerAddress,
    getCustomerAddress,
    updateCustomerAddress,
    type AddressPayload,
    type CustomerAddress,
} from "./_actions";

type AddressForm = {
    fullName: string;
    phone: string;
    address1: string;
    address2: string;
    city: string;
    upozila: string;
    district: string;
    country: string;
};

const emptyAddress: AddressForm = {
    fullName: "",
    phone: "",
    address1: "",
    address2: "",
    city: "",
    upozila: "",
    district: "",
    country: "Bangladesh",
};

function toAddressForm(address: CustomerAddress): AddressForm {
    return {
        fullName: address.fullName,
        phone: address.phone,
        address1: address.address1,
        address2: address.address2 ?? "",
        city: address.city,
        upozila: address.upozila,
        district: address.district,
        country: address.country,
    };
}

export default function AddressPage() {
    const [address, setAddress] = useState<CustomerAddress | null>(null);
    const [form, setForm] = useState<AddressForm>(emptyAddress);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        async function loadAddress() {
            setIsLoading(true);
            setError("");
            try {
                const savedAddress = await getCustomerAddress();
                if (!isCurrentRequest) return;
                setAddress(savedAddress);
                if (savedAddress) setForm(toAddressForm(savedAddress));
            } catch (caught) {
                if (!isCurrentRequest) return;
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load your address.",
                );
            } finally {
                if (isCurrentRequest) setIsLoading(false);
            }
        }

        startTransition(async () => {
            await loadAddress();
        });
        return () => {
            isCurrentRequest = false;
        };
    }, [retryKey]);

    const setField = (field: keyof AddressForm, value: string) => {
        setForm((current) => ({ ...current, [field]: value }));
        setMessage("");
    };

    const saveAddress = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setMessage("");
        setIsSaving(true);

        const payload: AddressPayload = {
            ...form,
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            address1: form.address1.trim(),
            address2: form.address2.trim() || null,
            city: form.city.trim(),
            upozila: form.upozila.trim(),
            district: form.district.trim(),
            country: form.country.trim(),
        };

        try {
            const savedAddress = address
                ? await updateCustomerAddress(payload)
                : await createCustomerAddress(payload);
            setAddress(savedAddress);
            setForm(toAddressForm(savedAddress));
            setMessage("Your shipping address has been saved.");
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to save your address.",
            );
        } finally {
            setIsSaving(false);
        }
    };

    const removeAddress = async () => {
        if (!window.confirm("Delete your saved shipping address?")) return;
        setError("");
        setMessage("");
        setIsDeleting(true);

        try {
            await deleteCustomerAddress();
            setAddress(null);
            setForm(emptyAddress);
            setMessage("Your saved address has been deleted.");
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Unable to delete your address.",
            );
        } finally {
            setIsDeleting(false);
        }
    };

    const fields: {
        key: keyof AddressForm;
        label: string;
        required: boolean;
        wide?: boolean;
    }[] = [
        { key: "fullName", label: "Full name", required: true },
        { key: "phone", label: "Phone number", required: true },
        {
            key: "address1",
            label: "Address line 1",
            required: true,
            wide: true,
        },
        {
            key: "address2",
            label: "Address line 2 (optional)",
            required: false,
            wide: true,
        },
        { key: "city", label: "City", required: true },
        { key: "upozila", label: "Upazila", required: true },
        { key: "district", label: "District", required: true },
        { key: "country", label: "Country", required: true },
    ];

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
            <div className="mx-auto max-w-3xl">
                <Link
                    href="/settings"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black"
                >
                    <ArrowLeft size={16} />
                    Account settings
                </Link>

                <header className="mb-7">
                    <div className="flex items-center gap-3">
                        <span className="flex size-11 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm">
                            <MapPin size={20} />
                        </span>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                                My account
                            </p>
                            <h1 className="mt-1 text-3xl font-bold tracking-tight">
                                Shipping address
                            </h1>
                        </div>
                    </div>
                    <p className="mt-3 text-sm text-gray-600">
                        Save the address used to deliver your orders.
                    </p>
                </header>

                <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-8">
                    {isLoading ? (
                        <div
                            role="status"
                            className="flex items-center gap-3 py-8 text-sm text-gray-500"
                        >
                            <LoaderCircle className="size-5 animate-spin" />
                            Loading your address…
                        </div>
                    ) : (
                        <form onSubmit={saveAddress}>
                            {error && (
                                <div
                                    role="alert"
                                    className="mb-5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                                >
                                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                    <div className="flex-1">
                                        <p>{error}</p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setRetryKey(
                                                    (current) => current + 1,
                                                )
                                            }
                                            className="mt-1 font-semibold underline underline-offset-2"
                                        >
                                            Try again
                                        </button>
                                        <Link
                                            href="/login"
                                            className="ml-3 font-semibold underline underline-offset-2"
                                        >
                                            Sign in
                                        </Link>
                                    </div>
                                </div>
                            )}
                            {message && (
                                <p
                                    role="status"
                                    className="mb-5 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800"
                                >
                                    {message}
                                </p>
                            )}

                            <div className="grid gap-5 sm:grid-cols-2">
                                {fields.map((field) => (
                                    <label
                                        key={field.key}
                                        htmlFor={field.key}
                                        className={`block text-sm font-medium ${
                                            field.wide ? "sm:col-span-2" : ""
                                        }`}
                                    >
                                        {field.label}
                                        <input
                                            id={field.key}
                                            type={
                                                field.key === "phone"
                                                    ? "tel"
                                                    : "text"
                                            }
                                            required={field.required}
                                            maxLength={
                                                field.key === "address1" ||
                                                field.key === "address2"
                                                    ? 255
                                                    : field.key === "phone"
                                                      ? 30
                                                      : 100
                                            }
                                            value={form[field.key]}
                                            onChange={(event) =>
                                                setField(
                                                    field.key,
                                                    event.target.value,
                                                )
                                            }
                                            className="mt-2 h-11 w-full rounded-md border border-gray-300 px-3 text-sm font-normal outline-none transition focus:border-black"
                                        />
                                    </label>
                                ))}
                            </div>

                            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                                {address ? (
                                    <button
                                        type="button"
                                        onClick={() => void removeAddress()}
                                        disabled={isSaving || isDeleting}
                                        className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-red-200 px-4 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                                    >
                                        {isDeleting ? (
                                            <LoaderCircle className="size-4 animate-spin" />
                                        ) : (
                                            <Trash2 size={16} />
                                        )}
                                        Delete address
                                    </button>
                                ) : (
                                    <span />
                                )}
                                <button
                                    type="submit"
                                    disabled={isSaving || isDeleting}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-black px-6 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSaving && (
                                        <LoaderCircle className="size-4 animate-spin" />
                                    )}
                                    {address ? "Update address" : "Save address"}
                                </button>
                            </div>
                        </form>
                    )}
                </section>

                <Link
                    href="/orders"
                    className="mt-5 inline-flex items-center text-sm font-medium text-gray-600 underline underline-offset-4 hover:text-black"
                >
                    View my orders
                </Link>
            </div>
        </main>
    );
}
