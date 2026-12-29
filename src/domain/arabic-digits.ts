const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;
const AYAH_END_OPEN = "﴿";
const AYAH_END_CLOSE = "﴾";

export function toArabicDigits(value: number): string {
  return String(value)
    .split("")
    .map((digit) => ARABIC_DIGITS[Number(digit)])
    .join("");
}

export function ayahEndMarker(ayahNumber: number): string {
  return `${AYAH_END_OPEN}${toArabicDigits(ayahNumber)}${AYAH_END_CLOSE}`;
}
