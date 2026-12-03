import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanLimits,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { prepareHumanFootOffset } from "../../../../../packages/motions/src/posture/internal/prepareHumanFootOffset";
import { humanFootHeadingPitch } from "../../../../../packages/motions/src/posture/internal/humanFootHeadingPitch";

/**
 * `AutoMovieMotionHumanFoot` places a foot as a contact-stage modifier on its
 * leg: `plant` sets the bearing socket on a surface frame, `rock` raises the
 * heel over the ball (or the toes over the heel) and sets it flat again, and
 * `pivot` turns the planted foot about its ball or heel and holds the turn.
 *
 * On a trained m-average performer standing at the origin facing +Z, the act
 * entered on its standing base, with phases `lead` 0.3 s, `on` 1.2 s and `off`
 * 0.3 s, every window `[on, off]`:
 *
 * Scenarios:
 *
 * 1. `plant` on a world frame 12 cm ahead of and 8 cm above the left sole,
 *    turned 10°: at the window's middle the bearing socket (ankle plus the
 *    goal's rotation applied to the sole offset) lies on the frame's origin
 *    and the goal's rotation is the frame's; before `on` the leg is the
 *    base's, exactly; the right leg is the base's at every sample (channel
 *    isolation); the part's only contact is the left foot's `plant` on the
 *    ground over exactly `[on, off]` as shares.
 * 2. Mirror: a right plant on the frame mirrored across the sagittal plane
 *    puts the right ankle at the left ankle mirrored (x negated).
 * 3. `plant` refuses a target the straight leg cannot reach with `reach`
 *    (axis `target`), feasible up to the leg's rest length from hip to ankle.
 * 4. `rock` on the ball by 20°: the ankle is the base's at `on` and at `off`;
 *    at the window's middle (the default peak) the foot's pitch is 20° below
 *    the base's and its heading unchanged, while the ball socket keeps its
 *    floor point from `on`. On the heel by 10°, the pitch rises 10° and the
 *    heel socket keeps its point.
 * 5. `rock` refuses an angle beyond the ankle's plantar flexion (ball) or
 *    dorsiflexion (heel) with `parameter` (axis `angle`) and that range as
 *    the feasible maximum; the angle exactly at the range is accepted. It
 *    refuses an `until` before its `peak` (axis `until`).
 * 6. `pivot` on the ball by 30°: the heading turns outward by 30° at `off`
 *    (+ for the left foot, − for the right), by 15° at the window's middle
 *    (minimum-jerk progress is 1/2 there), and holds 30° to the act's end;
 *    the ball socket keeps its point from `on`.
 * 7. `pivot` refuses a yaw outside the hip's twist range with `parameter`
 *    (axis `yaw`) and that range feasible; the yaw at the range's maximum is
 *    accepted.
 * 8. Determinism: the same props twice give identical samples, read forward
 *    and backward.
 * 9. An outward pivot and a heel rise act on the foot together. The returning
 *    pivot keeps the falling rocker, and the ball remains fixed through both.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the placements, the sockets, the windows, the mirror, the refusals and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Composes each Foot part over the entered base through the public act and reads the act's leg goals, contacts and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is the target frame, the base's own leg goal turned by the requested angle about the held socket, or the joint range from the public Limits owner.
 */
