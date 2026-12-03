/**
 * Small helpers shared by all features.
 */

/** "Rahim Uddin" -> "RU" */
export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

/** Case-insensitive search over several fields of an object. */
export function matches<T>(item: T, term: string, ...fields: (keyof T)[]): boolean {
  if (!term) return true;
  const t = term.toLowerCase();
  return fields.some((f) => String(item[f] ?? '').toLowerCase().includes(t));
}

/** Date -> 'yyyy-MM-dd' for <input type="date"> and API query params. */
export function toDateInput(d: Date | string | null | undefined): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (isNaN(date.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** Age in years from a date of birth. */
export function ageFrom(dob: string | Date | null | undefined): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

/** Map a numeric C# enum value to its name using a names array. */
export function enumName(names: readonly string[], value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' && isNaN(+value)) return value;
  return names[+value] ?? String(value);
}

/** Bangladesh mobile number pattern (11 digits starting with 01). */
export const BD_PHONE_PATTERN = /^01[3-9]\d{8}$/;
