import { z } from "zod";
import { cents, currencies } from "./portal";
const short = z.string().trim().min(1).max(100);
const country = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/);
export const transaction = z
  .object({
    reference: short,
    date: z.iso
      .date()
      .refine(
        (d) => d <= new Date().toISOString().slice(0, 10),
        "Use a past or current date.",
      ),
    seller_country: country,
    seller_registration: short,
    buyer_country: country,
    buyer_registration: short,
    category: z.string().trim().min(1).max(120),
    currency: z.enum(currencies),
    amount: z.string().transform(cents).pipe(z.number().positive()),
  })
  .strict();
