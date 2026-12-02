import {
  calibrationQuestionIds,
  calibrationVersionIdsFor,
  getActiveCalibrationBlueprint,
} from "@/lib/calibration-blueprint";
import {
  planCalibrationAssignment,
  trainEntryView,
  readCalibrationState,
  type TrainEntryView,
} from "@/lib/calibration-entry";
import {
  findAttemptsByLearner,
  questions,
  questionVersions,
} from "@/lib/learner-collections";
import type {
  CalibrationBlueprint,
  Question,
  QuestionVersion,
  Session,
} from "@/lib/learner-types";
import type { TrainSupply } from "@/lib/train-options";
import {
  lastAttemptByQuestion,
  trainCandidates,
  trainSupply,
  type TrainCandidate,
} from "@/lib/train-selection";
import {
  startBaselineSession,
  type StartBaselineResult,
} from "@/lib/calibration-session";
import { readLearnerAccess } from "@/lib/learner-access";
import { trainBarredVersionIds } from "@/lib/train-role";
import {
  createMongoBaselineStore,
  createMongoSessionStore,
} from "@/lib/mongo-session-store";
import {
  startTrainSession,
  type TrainPool,
  type StartSessionResult,
} from "@/lib/train-session";

export type TrainSetupData = {
  view: TrainEntryView;
  supply: TrainSupply;
};

type TrainContent = {
  published: QuestionVersion[];
  blueprint: CalibrationBlueprint | null;
  candidates: TrainCandidate[];
};

async function readTrainContent(): Promise<TrainContent> {
  const [published, questionRows, blueprint, trainBarred, calibrationIds] =
    await Promise.all([
      (await questionVersions())
        .find({ publication_status: "PUBLISHED" }, { projection: { _id: 0 } })
        .toArray(),
      (await questions()).find({}, { projection: { _id: 0 } }).toArray(),
      getActiveCalibrationBlueprint(),
      trainBarredVersionIds(),
      calibrationQuestionIds(),
    ]);
  const questionMap = new Map<string, Question>(
    questionRows.map((question) => [question.question_id, question]),
  );
  const reserved = calibrationVersionIdsFor(published, calibrationIds);
  for (const question_version_id of blueprint?.question_version_ids ?? []) {
    reserved.add(question_version_id);
  }
  return {
    published,
    blueprint,
    candidates: trainCandidates(
      published,
      questionMap,
      reserved,
      trainBarred,
    ),
  };
}

export async function loadTrainSetup(
  learnerId: string,
): Promise<TrainSetupData> {
  const [content, calibrationState] = await Promise.all([
    readTrainContent(),
    readCalibrationState(learnerId),
  ]);
  const versionMap = new Map<string, QuestionVersion>(
    content.published.map((version) => [version.question_version_id, version]),
  );

  return {
    view: trainEntryView({
      calibrationState,
      baselineAvailable: planCalibrationAssignment(content.blueprint, versionMap)
        .ok,
    }),
    supply: trainSupply(content.candidates),
  };
}

export async function loadTrainPool(learnerId: string): Promise<TrainPool> {
  const [content, attempts, allVersions] = await Promise.all([
    readTrainContent(),
    findAttemptsByLearner(learnerId),
    (await questionVersions())
      .find({}, { projection: { _id: 0, question_version_id: 1, question_id: 1 } })
      .toArray(),
  ]);
  const versionToQuestion = new Map<string, string>(
    allVersions.map((version) => [version.question_version_id, version.question_id]),
  );
  return {
    candidates: content.candidates,
    lastAttemptedAt: lastAttemptByQuestion(attempts, versionToQuestion),
  };
}

export async function readActiveSession(learnerId: string): Promise<Session | null> {
  return (await createMongoSessionStore()).findActive(learnerId);
}

export async function startLearnerBaselineSession(
  learnerId: string,
): Promise<StartBaselineResult> {
  return startBaselineSession({
    learnerId,
    store: await createMongoBaselineStore(),
    hasAccess: () => readLearnerAccess(learnerId),
    loadPlan: async () => {
      const content = await readTrainContent();
      const versionMap = new Map<string, QuestionVersion>(
        content.published.map((version) => [version.question_version_id, version]),
      );
      return {
        blueprint: content.blueprint,
        assignment: planCalibrationAssignment(content.blueprint, versionMap),
      };
    },
  });
}

export async function startLearnerTrainSession(input: {
  learnerId: string;
  scope: unknown;
  size: unknown;
}): Promise<StartSessionResult> {
  return startTrainSession({
    learnerId: input.learnerId,
    scope: input.scope,
    size: input.size,
    store: await createMongoSessionStore(),
    hasAccess: () => readLearnerAccess(input.learnerId),
    loadPool: () => loadTrainPool(input.learnerId),
  });
}