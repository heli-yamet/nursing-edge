import type { TimelineEntry } from "@/lib/learner-timeline";

export type TimelineKindTie = 0 | 1;

export type TimelineCursorKey = {
  at: string;
  tie: TimelineKindTie;
  id: string;
};

export function timelineKindTie(entry: TimelineEntry): TimelineKindTie {
  return entry.kind === "attempt" ? 0 : 1;
}

export function timelineStableId(entry: TimelineEntry): string {
  if (entry.kind === "attempt") {
    return entry.attempt_id;
  }
  return `${entry.session_id}:${entry.position}`;
}

export function timelineCursorKey(entry: TimelineEntry): TimelineCursorKey {
  return {
    at: entry.at,
    tie: timelineKindTie(entry),
    id: timelineStableId(entry),
  };
}

export function compareTimelineEntriesDesc(
  left: TimelineCursorKey,
  right: TimelineCursorKey,
): number {
  const byTime = right.at.localeCompare(left.at);
  if (byTime !== 0) {
    return byTime;
  }
  const byTie = right.tie - left.tie;
  if (byTie !== 0) {
    return byTie;
  }
  return right.id.localeCompare(left.id);
}

export function compareTimelineEntryDesc(
  left: TimelineEntry,
  right: TimelineEntry,
): number {
  return compareTimelineEntriesDesc(
    timelineCursorKey(left),
    timelineCursorKey(right),
  );
}

export function isTimelineKeyOlderThanCursor(
  key: TimelineCursorKey,
  cursor: TimelineCursorKey,
): boolean {
  return compareTimelineEntriesDesc(key, cursor) > 0;
}

export function encodeTimelineCursor(key: TimelineCursorKey): string {
  return Buffer.from(JSON.stringify(key), "utf8").toString("base64url");
}

export function decodeTimelineCursor(
  value: string | null | undefined,
): TimelineCursorKey | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(trimmed, "base64url").toString("utf8"),
    ) as TimelineCursorKey;
    if (
      typeof parsed.at !== "string" ||
      (parsed.tie !== 0 && parsed.tie !== 1) ||
      typeof parsed.id !== "string"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function mergeTimelineEntryKeysDesc(
  attemptKeys: readonly TimelineCursorKey[],
  skipKeys: readonly TimelineCursorKey[],
  cursor: TimelineCursorKey | null,
  limit: number,
): { keys: TimelineCursorKey[]; next_cursor: string | null } {
  let attemptIndex = 0;
  let skipIndex = 0;
  const merged: TimelineCursorKey[] = [];

  while (merged.length < limit + 1) {
    const nextAttempt = attemptKeys[attemptIndex] ?? null;
    const nextSkip = skipKeys[skipIndex] ?? null;

    if (!nextAttempt && !nextSkip) {
      break;
    }

    let pick: TimelineCursorKey;
    if (!nextAttempt) {
      pick = nextSkip!;
      skipIndex += 1;
    } else if (!nextSkip) {
      pick = nextAttempt;
      attemptIndex += 1;
    } else if (compareTimelineEntriesDesc(nextAttempt, nextSkip) <= 0) {
      pick = nextAttempt;
      attemptIndex += 1;
    } else {
      pick = nextSkip;
      skipIndex += 1;
    }

    if (cursor && !isTimelineKeyOlderThanCursor(pick, cursor)) {
      continue;
    }

    merged.push(pick);
  }

  const page = merged.slice(0, limit);
  const next =
    merged.length > limit && page.length > 0
      ? encodeTimelineCursor(page[page.length - 1]!)
      : null;
  return { keys: page, next_cursor: next };
}