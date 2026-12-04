import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanPlan } from "../../../../../packages/motions/src/compose/prepared/prepareHumanPlan";
import { HumanPerception } from "../../../../../packages/motions/src/law/internal/HumanPerception";
import {
  prepareHumanAimTarget,
} from "../../../../../packages/motions/src/internal/human-performance-aim/prepareHumanAimTarget";
import {
  prepareHumanAimPerformer,
} from "../../../../../packages/motions/src/internal/human-performance-aim/prepareHumanAimPerformer";
import {
  prepareHumanPerformanceBones,
} from "../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import { HumanPerformanceState } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceState";
import { preparePoseBones } from "../../../../../packages/motions/src/posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/prepareResolveHumanPosture";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { testAffordance } from "../../internal/fixtures/testAffordance";

/**
 * `HumanPerformanceAim.prepareOwn` builds a performer's aiming frame, and `prepareAim`
 * places a target: a world point, a point in the performer's frame or in
 * statures, no target at all on a virtual opponent's line, a prop's point, the
 * performer's own region, or another person's region where they were a reaction
 * time earlier.
 *
 * Scenarios, for the standing man aiming from (10, 0, 0) facing yaw 90, `+X`:
 *
 * 1. The frame's lines are the thigh's middle, the chest and the chin, and its
 *    range is the arm's length.
 * 2. A world point is itself, facing back along the heading unless it names a
 *    normal.
 * 3. A performer point (0.5 left, 1 up, 2 forward) is at (12, 1, -0.5), facing
 *    back; one stated in statures is scaled by the stature.
 * 4. An unspecified target lies on the middle line an arm's length ahead. An
 *    explicit low line and range replace those defaults.
 * 5. A cup's rim at (0, 0.1, 0) on the cup at (1, 0, 0) is at (1, 0.1, 0) facing
 *    up.
 * 6. The performer's own region is placed on their own bones; another person's on
 *    that person's bones a reaction time earlier.
 * 7. An unknown prop, a point missing from an existing prop, and an unknown person
 *    each produce the specified refusal axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names world, performer, stature, virtual line, prop, and body-region targets plus the three refused references.
 * @evidence contracts/development/testing.md#behavioral-verification Builds an aiming frame from the standing fixture and calls the aim owner for each target kind. It compares literal positions and normals and checks the refusal axes for an unknown prop, its missing named point, and an unknown person.
 * @evidence contracts/development/testing.md#independent-expectations At yaw 90, local (0.5, 1, 2) from X 10 yields (12, 1, -0.5) with normal -X. The cup at (1, 0, 0) puts its rim at (1, 0.1, 0) with upward normal. For the other actor translating at 1 m/s, perception shifts the chin's X coordinate by one reaction interval in metres.
 */
