import { z } from "zod";
import { HttpError } from "../utils/errors";
import { isCalendarDate } from "../utils/time";

const uuid = (label: string) => z.string().uuid(`${label} must be a UUID`);

export const registerDeviceSchema = z.object({
  deviceIdentifier: uuid("deviceIdentifier"),
  deviceName: z.string().trim().min(1).max(80).optional(),
});

export const updateDeviceSchema = z
  .object({
    roomId: uuid("roomId").nullable().optional(),
    deviceName: z.string().trim().min(1, "Device name is required").max(80).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => value.roomId !== undefined || value.deviceName !== undefined || value.isActive !== undefined, {
    message: "No changes provided",
  });

export const menuWriteSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(280).nullable().optional(),
  isAvailable: z.boolean().optional(),
  displayOrder: z.number().int().min(-1000).max(1000).optional(),
});

export const menuUpdateSchema = menuWriteSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "No changes provided" });

const orderLineSchema = z.object({
  menuItemId: uuid("menuItemId"),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(20, "Quantity cannot exceed 20"),
});

export const createOrderSchema = z.object({
  items: z
    .array(orderLineSchema)
    .min(1, "Choose at least one beverage")
    .max(15, "An order can contain at most 15 beverages")
    .superRefine((items, context) => {
      const ids = new Set(items.map((item) => item.menuItemId));
      if (ids.size !== items.length) {
        context.addIssue({ code: "custom", message: "Each beverage can appear only once" });
      }
    }),
});

export const idempotencySchema = z.string().uuid("Idempotency-Key must be a UUID");

export const statusSchema = z.object({
  status: z.enum(["new", "preparing", "delivered", "cancelled"]),
});

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required").max(200),
});

export const listOrdersSchema = z.object({
  roomId: uuid("roomId").optional(),
  status: z.enum(["new", "preparing", "delivered", "cancelled"]).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .refine(isCalendarDate, "Date is not a real calendar day")
    .optional(),
  pending: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export function parseBody<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(400, "VALIDATION_ERROR", result.error.issues[0]?.message ?? "Invalid request");
  }
  return result.data;
}
