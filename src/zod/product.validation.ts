import { z } from "zod";

const productOptionSchema = z
    .object({
        name: z.string().trim().min(1, "Option name is required."),
        values: z
            .array(
                z.string().trim().min(1, "Option value is required."),
            )
            .min(1, "At least one option value is required."),
    })
    .superRefine((option, context) => {
        const values = option.values.map((value) => value.toLowerCase());
        if (new Set(values).size !== values.length) {
            context.addIssue({
                code: "custom",
                message: "Duplicate option values are not allowed.",
                path: ["values"],
            });
        }
    });

const productVariantSchema = z.object({
    sku: z.string().trim().min(1, "SKU is required."),
    price: z.coerce.number().positive("Price must be greater than 0."),
    compareAtPrice: z.coerce
        .number()
        .positive("Compare-at price must be greater than 0.")
        .nullable()
        .optional(),
    stockQuantity: z.coerce
        .number()
        .int("Stock quantity must be an integer.")
        .min(0, "Stock quantity cannot be negative.")
        .default(0),
    attributes: z.record(z.string(), z.string()).default({}),
    position: z.coerce.number().int().min(0).default(0),
    optionValues: z.record(z.string(), z.string()).default({}),
});

const productImageSchema = z
    .object({
        url: z.string().url("Invalid image URL."),
        urlName: z.string().trim().min(1, "Image name is required."),
        publicId: z.string().trim().min(1, "Image public ID is required."),
        type: z.string().trim().min(1, "Image type is required."),
        position: z.coerce.number().int().min(0).default(0),
        optionName: z.string().trim().min(1).optional(),
        optionValue: z.string().trim().min(1).optional(),
        groupValue: z.string().trim().nullable().optional(),
    })
    .superRefine((image, context) => {
        if (Boolean(image.optionName) !== Boolean(image.optionValue)) {
            context.addIssue({
                code: "custom",
                message:
                    "Option name and option value must be provided together.",
                path: ["optionValue"],
            });
        }
    });

export const createProductSchema = z
    .object({
        name: z.string().trim().min(1, "Product name is required."),
        slug: z.string().trim().min(1, "Product slug is required."),
        description: z.string().trim().nullable().optional(),
        categoryId: z.string().uuid("Invalid category ID."),
        brandId: z.string().uuid("Invalid brand ID.").nullable().optional(),
        status: z
            .enum(["DRAFT", "ACTIVE", "ARCHIVED"])
            .default("DRAFT"),
        options: z.array(productOptionSchema).default([]),
        variants: z.array(productVariantSchema).default([]),
        images: z.array(productImageSchema).default([]),
        sku: z.string().trim().min(1, "SKU is required.").optional(),
        price: z.coerce
            .number()
            .positive("Price must be greater than 0.")
            .optional(),
        compareAtPrice: z.coerce
            .number()
            .positive("Compare-at price must be greater than 0.")
            .nullable()
            .optional(),
        stockQuantity: z.coerce
            .number()
            .int("Stock quantity must be an integer.")
            .min(0, "Stock quantity cannot be negative.")
            .optional(),
        attributes: z.record(z.string(), z.string()).optional(),
    })
    .superRefine((product, context) => {
        const optionNames = product.options.map((option) =>
            option.name.toLowerCase(),
        );
        if (new Set(optionNames).size !== optionNames.length) {
            context.addIssue({
                code: "custom",
                message: "Duplicate product option names are not allowed.",
                path: ["options"],
            });
        }

        const skus = product.variants.map((variant) =>
            variant.sku.toLowerCase(),
        );
        if (new Set(skus).size !== skus.length) {
            context.addIssue({
                code: "custom",
                message: "Duplicate variant SKUs are not allowed.",
                path: ["variants"],
            });
        }

        const optionMap = new Map(
            product.options.map((option) => [
                option.name,
                new Set(option.values),
            ]),
        );

        for (const [index, variant] of product.variants.entries()) {
            const selectedOptions = Object.entries(variant.optionValues);

            if (selectedOptions.length !== product.options.length) {
                context.addIssue({
                    code: "custom",
                    message:
                        "Each variant must select one value from every product option.",
                    path: ["variants", index, "optionValues"],
                });
            }

            for (const [optionName, value] of selectedOptions) {
                const allowedValues = optionMap.get(optionName);
                if (!allowedValues || !allowedValues.has(value)) {
                    context.addIssue({
                        code: "custom",
                        message: `Invalid option value: ${optionName} - ${value}`,
                        path: [
                            "variants",
                            index,
                            "optionValues",
                            optionName,
                        ],
                    });
                }
            }
        }

        for (const [index, image] of product.images.entries()) {
            if (image.optionName && image.optionValue) {
                const allowedValues = optionMap.get(image.optionName);
                if (!allowedValues || !allowedValues.has(image.optionValue)) {
                    context.addIssue({
                        code: "custom",
                        message:
                            "Image references an invalid product option value.",
                        path: ["images", index, "optionValue"],
                    });
                }
            }
        }
    });

export type CreateProductPayload = z.infer<typeof createProductSchema>;

export const updateProductSchema = z.object({
    name: z.string().trim().min(1).optional(),
    slug: z.string().trim().min(1).optional(),
    description: z.string().trim().nullable().optional(),
    categoryId: z.string().uuid().optional(),
    brandId: z.string().uuid().nullable().optional(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
    options: z
        .array(
            z.object({
                id: z.string().uuid().optional(),
                name: z.string().trim().min(1),
                values: z
                    .array(
                        z.object({
                            id: z.string().optional(),
                            value: z.string().trim().min(1),
                        }),
                    )
                    .optional(),
            }),
        )
        .optional(),
    variants: z
        .array(
            z.object({
                sku: z.string().trim().min(1),
                price: z.coerce.number().positive().optional(),
                compareAtPrice: z.coerce
                    .number()
                    .positive()
                    .nullable()
                    .optional(),
                stockQuantity: z.coerce.number().int().min(0).optional(),
                attributes: z.record(z.string(), z.string()).optional(),
                position: z.coerce.number().int().min(0).optional(),
            }),
        )
        .optional(),
    images: z
        .array(
            z.object({
                id: z.string().uuid().optional(),
                url: z.string().url().optional(),
                urlName: z.string().trim().min(1).optional(),
                publicId: z.string().trim().min(1).optional(),
                type: z.string().trim().min(1).optional(),
                position: z.coerce.number().int().min(0).optional(),
                optionValueId: z.string().optional().nullable(),
                groupValue: z.string().nullable().optional(),
                isDeleted: z.boolean().optional(),
            }),
        )
        .optional(),
});

export type UpdateProductPayload = z.infer<typeof updateProductSchema>;
