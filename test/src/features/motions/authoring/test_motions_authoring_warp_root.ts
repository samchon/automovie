import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWarp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanWarp } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanWarp";
import { prepareStandPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { prepareHumanPlan } from "../../../../../packages/motions/src/compose/prepared/prepareHumanPlan";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** The authored root's forward speed along +Z, metres per second. */
const SPEED: number = 0.2;

/** The window: it opens at 0.5 s and lands at 1.5 s of a 2 s action. */
const FROM: number = 0.5;
const AT: number = 1.5;

/** The fixed target: its origin, world metres, and its heading, degrees. */
const GOAL: IAutoMovieVector3 = { x: 0.12, y: 0.03, z: 0.45 };
const HEADING: number = 30;

/** The right hand's authored world goal at the start, metres. */
const HAND: IAutoMovieVector3 = { x: -0.25, y: 1.1, z: 0.35 };

/**
 * A root warp carries the whole authored motion rigidly so the root, or a
 * named bone, lands on a target by an instant, bringing the displacement in
 * by the minimum-jerk share and following a moving target.
 *
 * The authored motion stands at rest and glides forward at 0.2 m/s with both
 * feet's goals planted and a right-hand goal riding the root; the warp opens
 * at 0.5 s and lands at 1.5 s of 2 s.
 *
 * Scenarios:
 *
 * 1. Displaced onto a world frame at (0.12, 0.03, 0.45) heading 30 degrees,
 *    the root lands on it exactly at 1.5 s, facing it; before 0.5 s nothing
 *    moves, and after 1.5 s the whole displacement holds on the authored path.
 * 2. Inside the window the root moves by the translation times
 *    10u³ − 15u⁴ + 6u⁵ at u = (t − 0.5) / 1, and the heading by the turn times
 *    the same share; a rotation rate of 2 completes the turn at 1.0 s.
 * 3. The left foot, planted at the same point as the window opens, stays; the
 *    right foot, lifted at the opening, and the hand go round the root by the
 *    turn and move with the root.
 * 4. A mask of x and z only, with no rotation, leaves the height and the
 *    heading authored; `face` turns the root to face the target's origin from
 *    the landing point.
 * 5. A target that is the authored root itself 0.3 m ahead is followed live:
 *    at each second in the window the displacement is the target read then
 *    less the landing, so the root at 1.5 s is the authored root at 1.5 s plus
 *    0.3 m.
 * 6. With `point` the head, the head lands on the target exactly at 1.5 s,
 *    the turn taken about the root.
 * 7. A skew warp over a path that halts at 1.0 s brings half the
 *    displacement in by 0.75 s, a quarter of the window, and the whole of it
 *    while halted; a scale warp doubles the forward travel to land 0.2 m ahead
 *    of the authored landing, and moves the untravelled x by the time share.
 * 8. A posture turned whole lands its world root on the target.
 * 9. Reading the seconds in another order gives the same postures.
 * 10. A landing instant not after the opening, a weight of 1.5 and a rotation
 *     rate of 0.5 are refused on `at`, `mask` and `mask.rotationRate`.
 * 11. The root's per-sample steps at 1/240 s over the whole action sum to the
 *     authored travel plus the displacement: the warp adds no drift.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the landing, the share, the plants, the mask, the live target, the point, the modes, the turned posture, order independence and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts of the warp over a synthetic gliding plan and reads their postures and the head's frame.
 * @evidence contracts/development/testing.md#independent-expectations Expected roots, headings and goals are the target, the minimum-jerk polynomial, the rigid turn about the root and the scale factor computed by hand from the authored path.
 */
export async function test_motions_authoring_warp_root(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: rest });
  const phases: IAutoMovieMotionHumanPhases<
    "lead" | "warp" | "hold" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lead", length: FROM, fixed: true },
      { name: "warp", length: AT - FROM, fixed: true },
      { name: "hold", length: 2 - AT, fixed: true },
    ],
  });
  function glide(seconds: number): IAutoMovieMotionHumanPosture {
    const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: SPEED * seconds };
    return {
      ...rest,
      root: AutoMovieEngineVector3.add(rest.root, ahead),
      limbs: {
        ...rest.limbs,
        rightLeg: {
          ...rest.limbs.rightLeg!,
          planted: seconds < FROM - 0.25,
        },
        rightArm: {
          point: AutoMovieEngineVector3.add(HAND, ahead),
          bend: AutoMovieEngineVector3.add(
            { x: -0.4, y: 1.0, z: 0.1 },
            ahead,
          ),
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    };
  }
  function plan(
    posture: (seconds: number) => IAutoMovieMotionHumanPosture,
    props: Omit<
      IAutoMovieMotionHumanWarp.IRoot<"lead" | "warp" | "hold" | "start" | "end">,
      "phases" | "start" | "time"
    >,
  ): Pick<IAutoMovieMotionHumanActionPlan, "posture"> {
    const base = prepareHumanPlan({
      end: phases.end, events: [], hands: ["right"], posture,
      contacts: posture(FROM).limbs.leftLeg?.planted
        ? [{ part: "leftFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } }]
        : [],
    });
    const owner = AutoMovieMotionHumanAuthoring.over(context, [base]);
    const part = AutoMovieMotionHumanWarp.root(owner, {
      phases, start: "warp", time: "hold", ...props,
    });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [part] });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const frames = motion.inputs.map(({ target, delay }) =>
      AutoMovieMotionHumanFrame.prepareSample(owner, { target, ...(delay === undefined ? {} : { delay }) }));
    return {
      posture(time) {
        const active = time === motion.end ? time * (1 - Number.EPSILON) : time;
        return read(active, frames.map((frame) => frame(active)), undefined, context.entry.posture);
      },
    };
  }
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: GOAL,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(HEADING),
    },
  };
  const translation: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    GOAL,
    glide(AT).root,
  );

  // 1. The landing, the untouched lead and the held displacement.
  const warped: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(glide, { target });
  TestValidator.predicate(
    "the root lands on the target facing it",
    vclose(warped.posture(AT).root, GOAL, 1e-12) &&
      nclose(warped.posture(AT).yaw, HEADING, 1e-9),
  );
  TestValidator.predicate(
    "nothing moves before the window opens",
    JSON.stringify(warped.posture(0.3)) === JSON.stringify(glide(0.3)),
  );
  TestValidator.predicate(
    "the whole displacement holds after the landing",
    vclose(
      warped.posture(1.8).root,
      AutoMovieEngineVector3.add(glide(1.8).root, translation),
      1e-12,
    ) && nclose(warped.posture(1.8).yaw, HEADING, 1e-9),
  );

  // 2. The minimum-jerk share, and a faster turn.
  const share = (t: number): number => {
    const u: number = Math.min(1, Math.max(0, (t - FROM) / (AT - FROM)));
    return u * u * u * (10 - 15 * u + 6 * u * u);
  };
  TestValidator.predicate(
    "the root and the heading come in by the minimum-jerk share",
    [0.6, 0.85, 1.0, 1.3].every(
      (t: number): boolean =>
        vclose(
          warped.posture(t).root,
          AutoMovieEngineVector3.add(
            glide(t).root,
            AutoMovieEngineVector3.scale(translation, share(t)),
          ),
          1e-12,
        ) && nclose(warped.posture(t).yaw, HEADING * share(t), 1e-9),
    ),
  );
  const quick: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(glide, {
    target,
    mask: { rotationRate: 2 },
  });
  TestValidator.predicate(
    "a rotation rate of 2 completes the turn halfway",
    nclose(quick.posture(1.0).yaw, HEADING, 1e-9) &&
      nclose(quick.posture(0.75).yaw, HEADING * share(1.0), 1e-9),
  );

  // 3. The plant that stays and the goals that ride.
  const t3: number = 1.2;
  const moved: IAutoMovieMotionHumanPosture = warped.posture(t3);
  const pivot: IAutoMovieVector3 = glide(t3).root;
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(HEADING * share(t3));
  const carried = (p: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(p, pivot),
        ),
      ),
      AutoMovieEngineVector3.scale(translation, share(t3)),
    );
  const authored: IAutoMovieMotionHumanPosture = glide(t3);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones(["leftFoot", "rightFoot", "rightHand", "head"]);
  const placed = demand.map(display(moved));
  const under = demand.map(display(authored));
  const left = AutoMovieEngineBoneIndex.leftFoot;
  const right = AutoMovieEngineBoneIndex.rightFoot;
  const hand = AutoMovieEngineBoneIndex.rightHand;
  TestValidator.predicate("the opening's plant stays",
    vclose(placed[left]!.worldPosition, under[left]!.worldPosition, 1e-3));
  TestValidator.predicate("the lifted foot and wrist follow the rigid displacement",
    vclose(placed[right]!.worldPosition, carried(under[right]!.worldPosition), 1e-3) &&
      vclose(placed[hand]!.worldPosition, carried(under[hand]!.worldPosition), 1e-3));
  const wristAxis = { x: 0, y: 0, z: 1 };
  TestValidator.predicate("the carried wrist turns with the root",
    vclose(AutoMovieEngineQuaternion.rotateVector(placed[hand]!.worldRotation, wristAxis),
      AutoMovieEngineQuaternion.rotateVector(turn, AutoMovieEngineQuaternion.rotateVector(under[hand]!.worldRotation, wristAxis)), 1e-3));

  // 4. The mask and the facing turn.
  const masked: IAutoMovieMotionHumanPosture = plan(glide, {
    target,
    mask: { translation: { x: 1, y: 0, z: 1 }, rotation: 0 },
  }).posture(AT);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(target.transform.rotation),
    translation,
  );
  TestValidator.predicate(
    "a mask of x and z without rotation keeps the height and the heading",
    vclose(
      masked.root,
      AutoMovieEngineVector3.add(
        glide(AT).root,
        AutoMovieEngineQuaternion.rotateVector(target.transform.rotation, {
          x: local.x,
          y: 0,
          z: local.z,
        }),
      ),
      1e-12,
    ) && masked.yaw === 0,
  );
  const faced: IAutoMovieMotionHumanPosture = plan(glide, {
    target,
    mask: { turn: "face" },
  }).posture(AT);
  TestValidator.predicate(
    "`face` turns the root toward the target's origin from the landing",
    nclose(
      faced.yaw,
      (Math.atan2(translation.x, translation.z) * 180) / Math.PI,
      1e-9,
    ) && vclose(faced.root, GOAL, 1e-12),
  );

  // 5. A live target: the authored root itself, 0.3 m ahead.
  const live: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(glide, {
    target: {
      type: "offset",
      of: { type: "root" },
      transform: {
        position: { x: 0, y: 0, z: 0.3 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      axes: "world",
    },
    mask: { rotation: 0 },
  });
  TestValidator.predicate(
    "a moving target is read at each second until the landing",
    [0.8, 1.2].every((t: number): boolean =>
      vclose(
        live.posture(t).root,
        AutoMovieEngineVector3.add(
          glide(t).root,
          AutoMovieEngineVector3.scale(
            {
              x: 0,
              y: 0,
              z: SPEED * t + 0.3 - SPEED * AT,
            },
            share(t),
          ),
        ),
        1e-12,
      ),
    ) &&
      vclose(
        live.posture(AT).root,
        AutoMovieEngineVector3.add(glide(AT).root, { x: 0, y: 0, z: 0.3 }),
        1e-12,
      ),
  );

  // 6. The head lands, the turn about the root.
  const loose = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...glide(seconds),
    limbs: {},
  });
  const headed: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(loose, {
    target,
    point: { type: "link", link: "head" },
  });
  const head = demand.map(display(headed.posture(AT)))[AutoMovieEngineBoneIndex.head]!;
  TestValidator.predicate(
    "the named bone lands on the target",
    vclose(head.worldPosition, GOAL, 1e-9) &&
      nclose(headed.posture(AT).yaw, HEADING, 1e-9),
  );

  // 7. Skew over a halting path, and scale.
  const halting = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...loose(seconds),
    root: AutoMovieEngineVector3.add(rest.root, {
      x: 0,
      y: 0,
      z: SPEED * Math.min(seconds, 1.0),
    }),
  });
  const skewed: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(halting, {
    target,
    mode: "skew",
    mask: { rotation: 0 },
  });
  const halted: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    GOAL,
    halting(AT).root,
  );
  TestValidator.predicate(
    "a skew warp gains its displacement only while the path moves",
    vclose(
      skewed.posture(0.75).root,
      AutoMovieEngineVector3.add(
        halting(0.75).root,
        AutoMovieEngineVector3.scale(halted, 0.5),
      ),
      1e-9,
    ) && vclose(skewed.posture(1.25).root, GOAL, 1e-9),
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    glide(AT).root,
    { x: 0.05, y: 0, z: SPEED * (AT - FROM) },
  );
  const scaled: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(loose, {
    target: {
      type: "world",
      transform: {
        position: ahead,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
    mode: "scale",
  });
  TestValidator.predicate(
    "a scale warp doubles the travel and moves the untravelled axis by time",
    [0.8, 1.2].every((t: number): boolean =>
      vclose(
        scaled.posture(t).root,
        {
          x: rest.root.x + 0.05 * share(t),
          y: rest.root.y,
          z: rest.root.z + SPEED * FROM + 2 * SPEED * (t - FROM),
        },
        1e-12,
      ),
    ) && vclose(scaled.posture(AT).root, ahead, 1e-12),
  );

  // 8. A posture turned whole.
  const about: IAutoMovieVector3 = { x: 0.1, y: 1.0, z: 0.2 };
  const tilt = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(35);
  const tumbling = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...loose(seconds),
    rotation: { about, turn: tilt },
  });
  const tumbled: IAutoMovieMotionHumanPosture = plan(tumbling, {
    target,
  }).posture(AT);
  const worldRoot = display(tumbled).root!.translation;
  TestValidator.predicate(
    "a posture turned whole lands its world root on the target",
    vclose(worldRoot, GOAL, 1e-9),
  );

  // 9. Sample order.
  const seconds: number[] = [0.2, 0.7, 1.1, 1.5, 1.9];
  const forward: string[] = seconds.map((t: number) =>
    JSON.stringify(plan(glide, { target }).posture(t)),
  );
  const shuffled: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(glide, { target });
  const backward: string[] = [...seconds]
    .reverse()
    .map((t: number) => JSON.stringify(shuffled.posture(t)))
    .reverse();
  TestValidator.equals("the postures do not depend on read order", backward, forward);

  // 11. No drift: the per-sample root steps over the whole action at 1/240 s
  // sum to the authored travel plus the displacement. The warp is a closed
  // form in time, so the sum telescopes; 1e-12 m bounds 480 steps' rounding.
  let warpedTravel: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let k: number = 0; k < 480; ++k) {
    warpedTravel = AutoMovieEngineVector3.add(
      warpedTravel,
      AutoMovieEngineVector3.subtract(
        warped.posture((k + 1) / 240).root,
        warped.posture(k / 240).root,
      ),
    );
  }
  TestValidator.predicate(
    "the per-sample root steps sum to the travel plus the displacement",
    vclose(
      warpedTravel,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(glide(2).root, glide(0).root),
        translation,
      ),
      1e-12,
    ),
  );

  // 10. Refusals.
  const refused = (axis: string, run: () => unknown): boolean =>
    captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axis;
  TestValidator.predicate(
    "a landing not after the opening, a weight above 1 and a slow turn are refused",
    refused("time", () =>
      AutoMovieMotionHumanWarp.root(context, {
        phases,
        target,
        start: "hold",
        time: "warp",
      }),
    ) &&
      refused("mask", () =>
        plan(glide, { target, mask: { translation: { x: 1.5, y: 1, z: 1 } } }),
      ) &&
      refused("mask.rotationRate", () =>
        plan(glide, { target, mask: { rotationRate: 0.5 } }),
      ),
  );
}
