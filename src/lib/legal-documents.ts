export const CURRENT_LEGAL_DOCUMENTS_VERSION =
  process.env.LEGAL_DOCUMENTS_VERSION?.trim() || "2026-12-07";

export const TERMS_OF_USE_PATH = "/terms-of-use";
export const PRIVACY_NOTICE_PATH = "/privacy-notice";

export function learnerAcceptedCurrentLegalDocuments(learner: {
  terms_accepted_at: Date | null;
  orientation_completed_at: Date | null;
  legal_documents_version?: string | null;
}): boolean {
  if (!learner.terms_accepted_at || !learner.orientation_completed_at) {
    return false;
  }
  return learner.legal_documents_version === CURRENT_LEGAL_DOCUMENTS_VERSION;
}