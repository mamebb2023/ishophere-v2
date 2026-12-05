import type { TFunction } from "i18next";
import { z } from "zod";
import { isValidPhone } from "@/lib/phone";

type Translator = TFunction<"translation", undefined>;

export function emailField(t: Translator) {
  return z.string().trim().email(t("validation.email"));
}

export function nameField(t: Translator) {
  return z
    .string()
    .trim()
    .min(2, t("validation.nameMin"))
    .max(120, t("validation.nameMax"));
}

export function passwordField(t: Translator) {
  return z.string().min(6, t("validation.passwordMin"));
}

function confirmPasswordField(t: Translator) {
  return z.string().min(1, t("validation.confirmPassword"));
}

export function phoneField(t: Translator) {
  return z
    .string()
    .trim()
    .min(1, t("validation.phoneRequired"))
    .refine((value) => isValidPhone(value), t("validation.phoneInvalid"));
}

export function createSignInSchema(t: Translator) {
  return z.object({
    email: emailField(t),
    password: passwordField(t),
  });
}

export function createSignUpSchema(t: Translator) {
  return z
    .object({
      name: nameField(t),
      email: emailField(t),
      password: passwordField(t),
      confirmPassword: confirmPasswordField(t),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordsMismatch"),
      path: ["confirmPassword"],
    });
}

export function createPhoneSignInSchema(t: Translator) {
  return z.object({
    phone: phoneField(t),
    password: passwordField(t),
  });
}

export function createPhoneSignUpSchema(t: Translator) {
  return z
    .object({
      name: nameField(t),
      phone: phoneField(t),
      password: passwordField(t),
      confirmPassword: confirmPasswordField(t),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordsMismatch"),
      path: ["confirmPassword"],
    });
}
