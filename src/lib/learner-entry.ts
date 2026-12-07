import { learnerAcceptedCurrentLegalDocuments } from "@/lib/legal-documents";

export type LearnerEntryStep = "welcome" | "home";

export type LearnerEntryPath = "/home";

export function learnerNeedsWelcome(learner: {
  terms_accepted_at: Date | null;
  orientation_completed_at: Date | null;
  legal_documents_version?: string | null;
}): boolean {
  return !learnerAcceptedCurrentLegalDocuments(learner);
}

export function learnerEntryStep(learner: {
  terms_accepted_at: Date | null;
  orientation_completed_at: Date | null;
  legal_documents_version?: string | null;
}): LearnerEntryStep {
  return learnerNeedsWelcome(learner) ? "welcome" : "home";
}

export function entryDestination(value: string | undefined): LearnerEntryPath {
  if (value === "/home") {
    return value;
  }
  return "/home";
}

export function learnerEntryPath(learner: {
  terms_accepted_at: Date | null;
  orientation_completed_at: Date | null;
  legal_documents_version?: string | null;
}): LearnerEntryPath {
  return "/home";
}

/** Primary Train action label on Home when no active session and Review is not due. */
export const HOME_START_SESSION_LABEL = "Start Session";