import { z } from "zod";

const discountTypeSchema = z.enum(["PERCENTAGE", "FIXED"], {
    error: "Discount type must be either PERCENTAGE or FIXED.",
});

const couponCodeSchema = z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters.")
    .max(30, "Coupon code cannot exceed 30 characters.")
    .transform((value) => value.toUpperCase());

const discountValueSchema = z.coerce
    .number()
    .finite()
    .positive("Discount value must be greater than zero.");

const optionalAmountSchema = z.coerce
    .number()
    .finite()
    .min(0, "Amount cannot be negative.")
    .nullable()
    .optional();

const optionalUsageSchema = z.coerce
    .number()
    .int()
    .positive("Usage limit must be a positive integer.")
    .nullable()
    .optional();

export const createCouponSchema = z
    .object({
        code: couponCodeSchema,
        description: z
            .string()
            .trim()
            .max(500, "Description cannot exceed 500 characters.")
            .optional(),
        discountType: discountTypeSchema,
        discountValue: discountValueSchema,
        minOrderAmount: optionalAmountSchema,
        maxDiscountAmount: optionalAmountSchema,
        usageLimit: optionalUsageSchema,
        usagePerUser: optionalUsageSchema,
        startsAt: z.coerce.date(),
        expiresAt: z.coerce.date(),
        isActive: z.boolean().optional().default(true),
    })
    .superRefine((data, context) => {
        if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
            context.addIssue({
                code: "custom",
                path: ["discountValue"],
                message: "Percentage discount cannot exceed 100%.",
            });
        }
        if (data.expiresAt <= data.startsAt) {
            context.addIssue({
                code: "custom",
                path: ["expiresAt"],
                message: "Expiry date must be later than the start date.",
            });
        }
        if (data.discountType === "FIXED" && data.maxDiscountAmount != null) {
            context.addIssue({
                code: "custom",
                path: ["maxDiscountAmount"],
                message:
                    "Maximum discount amount is only applicable to percentage coupons.",
            });
        }
    });

export const updateCouponSchema = z
    .object({
        code: couponCodeSchema.optional(),
        description: z
            .string()
            .trim()
            .max(500, "Description cannot exceed 500 characters.")
            .optional(),
        discountType: discountTypeSchema.optional(),
        discountValue: discountValueSchema.optional(),
        minOrderAmount: optionalAmountSchema,
        maxDiscountAmount: optionalAmountSchema,
        usageLimit: optionalUsageSchema,
        usagePerUser: optionalUsageSchema,
        startsAt: z.coerce.date().optional(),
        expiresAt: z.coerce.date().optional(),
        isActive: z.boolean().optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        "Provide at least one field to update.",
    )
    .superRefine((data, context) => {
        if (
            data.discountType === "PERCENTAGE" &&
            data.discountValue !== undefined &&
            data.discountValue > 100
        ) {
            context.addIssue({
                code: "custom",
                path: ["discountValue"],
                message: "Percentage discount cannot exceed 100%.",
            });
        }
        if (data.discountType === "FIXED" && data.maxDiscountAmount != null) {
            context.addIssue({
                code: "custom",
                path: ["maxDiscountAmount"],
                message:
                    "Maximum discount amount is only applicable to percentage coupons.",
            });
        }
        if (
            data.startsAt &&
            data.expiresAt &&
            data.expiresAt <= data.startsAt
        ) {
            context.addIssue({
                code: "custom",
                path: ["expiresAt"],
                message: "Expiry date must be later than the start date.",
            });
        }
    });

export type CreateCouponPayload = z.infer<typeof createCouponSchema>;
export type UpdateCouponPayload = z.infer<typeof updateCouponSchema>;
