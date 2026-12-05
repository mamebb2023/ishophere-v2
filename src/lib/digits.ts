const ARABIC_INDIC_DIGITS = /[\u0660-\u0669]/g;
const EXTENDED_ARABIC_INDIC_DIGITS = /[\u06f0-\u06f9]/g;

/**
 * Convert Arabic-Indic and extended Arabic-Indic digits to ASCII digits.
 * Numeric inputs, phone numbers, and prices always store Latin digits.
 */
export function toLatinDigits(value: string): string {
  return value
    .replace(ARABIC_INDIC_DIGITS, (digit) =>
      String(digit.charCodeAt(0) - 0x0660),
    )
    .replace(EXTENDED_ARABIC_INDIC_DIGITS, (digit) =>
      String(digit.charCodeAt(0) - 0x06f0),
    )
    .replace(/\u066b/g, ".")
    .replace(/[\u066c\u2019\u2018]/g, "");
}

/** Normalize a free-form numeric string before parsing it. */
export function normalizeNumericInput(value: string): string {
  return toLatinDigits(value).replace(/[^0-9.]/g, "");
}
