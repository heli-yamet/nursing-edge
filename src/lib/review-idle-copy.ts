import { formatReviewDue, type ReviewOutlook } from "@/lib/review-outlook";

export type ReviewIdleCopy = {
  body: string;
  showOutlook: boolean;
};

export function reviewIdleCopy(
  hasReviewHistory: boolean,
  outlook: ReviewOutlook,
): ReviewIdleCopy {
  if (!hasReviewHistory) {
    return {
      body: "No review items yet. Complete a practice session to begin building your review.",
      showOutlook: false,
    };
  }
  if (outlook.due_now > 0) {
    const count = outlook.due_now;
    return {
      body:
        count === 1
          ? "A review item is due, but it could not be loaded right now. Try again shortly, or check Home for your review schedule."
          : `${count} review items are due, but they could not be loaded right now. Try again shortly, or check Home for your review schedule.`,
      showOutlook: true,
    };
  }
  if (outlook.next_due_at !== null) {
    return {
      body: `Nothing is due right now. Your next review is scheduled for ${formatReviewDue(outlook.next_due_at)}.`,
      showOutlook: true,
    };
  }
  if (outlook.expired > 0) {
    return {
      body: "Nothing is due right now. Your saved Review history is below.",
      showOutlook: true,
    };
  }
  return {
    body: "Nothing is due right now. Your saved Review schedule is below.",
    showOutlook: true,
  };
}