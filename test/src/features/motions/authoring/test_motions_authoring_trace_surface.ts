import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrace } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrace";
import { HumanTracePath } from "../../../../../packages/motions/src/compose/internal/HumanTracePath";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** A pen-down stroke, a lift of 6 mm over its middle, and a pen-down stroke. */
const LIFTED: IAutoMovieVector3[] = [
  { x: 0.08, y: 0, z: 0 },
  { x: 0.04, y: 0, z: 0 },
  { x: 0, y: 0.006, z: 0 },
  { x: -0.04, y: 0, z: 0 },
  { x: -0.08, y: 0, z: 0 },
];

/** The hand's rate limits the path is timed under (the defaults' values). */
const LIMIT = { velocity: 1.5, acceleration: 16.1 } as const;

/**
 * A path with a pen lift rests at every pen transition, so each pen-down
 * stretch stays on its surface and the lift never carries the hand through
 * it; the surface stretches are the timing's pieces whose points all lie on
 * the surface.
 *
 * Scenarios, on a standing performer facing +Z and a level frame ahead of the
 * right shoulder at chest height, with two pen-down strokes 4 cm long either
 * side of a 6 mm lift:
 *
 * 1. Over a 1 s window, the index fingertip's height above the frame at 400
 *    evenly spaced seconds never falls below the surface by more than the
 *    `contact.touch` micrometre.
 * 2. The timed path has two surface stretches, the first from the start and
 *    the last to the end, with the lift between them; the path's height is
 *    exactly 0 at every sampled second inside them and positive somewhere
 *    between them.
 * 3. A path with no lift is one surface stretch over its whole timing.
 * 4. The same path traced on a desk's top as a slab contact opens two `bear`
 *    windows of no load: the first from the window's opening to the first
 *    stretch's end, the second from the last stretch's start to the window's
 *    close, each stretch's seconds stretched uniformly over the window.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the surface bound, the stretches and the unlifted path.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part through a performer's phases and reads the fingertip goal across the window; times the path through the private solver to read its stretches.
 * @evidence contracts/development/testing.md#independent-expectations A curve through points of no height between rests has no height, so a pen-down stretch reads exactly 0; the surface is the frame's XZ plane, so the fingertip's height is its offset from the frame's origin along +Y.
 */
export async function test_motions_authoring_trace_surface(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "write", length: 1, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  const origin: IAutoMovieVector3 = { x: -0.15, y: 0.75 * body.measure.stature, z: 0.35 };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const primitive: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanTrace.along(context, {
    phases,
    effector: { type: "hand", side: "right", surface: "indexTip" },
    path: { type: "polyline", points: LIFTED },
    frame,
    from: "write",
    to: "after",
  }).primitives[0]!;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const before: IAutoMovieMotionHumanPrimitive.Reader = (): IAutoMovieMotionHumanPosture => entry;
  primitive.prepare?.(before);
  const from: number = phases.at("write");
  const to: number = phases.at("after");
  let lowest: number = Infinity;
  for (let k: number = 0; k <= 400; ++k) {
    const goal: IAutoMovieHumanLimbGoal = primitive.write(
      entry,
      from + ((to - from) * k) / 400,
      before,
    ).limbs.rightArm!;
    const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(goal.rotation!, goal.contact!),
    );
    lowest = Math.min(lowest, tip.y - origin.y);
  }
  TestValidator.predicate(
    `a lifted path never dips below the surface: lowest ${(lowest * 1000).toFixed(4)} mm`,
    lowest >= -1e-6,
  );

  const timed: HumanTracePath.ITimed = HumanTracePath.time(LIFTED, LIMIT, 1e-6);
  const [first, last] = timed.surfaces;
  const inside = (seconds: number): boolean =>
    timed.surfaces.some((s) => s.from <= seconds && seconds <= s.to);
  let flat: boolean = true;
  let lifted: number = 0;
  for (let k: number = 0; k <= 400; ++k) {
    const seconds: number = (timed.duration * k) / 400;
    const y: number = timed.at(seconds).y;
    if (inside(seconds)) flat &&= y === 0;
    else lifted = Math.max(lifted, y);
  }
  TestValidator.predicate(
    "two surface stretches at the ends, flat inside, the lift between them",
    timed.surfaces.length === 2 &&
      first!.from === 0 &&
      last!.to === timed.duration &&
      first!.to < last!.from &&
      flat &&
      lifted > 0,
  );

  const level: HumanTracePath.ITimed = HumanTracePath.time(
    LIFTED.map((p) => ({ ...p, y: 0 })),
    LIMIT,
    1e-6,
  );
  TestValidator.predicate(
    "a path with no lift is one surface stretch",
    level.surfaces.length === 1 &&
      level.surfaces[0]!.from === 0 &&
      level.surfaces[0]!.to === level.duration,
  );

  // The same path on a desk's top, held as a slab: one window per stretch.
  const desk: IAutoMovieMotionHumanProp = {
    subject: "desk",
    frame: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { props: [desk] });
  const onDesk: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (name: string): IAutoMovieMotionHumanPropReader => ({
      ...base.prop(name),
      site: (): IAutoMovieRigidTransform => desk.frame,
    }),
  };
  const windows: readonly IAutoMovieMotionHumanContactWindow[] =
    AutoMovieMotionHumanTrace.along(onDesk, {
      phases,
      effector: { type: "hand", side: "right", surface: "indexTip" },
      path: { type: "polyline", points: LIFTED },
      frame: { type: "site", entity: "desk", site: "top" },
      contact: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      from: "write",
      to: "after",
    }).primitives[0]!.contacts ?? [];
  const share = (seconds: number): number =>
    (from + (to - from) * (seconds / timed.duration)) / phases.duration;
  TestValidator.predicate(
    "the contact windows are exactly the surface stretches",
    windows.length === 2 &&
      windows.every((w) => w.kind === "bear" && w.load === 0) &&
      windows[0]!.from === from / phases.duration &&
      nclose(windows[0]!.to, share(first!.to)) &&
      nclose(windows[1]!.from, share(last!.from)) &&
      windows[1]!.to === to / phases.duration,
  );
}
