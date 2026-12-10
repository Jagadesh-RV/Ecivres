import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export type RegisterFormData = z.infer<typeof registerSchema>;

export const profileSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters."),
  lastName: z.string().min(2, "Last name must be at least 2 characters."),
  businessName: z.string().optional(),
  description: z.string().optional(),
  phone: z.string().min(10, "Phone number must be at least 10 digits."),
  address: z.string().optional(),
});

export type ProfileFormData = z.infer<typeof profileSchema>;

export const OTHER_CATEGORY_VALUE = "__other__";

export function normalizeCategoryList<T = { id: string; name: string }>(payload: any): T[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export function buildServicePayload(data: {
  name: string;
  description?: string;
  price: number;
  duration: number;
  categoryId: string;
  customCategoryName?: string;
}) {
  const isOther = data.categoryId === OTHER_CATEGORY_VALUE;
  const basePayload = {
    name: data.name,
    description: data.description,
    price: data.price,
    duration: data.duration,
  };

  if (isOther) {
    return {
      ...basePayload,
      customCategoryName: (data.customCategoryName || "").trim(),
    };
  }

  return {
    ...basePayload,
    categoryId: data.categoryId,
  };
}

export const serviceSchema = z
  .object({
    name: z.string().min(3, "Service name must be at least 3 characters."),
    description: z.string().min(10, "Description must be at least 10 characters."),
    price: z.coerce.number().min(0, "Price must be a positive number."),
    duration: z.coerce.number().min(15, "Duration must be at least 15 minutes."),
    categoryId: z.string().min(1, "Category is required."),
    customCategoryName: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.categoryId === OTHER_CATEGORY_VALUE) {
      const trimmed = (data.customCategoryName || "").trim();
      if (trimmed.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a new category name (at least 2 characters).",
          path: ["customCategoryName"],
        });
      } else if (trimmed.length > 80) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Category name must be 80 characters or fewer.",
          path: ["customCategoryName"],
        });
      }
    }
  });

export type ServiceFormData = z.infer<typeof serviceSchema>;
