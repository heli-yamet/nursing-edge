export const CURRENT_RULE_SET_VERSION = "5.1";

export type Confidence = "UNSURE" | "SURE" | "CONFIDENT";

export type SixState =
  | "CORRECT_UNSURE"
  | "CORRECT_SURE"
  | "CORRECT_CONFIDENT"
  | "INCORRECT_UNSURE"
  | "INCORRECT_SURE"
  | "INCORRECT_CONFIDENT";

export type EntitlementSource = "SHOPIFY" | "MANUAL_GRANT";
export type EntitlementStatus = "ACTIVE" | "REVOKED" | "EXPIRED";
export type AccessPhase = "pending" | "awaiting";

export type QuestionStatus = "ACTIVE" | "PAUSED" | "RETIRED";
export type QuestionFormat = "MCQ" | "SATA";
export type PublicationStatus = "STAGED" | "PUBLISHED";
export type SourceTrack = "CCRN" | "NCLEX";
export type ImportLineOutcome = "PASSED" | "FAILED" | "UNCHANGED";

export type SessionType = "TRAIN" | "REVIEW" | "CALIBRATION";
export type SessionState = "ACTIVE" | "COMPLETED" | "ENDED";

export type SessionDraft = {
  position: number;
  question_version_id: string;
  selected_option_ids: string[];
  confidence: Confidence | null;
};

export type ReviewStage = "REPAIR" | "CONFIRMATION";
export type ReviewCycleState =
  | "ACTIVE"
  | "COMPLETE"
  | "EXPIRED"
  | "PAUSED"
  | "CLOSED";

export type AnswerOption = {
  option_id: string;
  displayed_option: string;
  option_text: string;
  is_correct: boolean;
  authored_role: string;
  patient_specific_option_analysis: string;
};

export type QuestionRationales = {
  clinical_key_justification: string;
  learner_core_rationale: string;
  focused_clinical_contrast: string;
  transfer_rule: string;
  next_reassessment_application: string;
  clinical_source_anchors: string;
};

export type ReviewTeaching = {
  reasoning_target: string;
  primary_interview_prompt: string;
  expected_reasoning_commitment: string;
  concise_teaching_response: string;
  optional_second_prompt: string;
  the_trap: string;
  why_it_wins: string;
  carry_it_forward: string;
  reasoning_diagnostic_tag: string;
  reasoning_map_question_version_record: string;
};

export type ReviewAssignmentKind = "owner" | "alternate" | "support";

/** Due clinical owner not placed in a saved Review session. */
export type ReviewDeferredOwner = {
  cycle_id: string;
  question_id: string;
  stage: ReviewStage;
  due_at: Date;
  reason: "assignment_cap" | "no_publishable_version" | "deduped_question";
};

export type AssignedVersion = {
  position: number;
  question_id: string;
  question_version_id: string;
  /** Set on Review assignments. Train and Calibration leave it unset. */
  review_kind?: ReviewAssignmentKind;
  /** Clinical cycle this assignment serves. */
  cycle_id?: string;
  /** Question that owns the cycle. The served question when this row is the owner. */
  owner_question_id?: string;
};

export type Learner = {
  learner_id: string;
  email: string;
  password_hash: string;
  first_name: string;
  email_verified: boolean;
  terms_accepted_at: Date | null;
  orientation_completed_at: Date | null;
  legal_documents_version: string | null;
  created_at: Date;
};

export type LearnerCode = {
  email: string;
  code: string;
  last_generated: Date;
  last_tried: Date | null;
};

export type Entitlement = {
  entitlement_id: string;
  learner_id: string | null;
  source: EntitlementSource;
  status: EntitlementStatus;
  shopify_customer_id: string | null;
  shopify_subscription_id: string | null;
  email_hint: string | null;
  paid_through_at: Date | null;
  revoked_at: Date | null;
  created_at: Date;
  updated_at: Date;
  access_phase?: AccessPhase | null;
  request_name?: string | null;
  request_context?: string | null;
  approve_token_hash?: string | null;
  reject_token_hash?: string | null;
  action_token_expires_at?: Date | null;
};

export type AccessGrantOutcome = "GRANTED" | "REJECTED";

export type AccessGrantAuditEvent =
  | "MANUAL_GRANT"
  | "REQUEST_SUBMITTED"
  | "REQUEST_APPROVED"
  | "REQUEST_REJECTED";

export type AccessGrantAudit = {
  audit_id: string;
  actor_admin_id: string | null;
  email: string;
  occurred_at: Date;
  outcome: AccessGrantOutcome;
  reason: string | null;
  entitlement_id: string | null;
  invitation_sent?: boolean | null;
  event?: AccessGrantAuditEvent | null;
  request_name?: string | null;
  request_context?: string | null;
};

export type Question = {
  question_id: string;
  topic_id: string;
  status: QuestionStatus;
  source_system: string;
  source_topic: string;
  track: SourceTrack;
  selected_number: number;
  original_source_q: string;
  workbook_row: string;
};

