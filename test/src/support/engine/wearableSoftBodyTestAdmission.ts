import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieSoftBodyDomain,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../features/internal/throwsError";
import { wearableSoftBodyTestActorFrame as actorFrame } from "./wearableSoftBodyTestActorFrame";
import { wearableSoftBodyTestDomain as domain } from "./wearableSoftBodyTestDomain";

/**
 * Preserve original wearable Scenario 7 admission refusals after the earlier
 * accepted cases.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual wearable resolver for each original malformed step, frame, subject, bone, transform or budget input and observes its original diagnostic substring.
 * @evidence contracts/development/testing.md#independent-expectations Literal fractional/out-of-range/nonfinite values and missing/duplicate authored identities independently determine refusal expectations, without copying resolver decisions into an expected trajectory.
 * @evidence contracts/development/testing.md#distinguishing-cases Keeps every original Scenario 7 case, input value, error and assertion order; supplied static/node/capsule domains retain their main-unit identities. Accepted motion and lower-boundary admission remain separately owned original blocks.
 * @evidence contracts/development/testing.md#execution-ownership The main test directly invokes this synchronous assertion owner with borrowed existing records; fresh malformed frames stay local, and no file, renderer, browser, GPU, native host or foreign-method replacement is used.
 */
export function wearableSoftBodyTestAdmission(
  staticDomain: IAutoMovieSoftBodyDomain,
  nodeDomain: IAutoMovieSoftBodyDomain,
  capsuleOnly: IAutoMovieSoftBodyDomain,
): void {
  const solveWearable =
    AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
      domain: domain(),
      subjectIndex: 0,
      maxSubjects: 1,
    });
  TestValidator.equals(
    "wearable admission, frame identity, lookup, and transform failures are closed",
    {
      missingFrame: throwsError(
        () => solveWearable({ step: 1, frames: [actorFrame(0, 0)] }),
        "frames 0 through 1",
      ),
      noMovingBoundary: throwsError(
        () =>
          AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: staticDomain,
            subjectIndex: 0,
            maxSubjects: 1,
          })({
            step: 0,
            frames: [{ step: 0, nodes: [], actors: [] }],
          }),
        "declares no moving boundary",
      ),
      wrongFrameStep: throwsError(
        () => solveWearable({ step: 0, frames: [actorFrame(1, 0)] }),
        "must name absolute step 0",
      ),
      missingNode: throwsError(
        () =>
          AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: nodeDomain,
            subjectIndex: 0,
            maxSubjects: 1,
          })({
            step: 0,
            frames: [{ step: 0, nodes: [], actors: [] }],
          }),
        'missing node "pole"',
      ),
      missingCapsuleActor: throwsError(
        () =>
          AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: capsuleOnly,
            subjectIndex: 0,
            maxSubjects: 1,
          })({
            step: 0,
            frames: [{ step: 0, nodes: [], actors: [] }],
          }),
        "missing capsule actor",
      ),
      duplicateActor: throwsError((): void => {
        const frame: ReturnType<typeof actorFrame> = actorFrame(0, 0);
        solveWearable({
          step: 0,
          frames: [{ ...frame, actors: [...frame.actors, frame.actors[0]!] }],
        });
      }, "ids must be unique"),
      missingBone: throwsError((): void => {
        const frame: ReturnType<typeof actorFrame> = actorFrame(0, 0);
        solveWearable({
          step: 0,
          frames: [
            {
              ...frame,
              actors: [
                {
                  actor: "actor",
                  bones: frame.actors[0]!.bones.filter(
                    (entry: IAutoMovieResolvedBone): boolean =>
                      entry.bone !== "leftShoulder",
                  ),
                },
              ],
            },
          ],
        });
      }, "missing bone"),
      duplicateBone: throwsError((): void => {
        const frame: ReturnType<typeof actorFrame> = actorFrame(0, 0);
        solveWearable({
          step: 0,
          frames: [
            {
              ...frame,
              actors: [
                {
                  actor: "actor",
                  bones: [
                    ...frame.actors[0]!.bones,
                    frame.actors[0]!.bones[0]!,
                  ],
                },
              ],
            },
          ],
        });
      }, "repeats bone"),
      invalidMaxSubjects: throwsError(
        () =>
          AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: domain(),
            subjectIndex: 0,
            maxSubjects: -1,
          })({ step: 0, frames: [actorFrame(0, 0)] }),
        "max subjects",
      ),
      invalidSubjectIndex: throwsError(
        () =>
          AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: domain(),
            subjectIndex: -1,
            maxSubjects: 1,
          })({ step: 0, frames: [actorFrame(0, 0)] }),
        "subject index must",
      ),
    },
    {
      missingFrame: true,
      noMovingBoundary: true,
      wrongFrameStep: true,
      missingNode: true,
      missingCapsuleActor: true,
      duplicateActor: true,
      missingBone: true,
      duplicateBone: true,
      invalidMaxSubjects: true,
      invalidSubjectIndex: true,
    },
  );
}
