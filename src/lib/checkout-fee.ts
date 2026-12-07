/**
 * Flat fee added to every order at checkout, in halalas (1 SAR = 100).
 * The price is displayed and added on the checkout page, and mirrored by
 * public.place_order() so the stored order total always includes it.
 */
export const CHECKOUT_FEE_CENTS = 2500;
export const CHECKOUT_FEE_LABEL = "Delivery fee";