export type QuestionVersion = {
  question_version_id: string;
  question_id: string;
  format: QuestionFormat;
  stem: string;
  options: AnswerOption[];
  correct_option_ids: string[];
  displayed_correct_answer: string;
  commit_prompt: string;
  source_rating: string;
  rationales: QuestionRationales;
  review_teaching: ReviewTeaching;
  learner_core_rationale: string;
  content_fingerprint: string;
  publication_status: PublicationStatus;
  active: boolean;
  valid: boolean;
  complete: boolean;
};

export type Session = {
  session_id: string;
  learner_id: string;
  type: SessionType;
  scope: string;
  size: number;
  state: SessionState;
  assigned_versions: AssignedVersion[];
  created_at: Date;
  rule_set_version: string;
  order_seed?: string;
  draft?: SessionDraft | null;
  held_position?: number | null;
  /** Physiology supports the learner continued past. These are not attempts. */
  skipped_positions?: number[];
  /** Clinical owners due at session start but not assigned (cap, dedupe, or version). */
  review_deferred_owners?: ReviewDeferredOwner[];
};

export type Attempt = {
  attempt_id: string;
  learner_id: string;
  session_id: string;
  position: number;
  question_id: string;
  question_version_id: string;
  selected_option_ids: string[];
  confidence: Confidence;
  correct: boolean;
  six_state: SixState;
  sequence: number;
  committed_at: Date;
  rule_set_version: string;
};

export type Exposure = {
  exposure_id: string;
  learner_id: string;
  question_version_id: string;
  session_id: string;
  first_seen_at: Date;
};

export type ReviewCycle = {
  cycle_id: string;
  learner_id: string;
  question_id: string;
  stage: ReviewStage;
  state: ReviewCycleState;
  due_at: Date;
  active_window_expires_at: Date;
  paused_duration_ms: number;
  paused_at?: Date | null;
  triggering_attempt_id: string;
  triggering_six_state: SixState;
  closure_reason: string | null;
  rule_set_version: string;
};

export type ReviewTransition = {
  transition_id: string;
  cycle_id: string;
  attempt_id: string;
  from_stage: ReviewStage | null;
  to_stage: ReviewStage | null;
  occurred_at: Date;
  reason: string;
};

export type ImportBatch = {
  batch_id: string;
  created_at: Date;
  source: string;
  line_count: number;
  passed_count: number;
  failed_count: number;
  unchanged_count: number;
};

export type ImportLine = {
  line_id: string;
  batch_id: string;
  question_id: string;
  question_version_id: string;
  workbook_row: string;
  outcome: ImportLineOutcome;
  errors: string[];
};

export type PublishLineOutcome = "PUBLISHED" | "REJECTED";
export type PauseLineOutcome = "PAUSED" | "RESUMED" | "REJECTED";
export type DeleteLineOutcome = "DELETED" | "REJECTED";

export type PublishAudit = {
  audit_id: string;
  actor_admin_id: string;
  occurred_at: Date;
  question_version_ids: string[];
  outcome: PublishLineOutcome;
  reason: string | null;
};

export type PauseAudit = {
  audit_id: string;
  actor_admin_id: string;
  occurred_at: Date;
  question_version_ids: string[];
  outcome: PauseLineOutcome;
  reason: string | null;
};

export type DeleteAudit = {
  audit_id: string;
  actor_admin_id: string;
  occurred_at: Date;
  question_version_ids: string[];
  outcome: DeleteLineOutcome;
  reason: string | null;
};

export type ExportAuditOutcome = "EXPORTED" | "REJECTED";

/** Operator download of one learner's records. The file is keyed on learner_id. */
export type ExportAudit = {
  audit_id: string;
  actor_admin_id: string;
  learner_id: string;
  occurred_at: Date;
  outcome: ExportAuditOutcome;
  reason: string | null;
};

export type ImportedQuestionSummary = {
  question_id: string;
  question_version_id: string;
  workbook_row: string;
  format: QuestionFormat;
  publication_status: PublicationStatus;
  active: boolean;
};

export type CalibrationState =
  | "NOT_CHOSEN"
  | "STARTED"
  | "COMPLETED"
  | "DECLINED";

export type Calibration = {
  calibration_id: string;
  learner_id: string;
  state: Exclude<CalibrationState, "NOT_CHOSEN">;
  blueprint_id: string | null;
  blueprint_version: string | null;
  assigned_versions: AssignedVersion[];
  started_at: Date | null;
  completed_at: Date | null;
  declined_at: Date | null;
  created_at: Date;
};

export type CalibrationBlueprint = {
  blueprint_id: string;
  name: string;
  version: string;
  question_version_ids: string[];
  active: boolean;
  actor_admin_id: string | null;
  created_at: Date;
};

/** A version that arrived through "Upload as Calibration", whether or not a blueprint was saved. */
export type CalibrationUpload = {
  question_version_id: string;
  question_id: string;
  batch_id: string;
  marked_at: Date;
};