export async function test_motions_perform_aim(): Promise<void> {
  const cup = AutoMovieMotionHumanObject.prop(
    "cup",
    { affordances: [testAffordance("rim", "socket", { x: 0, y: 0.1, z: 0 })] },
    { at: { x: 1, y: 0, z: 0 }, yaw: 0 },
  );
  const { state, context } = await standingPerformanceState([cup]);
  const actor = state.performers[0]!;
  const body = actor.body;
  const m = body.measure;
  const other = new HumanPerformanceState({
    seed: "aim",
    performers: [
      actor,
      { ...actor, subject: "other", at: { x: 3, y: 0, z: 0 } },
    ],
    composition: AutoMovieMotionHumanChain.subject("other").play({
      name: "translate",
      params: {},
      template(context: IAutoMovieMotionHumanActionContext) {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "travel", length: 1, fixed: true, event: false }],
        });
        const entry = context.entry.posture;
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: prepareHumanPlan({
            end: phases.end,
            events: [],
            contacts: [],
            posture: (t) => ({
              ...entry,
              root: { ...entry.root, x: entry.root.x + t },
            }),
          }),
          parts: [],
        });
      },
    }).node,
  });
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    root: { x: 10, y: 0.9, z: 0 },
    yaw: 90,
  };
  function prepareBones(requested?: readonly AutoMovieHumanoidBone[]) {
    const resolve = prepareResolveHumanPosture(body, requested);
    const bones = preparePoseBones(body, requested);
    return (at: IAutoMovieMotionHumanPosture) => bones(resolve(at).pose);
  }
  const frame: IAutoMovieMotionHumanPerformanceAim.IOwn =
    prepareHumanAimPerformer(body, prepareBones);

  // 1. The frame.
  TestValidator.predicate(
    "the aiming frame",
    near1(frame.heights.low, m.hipHeight - m.thigh / 2) &&
      near1(frame.heights.middle, m.chestHeight) &&
      near1(frame.heights.high, (m.neckHeight + m.headHeight) / 2) &&
      near1(frame.range, m.upperArm + m.forearm + m.hand) &&
      frame.subject === undefined &&
      prepareHumanAimPerformer(body, prepareBones, "actor").subject ===
        "actor",
  );
  function aim(target: Parameters<typeof prepareHumanAimTarget>[1]) {
    return prepareHumanAimTarget(state, target, frame)(0.5, posture);
  }

  // 2. World points.
  const world = aim({
    kind: "point",
    frame: "world",
    at: { x: 1, y: 2, z: 3 },
  });
  TestValidator.predicate(
    "a world point",
    near(world.point, { x: 1, y: 2, z: 3 }) &&
      near(world.normal, { x: -1, y: 0, z: 0 }) &&
      near(
        aim({
          kind: "point",
          frame: "world",
          at: { x: 1, y: 2, z: 3 },
          normal: { x: 0, y: 2, z: 0 },
        }).normal,
        { x: 0, y: 1, z: 0 },
      ),
  );

  // 3. Performer points.
  const ahead = aim({
    kind: "point",
    frame: "performer",
    at: { x: 0.5, y: 1, z: 2 },
  });
  const tall = aim({
    kind: "point",
    frame: "stature",
    at: { x: 0, y: 0.5, z: 1 },
    normal: { x: 0, y: 0, z: 1 },
  });
  TestValidator.predicate(
    "points in the performer's frame",
    near(ahead.point, { x: 12, y: 1, z: -0.5 }) &&
      near(ahead.normal, { x: -1, y: 0, z: 0 }) &&
      near(tall.point, { x: 10 + m.stature, y: 0.5 * m.stature, z: 0 }) &&
      near(tall.normal, { x: 1, y: 0, z: 0 }),
  );

  // 4. No target.
  const none = aim({ kind: "none" });
  const low = aim({ kind: "none", line: "low", range: 2 });
  TestValidator.predicate(
    "a virtual opponent's line",
    near(none.point, { x: 10 + frame.range, y: frame.heights.middle, z: 0 }) &&
      near(none.normal, { x: -1, y: 0, z: 0 }) &&
      near(low.point, { x: 12, y: frame.heights.low, z: 0 }),
  );

  // 5. A prop's point.
  const rim = aim({ kind: "prop", subject: "cup", point: "rim" });
  TestValidator.predicate(
    "a prop's point",
    near(rim.point, { x: 1, y: 0.1, z: 0 }) &&
      near(rim.normal, { x: 0, y: 1, z: 0 }),
  );

  // 6. Regions.
  const surface = body.surfaces.regions.chin!;
  const own = aim({ kind: "self", region: "chin" });
  const place =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      surface,
    );
  const bone: number = AutoMovieEngineBoneIndex[surface.bone];
  const mine = place(prepareBones([surface.bone])(posture)[bone]!);
  const theirs = prepareHumanAimTarget(
    other,
    { kind: "person", subject: "other", region: "chin" },
    frame,
  )(0.5, posture);
  const otherBones = prepareHumanPerformanceBones(other, "other", [
    surface.bone,
  ]);
  const earlier = place(otherBones(0.5 - HumanPerception.REACTION)[bone]!);
  const unshifted = place(otherBones(0.5)[bone]!);
  const selfNamed = prepareHumanAimTarget(
    other,
    { kind: "person", subject: "actor", region: "chin" },
    { ...frame, subject: "actor" },
  )(0.5, posture);
  TestValidator.predicate(
    "regions on bodies",
    near(own.point, mine.point) &&
      near(own.normal, mine.normal) &&
      near(theirs.point, earlier.point) &&
      near(theirs.normal, earlier.normal) &&
      near1(unshifted.point.x - theirs.point.x, HumanPerception.REACTION) &&
      near(selfNamed.point, mine.point),
  );

  // 7. Refusals.
  TestValidator.predicate(
    "refused targets",
    refused(
      () => aim({ kind: "prop", subject: "mug", point: "rim" }),
      "prop",
    ) &&
      refused(
        () => aim({ kind: "prop", subject: "cup", point: "lid" }),
        "target",
      ) &&
      refused(
        () => aim({ kind: "person", subject: "ghost", region: "chin" }),
        "performer",
      ),
  );
}

/**
 * How far an aimed point or normal may stand from its closed form: products and
 * sums of metre values and a stature, far above their rounding.
 */
const AIM: number = 1e-12;

/** Whether a length is the expected one. */
function near1(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= AIM;
}

/** Whether two points agree within the aim bound. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return near1(a.x, b.x) && near1(a.y, b.y) && near1(a.z, b.z);
}

/** Whether a task refuses on the axis. */
function refused(task: () => unknown, axis: string): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
  }
}
