/** Every value from the browser is checked against these before use. */
import { z } from "zod";

export const cartLineSchema = z.object({
  key: z.string().max(800),
  itemId: z.string().min(1).max(60),
  optionIds: z.array(z.string().max(60)).max(30),
  quantity: z.number().int().min(1).max(50),
  instructions: z.string().max(200),
});

export const cartSchema = z.object({
  lines: z.array(cartLineSchema).max(40),
  promoCode: z.string().trim().max(30),
  fulfilment: z.enum(["DELIVERY", "PICKUP"]),
});

export const checkoutSchema = cartSchema
  .extend({
    idempotencyKey: z.uuid(),
    name: z.string().trim().min(2, "Enter your full name.").max(80),
    phone: z
      .string()
      .transform((value) => value.replace(/[\s()-]/g, ""))
      .pipe(z.string().regex(/^\+?\d{10,15}$/, "Enter a valid phone number, for example 0803 123 4567.")),
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
    address: z.string().trim().max(300),
    notes: z.string().trim().max(500),
    paymentMethod: z.enum(["PAYSTACK", "CASH"]),
    // The total the customer saw. If the menu changed, we ask them to look again.
    expectedTotalKobo: z.number().int().nonnegative(),
  })
  .refine((data) => data.lines.length > 0, { message: "Your cart is empty.", path: ["lines"] })
  .refine((data) => data.fulfilment === "PICKUP" || data.address.length >= 8, {
    message: "Enter your delivery address.",
    path: ["address"],
  });

export type CartInput = z.infer<typeof cartSchema>;
export type CartLine = z.infer<typeof cartLineSchema>;
export type CheckoutInput = z.input<typeof checkoutSchema>;
