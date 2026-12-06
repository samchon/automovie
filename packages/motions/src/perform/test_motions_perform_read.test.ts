import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Read an idle performer's display and refuse unknown subjects on sampling.
 *
 * Scenarios:
 *
 * 1. Translating the performer by two metres translates the displayed head
 *    and right grip by two metres along X without turning them.
 * 2. An idle performer has no segments or overlays.
 * 3. Missing performer and prop readers report their own alternatives.
 */
export async function test_motions_perform_read(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const display: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "read",
      performers: [
        {
          subject: "origin",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "actor",
          body,
          at: { x: 2, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: { type: "sequence", parts: [] },
    },
  );
  const originBones = display.bones("origin");
  const actorBones = display.bones("actor");
  const grip = AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" });
  const t: number = 0;
  const origin: IAutoMovieResolvedBones = originBones(t);
  const actor: IAutoMovieResolvedBones = actorBones(t);
  const originHead = origin[AutoMovieEngineBoneIndex.head]!;
  const actorHead = actor[AutoMovieEngineBoneIndex.head]!;
  const originGrip: IAutoMovieRigidTransform = grip(origin);
  const actorGrip: IAutoMovieRigidTransform = grip(actor);
  TestValidator.predicate(
    "head follows the stage translation",
    vclose(actorHead.worldPosition, shifted(originHead.worldPosition), 1e-6) &&
      qclose(actorHead.worldRotation, originHead.worldRotation, 1e-6),
  );
  TestValidator.predicate(
    "right grip follows the stage translation",
    vclose(actorGrip.position, shifted(originGrip.position), 1e-6) &&
      qclose(actorGrip.rotation, originGrip.rotation, 1e-6),
  );
  TestValidator.equals("idle segments", display.segments("actor"), []);
  TestValidator.equals("idle overlays", display.overlays("actor"), []);

  const unknownPerson = display.pose("ghost");
  const unknownProp = display.prop("cup");
  const person: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => unknownPerson(t),
  );
  const prop: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => unknownProp(t),
  );
  TestValidator.equals(
    "unknown performer",
    [person?.kind, person?.axis, person?.value, person?.feasible],
    [
      "participant",
      "performer",
      "ghost",
      {
        kind: "alternatives",
        values: ["origin", "actor"],
      },
    ],
  );
  TestValidator.equals(
    "unknown prop",
    [prop?.kind, prop?.axis, prop?.value, prop?.feasible],
    ["affordance", "prop", "cup", { kind: "alternatives", values: [] }],
  );
}

/** Apply the authored stage translation. */
function shifted(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { ...point, x: point.x + 2 };
}
