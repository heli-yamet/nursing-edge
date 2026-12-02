import { LEARNER_TOPICS, type LearnerTopicId } from "@/lib/learner-topics";

export const TRAIN_SIZES = [10, 25, 50] as const;
export type TrainSize = (typeof TRAIN_SIZES)[number];
export const DEFAULT_TRAIN_SIZE: TrainSize = 10;

export const ALL_TOPICS = "all-topics";
export type TrainScope = typeof ALL_TOPICS | LearnerTopicId;

export type TrainSupply = Record<TrainScope, number>;

export const INSUFFICIENT_SUPPLY_MESSAGE =
  "This topic does not currently have enough approved questions for that session size.";

export const TOPIC_IDS: ReadonlySet<string> = new Set(
  LEARNER_TOPICS.map((topic) => topic.topic_id),
);

export function isTrainScope(value: unknown): value is TrainScope {
  return (
    typeof value === "string" && (value === ALL_TOPICS || TOPIC_IDS.has(value))
  );
}

export function isTrainSize(value: unknown): value is TrainSize {
  return TRAIN_SIZES.some((size) => size === value);
}

export function trainScopeLabel(scope: string): string {
  if (scope === ALL_TOPICS) {
    return "All Topics";
  }
  return LEARNER_TOPICS.find((topic) => topic.topic_id === scope)?.name ?? scope;
}

export function sizeIsAvailable(supply: number, size: TrainSize): boolean {
  return supply >= size;
}