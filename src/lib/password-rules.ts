// Rules for a password a user picks. Supabase enforces the same minimum
// (Authentication -> Providers -> Email -> Minimum password length), so the
// two must change together. Pure, so it is unit-tested directly.
export const MIN_PASSWORD_LENGTH = 12;

export function checkNewPassword(current: string, next: string, confirm: string): string | null {
  if (next.length < MIN_PASSWORD_LENGTH) return `הסיסמה החדשה צריכה להיות באורך ${MIN_PASSWORD_LENGTH} תווים לפחות.`;
  if (next !== confirm) return "שתי הסיסמאות החדשות אינן זהות.";
  if (next === current) return "הסיסמה החדשה זהה לסיסמה הנוכחית.";
  return null;
}
