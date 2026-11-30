import type { ReviewOutlook } from "@/lib/review-outlook";
import type { SerializedOutlook } from "@/lib/learner-portal";

export function outlookFromSerialized(serialized: SerializedOutlook): ReviewOutlook {
  return {
    due_now: serialized.due_now,
    next_due_at: serialized.next_due_at ? new Date(serialized.next_due_at) : null,
    near_expiry: serialized.near_expiry,
    expired: serialized.expired,
  };
}