export async function test_motions_authoring_foot(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lead", length: 0.3, still: true, event: false },
      { name: "on", length: 1.2, still: true },
      { name: "off", length: 0.3, still: true },
    ],
  });
  const on: number = phases.time("on");
  const off: number = phases.time("off");
  const middle: number = (on + off) / 2;
  const end: number = phases.end;
  const finalHold = end - (end - off) / 2;
  const base: ReadPosture = act(context, phases, []);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  const leg = (
    plan: ReadPosture,
    side: AutoMovieHumanSide,
    seconds: number,
  ): FootFrame => {
    const foot = feet.map(display(plan(seconds)))[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    return { point: foot.worldPosition, rotation: foot.worldRotation };
  };
  const offsetsFor = (side: AutoMovieHumanSide) => ({
    ball: prepareHumanFootOffset(body, side, "ball")(),
    heel: prepareHumanFootOffset(body, side, "heel")(),
    sole: prepareHumanFootOffset(body, side, "sole")(),
  });
  const offsets = { left: offsetsFor("left"), right: offsetsFor("right") };
  const socket = (
    goal: FootFrame,
    side: AutoMovieHumanSide,
    point: "ball" | "heel" | "sole",
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(
        goal.rotation!,
        offsets[side][point],
      ),
    );
  const samples: number[] = [];
  for (let t: number = 0; t <= end + 1e-12; t += 0.1) samples.push(t);

  // 1: plant on a world frame.
  const sole: IAutoMovieVector3 = socket(leg(base, "left", 0), "left", "sole");
  const turn: IAutoMovieQuaternion = yawTurn(10);
  const placed: IAutoMovieVector3 = {
    x: sole.x,
    y: sole.y + 0.08,
    z: sole.z + 0.12,
  };
  const plantProps = {
    phases,
    side: "left" as const,
    target: world(placed, turn),
    start: "on" as const,
    end: "off" as const,
  };
  const plantPart: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanFoot.plant(context, plantProps);
  const planted: ReadPosture = act(context, phases, [
    plantPart,
  ]);
  const held: FootFrame = leg(planted, "left", middle);
  TestValidator.predicate(
    "the planted sole bears on the frame's origin",
    // The leg goal is the placement itself: binary64 rounding only.
    vclose(socket(held, "left", "sole"), placed, 1e-9),
  );
  TestValidator.predicate(
    "the planted foot takes the frame's rotation",
    qclose(held.rotation!, turn, 1e-9),
  );
  TestValidator.predicate(
    "before the window the left leg is the base's",
    samples
      .filter((t) => t < on)
      .every(
        (t) =>
          JSON.stringify(leg(planted, "left", t)) ===
          JSON.stringify(leg(base, "left", t)),
      ),
  );
  TestValidator.predicate(
    "the right leg is never touched",
    samples.every(
      (t) =>
        JSON.stringify(leg(planted, "right", t)) ===
        JSON.stringify(leg(base, "right", t)),
    ),
  );
  TestValidator.predicate(
    "the part's contact is the left plant on the ground over the window",
    plantPart.contacts?.length === 1 &&
      plantPart.contacts[0]!.part === "leftFoot" &&
      plantPart.contacts[0]!.kind === "plant" &&
      plantPart.contacts[0]!.support.kind === "ground" &&
      plantPart.contacts[0]!.start === on / end &&
      plantPart.contacts[0]!.end === off / end,
  );

  // 2: mirror.
  const mirrored: ReadPosture = act(context, phases, [
    AutoMovieMotionHumanFoot.plant(context, {
      ...plantProps,
      side: "right",
      target: world({ ...placed, x: -placed.x }, yawTurn(-10)),
    }),
  ]);
  const right: IAutoMovieVector3 = leg(mirrored, "right", middle).point;
  TestValidator.predicate(
    "a mirrored right plant mirrors the left ankle",
    // The fixture body is bilaterally symmetric to its recorded precision.
    vclose(right, { ...held.point, x: -held.point.x }, 1e-6),
  );

  // 3: an unreachable plant.
  const legLength: number = AutoMovieEngineVector3.distance(
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
  );
  const far: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      act(context, phases, [
        AutoMovieMotionHumanFoot.plant(context, {
          ...plantProps,
          target: world({ x: sole.x, y: 0, z: sole.z + 2 }, turn),
        }),
      ]),
  );
  TestValidator.predicate(
    "an unreachable plant is refused by reach on target",
    far?.kind === "reach" &&
      far.axis === "target" &&
      far.feasible?.kind === "range" &&
      far.feasible.maximum === legLength,
  );

  // 4: rock on the ball and on the heel.
  for (const [point, angle, sign] of [
    ["ball", 20, -1],
    ["heel", 10, 1],
  ] as const) {
    const rocked: ReadPosture = act(context, phases, [
      AutoMovieMotionHumanFoot.rock(context, {
        phases,
        side: "left",
        point,
        angle,
        start: "on",
        end: "off",
      }),
    ]);
    const start: FootFrame = leg(base, "left", on);
    const before = humanFootHeadingPitch(start.rotation!);
    const peak: FootFrame = leg(rocked, "left", middle);
    const after = humanFootHeadingPitch(peak.rotation!);
    TestValidator.predicate(
      `a ${point} rock is flat at its window's ends`,
      vclose(leg(rocked, "left", on).point, start.point, 1e-9) &&
        vclose(
          leg(rocked, "left", off).point,
          leg(base, "left", off).point,
          1e-9,
        ),
    );
    TestValidator.predicate(
      `a ${point} rock turns the pitch by its angle at the peak`,
      // Angles in degrees through one quaternion round trip: 1e-6 degrees.
      nclose(after.pitch, before.pitch + sign * angle, 1e-6) &&
        nclose(after.heading, before.heading, 1e-6),
    );
    TestValidator.predicate(
      `a ${point} rock keeps its socket's floor point`,
      vclose(socket(peak, "left", point), socket(start, "left", point), 1e-9),
    );
  }

  // 5: rock refusals and the boundary.
  const ankle = AutoMovieMotionHumanLimits.of(context).joints.leftFoot!.flexion;
  const rockBy = (point: "ball" | "heel", angle: number) => () =>
    AutoMovieMotionHumanFoot.rock(context, {
      phases,
      side: "left",
      point,
      angle,
      start: "on",
      end: "off",
    });
  for (const [point, room] of [
    ["ball", -ankle.minimum],
    ["heel", ankle.maximum],
  ] as const) {
    const beyond: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      rockBy(point, room + 1e-6),
    );
    TestValidator.predicate(
      `a ${point} rock beyond the ankle's range is refused on angle`,
      beyond?.kind === "parameter" &&
        beyond.axis === "angle" &&
        beyond.feasible?.kind === "range" &&
        beyond.feasible.maximum === room,
    );
    TestValidator.predicate(
      `a ${point} rock exactly at the ankle's range is accepted`,
      captureRefusal(AutoMovieMotionHumanRefusal, rockBy(point, room)) === null,
    );
  }
  const disordered: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFoot.rock(context, {
        phases,
        side: "left",
        point: "ball",
        angle: 10,
        start: "lead",
        peak: "off",
        holdEnd: "on",
        end: "end",
      }),
  );
  TestValidator.predicate(
    "an until before the peak is refused on until",
    disordered?.kind === "parameter" && disordered.axis === "until",
  );

  // 6: pivot on the ball, mirrored by side.
  for (const [side, outward] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const pivoted: ReadPosture = act(context, phases, [
      AutoMovieMotionHumanFoot.pivot(context, {
        phases,
        side,
        point: "ball",
        yaw: 30,
        start: "on",
        end: "off",
      }),
    ]);
    const start: FootFrame = leg(base, side, on);
    const heading0: number = humanFootHeadingPitch(start.rotation!).heading;
    const heading = (t: number): number =>
      humanFootHeadingPitch(leg(pivoted, side, t).rotation!).heading;
    TestValidator.predicate(
      `a ${side} pivot turns outward by its yaw and holds it`,
      nclose(heading(off), heading0 + outward * 30, 1e-6) &&
        nclose(heading(finalHold), heading0 + outward * 30, 1e-6) &&
        nclose(heading(middle), heading0 + outward * 15, 1e-6),
    );
    TestValidator.predicate(
      `a ${side} pivot keeps the ball's floor point`,
      vclose(
        socket(leg(pivoted, side, off), side, "ball"),
        socket(start, side, "ball"),
        1e-9,
      ),
    );
  }

  // 7: pivot refusals and the boundary.
  const twist =
    AutoMovieMotionHumanLimits.of(context).joints.leftUpperLeg!.twist;
  const pivotBy = (yaw: number) => () =>
    AutoMovieMotionHumanFoot.pivot(context, {
      phases,
      side: "left",
      point: "ball",
      yaw,
      start: "on",
      end: "off",
    });
  const overTurned: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    pivotBy(twist.maximum + 1e-6),
  );
  TestValidator.predicate(
    "a pivot beyond the hip's twist is refused on yaw",
    overTurned?.kind === "parameter" &&
      overTurned.axis === "yaw" &&
      overTurned.feasible?.kind === "range" &&
      overTurned.feasible.minimum === twist.minimum &&
      overTurned.feasible.maximum === twist.maximum,
  );
  TestValidator.predicate(
    "a pivot exactly at the hip's twist is accepted",
    captureRefusal(AutoMovieMotionHumanRefusal, pivotBy(twist.maximum)) ===
      null,
  );

  // 8: determinism.
  const again: ReadPosture = act(context, phases, [
    AutoMovieMotionHumanFoot.plant(context, plantProps),
  ]);
  const forward: string[] = samples.map((t) =>
    JSON.stringify(planted(t)),
  );
  const backward: string[] = [];
  for (let i: number = samples.length - 1; i >= 0; --i)
    backward[i] = JSON.stringify(again(samples[i]!));
  TestValidator.equals("the same plant samples identically", backward, forward);

  // 9: the pivot and rocker write independent axes about the same socket.
  const gait = {
    phases,
    side: "left" as const,
    point: "ball" as const,
    start: "start" as const,
    end: "on" as const,
  };
  const swing: ReadPosture = act(context, phases, [
    AutoMovieMotionHumanFoot.pivot(context, { ...gait, yaw: 30 }),
    AutoMovieMotionHumanFoot.rock(context, {
      ...gait,
      angle: 20,
      peak: "on",
      end: "off",
    }),
    AutoMovieMotionHumanFoot.pivot(context, {
      ...gait,
      yaw: -30,
      start: "on",
      end: "off",
    }),
  ]);
  const start: FootFrame = leg(base, "left", 0);
  const angles: ReturnType<typeof humanFootHeadingPitch> =
    humanFootHeadingPitch(start.rotation!);
  const ball: IAutoMovieVector3 = socket(start, "left", "ball");
  for (const [second, yaw, pitch] of [
    [on, 30, -20],
    [middle, 15, -10],
    [off, 0, 0],
    [finalHold, 0, 0],
  ] as const) {
    const goal: FootFrame = leg(swing, "left", second);
    const direction: ReturnType<typeof humanFootHeadingPitch> =
      humanFootHeadingPitch(goal.rotation!);
    TestValidator.predicate(
      `the pivot and rock share their ball at ${second} s`,
      nclose(direction.heading, angles.heading + yaw, 1e-6) &&
        nclose(direction.pitch, angles.pitch + pitch, 1e-6) &&
        vclose(socket(goal, "left", "ball"), ball, 1e-9),
    );
  }
}

/**
 * Compose an act of parts over the entered base.
 *
 * @param context The occurrence's context.
 * @param phases The act's phases.
 * @param parts The parts.
 * @returns The act's plan.
 */
function act(
  context: IAutoMovieMotionHumanActionContext,
  phases: Parameters<typeof AutoMovieMotionHumanBase.entered>[1]["phases"],
  parts: IAutoMovieMotionHumanPreparedPart[],
): ReadPosture {
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  return (time) => read(time, [], undefined, context.entry.posture);
}

type ReadPosture = (time: number) => IAutoMovieMotionHumanPosture;

interface FootFrame {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

/**
 * A world frame target.
 *
 * @param position The origin, metres.
 * @param rotation The rotation.
 * @returns The frame target.
 */
function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation } };
}

/**
 * A turn about +Y.
 *
 * @param degrees Degrees, positive toward +X from +Z.
 * @returns The rotation.
 */
function yawTurn(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}
