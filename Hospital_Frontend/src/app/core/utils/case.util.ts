/**
 * The backend uses Newtonsoft.Json with camelCase naming for typed objects,
 * but Dapper `dynamic` rows are serialized as dictionaries, whose keys keep the
 * original SQL column casing (PascalCase). To give the frontend ONE consistent
 * shape, every API response is normalized to camelCase using the exact same
 * algorithm as Newtonsoft's `CamelCaseNamingStrategy`.
 *
 *   PatientId  -> patientId
 *   NID        -> nid
 *   NIDNumber  -> nidNumber
 */
export function toCamelCase(s: string): string {
  if (!s || !isUpper(s[0])) return s;
  const chars = s.split('');
  for (let i = 0; i < chars.length; i++) {
    if (i === 1 && !isUpper(chars[i])) break;
    const hasNext = i + 1 < chars.length;
    if (i > 0 && hasNext && isLower(chars[i + 1])) {
      break;
    }
    if (i > 0 && hasNext && chars[i + 1] === ' ') {
      chars[i] = chars[i].toLowerCase();
      break;
    }
    chars[i] = chars[i].toLowerCase();
  }
  return chars.join('');
}

function isUpper(c: string): boolean {
  return c !== c.toLowerCase() && c === c.toUpperCase();
}

function isLower(c: string): boolean {
  return c !== c.toUpperCase() && c === c.toLowerCase();
}

/** Recursively converts all object keys to camelCase. */
export function camelizeKeys<T = unknown>(value: unknown): T {
  if (Array.isArray(value)) {
    return value.map((v) => camelizeKeys(v)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Blob) && !(value instanceof ArrayBuffer)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[toCamelCase(k)] = camelizeKeys(v);
    }
    return out as T;
  }
  return value as T;
}
