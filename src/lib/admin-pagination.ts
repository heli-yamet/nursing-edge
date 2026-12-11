export const DEFAULT_ADMIN_LIST_LIMIT = 50;
export const MAX_ADMIN_LIST_LIMIT = 100;

export function clampAdminListLimit(raw: string | null): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_ADMIN_LIST_LIMIT;
  }
  return Math.min(parsed, MAX_ADMIN_LIST_LIMIT);
}

export function encodeAdminCursor<T extends object>(key: T): string {
  return Buffer.from(JSON.stringify(key), "utf8").toString("base64url");
}

export function decodeAdminCursor<T extends object>(
  value: string | null | undefined,
  isKey: (value: unknown) => value is T,
): T | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(trimmed, "base64url").toString("utf8"),
    ) as unknown;
    if (!isKey(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}