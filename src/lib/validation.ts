import { z } from "zod";
const httpsUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (!value) return true;
    try {
      const u = new URL(value);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "Use a valid HTTPS URL without credentials.");
export const companySchema = z.object({
  legal_name: z.string().trim().min(1, "Enter a legal company name.").max(200),
  registration_number: z
    .string()
    .trim()
    .min(1, "Enter a registration number.")
    .max(100),
  registration_jurisdiction: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Use a two-letter country code, for example CY."),
  registered_address: z
    .string()
    .trim()
    .min(1, "Enter the registered address.")
    .max(2000),
  registered_activities: z
    .string()
    .trim()
    .min(1, "Describe the registered activities.")
    .max(10000),
  website_url: httpsUrl,
  shop_url: httpsUrl,
  contact_email: z.union([z.literal(""), z.email().max(254)]),
});
export const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});
export const inviteSchema = z.object({
  email: z.email().max(254),
  role: z.enum(["admin", "user"]),
});
export function safeNext(value: string | null, fallback = "/dashboard") {
  return value?.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !/[\x00-\x1F\x7F]/.test(value)
    ? value
    : fallback;
}
export function databaseMessage(error: { code?: string; message?: string }) {
  if (error.code === "23505")
    return "A company with this registration number already exists in that jurisdiction.";
  if (error.code === "40001")
    return "This record changed while you were editing. Reload the page and try again.";
  if (error.code === "42501")
    return "Your account does not have permission for this action.";
  if (error.code === "P0002") return "This record is no longer available.";
  if (
    error.code === "22023" &&
    error.message === "Keep at least one active administrator"
  )
    return error.message;
  return "We could not save the change. Check the fields and try again.";
}
