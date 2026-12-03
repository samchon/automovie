import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Hold displayed sole points on a grade through the native walk's rockers.
 *
 * Scenarios:
 *
 * 1. A walk enters on a level apron and crosses a ten-degree ramp. Its
 *    declared heel and toe plants hold, and both flat soles finish on the
 *    grade. Measure and placement share the landings' clock and terrain is
 *    never queried while sampling the prepared tracks.
 * 2. A terrain callback returning level ground preserves the ordinary walk.
 * 3. Ground friction below the grade's tangent refuses the footprint.
 */
export async function test_motions_authoring_step_locomote_ground(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    speed: 0.85,
    path: [{ x: 0, y: 0, z: 1.5 }],
  };
  const ramp: number = 0.25;
  const angle: number = (10 * Math.PI) / 180;
  const slope: number = Math.tan(angle);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const normal: IAutoMovieVector3 = { x: 0, y: Math.cos(angle), z: -Math.sin(angle) };
  const height = (z: number): number => Math.max(0, z - ramp) * slope;
  let reads: number = 0;
  const ground: IAutoMovieMotionGround = {
    height(_x, z) {
      ++reads;
      return height(z);
    },
    sample(_x, z) {
      ++reads;
      return { height: height(z), normal: z <= ramp ? up : normal };
    },
  };
  const request: IAutoMovieMotionHumanStep.IMeasureLocomote = { ...route, ground };
  const measured: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, request);
  assert.ok(measured.success, measured.success ? undefined : measured.reason);
  const planned: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, request);
  assert.ok(nclose(planned.end, measured.duration));
  const slopeMotion: IAutoMovieMotionHumanPrepared = place(context, planned);
  const afterPreparation: number = reads;
  const sloped: (t: number) => IAutoMovieResolvedBones = prepareBones(context, slopeMotion);
  for (const footfall of measured.footfalls) {
    assert.ok(nclose(footfall.point.y, height(footfall.point.z)));
    assert.ok(slopeMotion.events.some(({ name, time }) =>
      name.startsWith(`${footfall.side}HeelStrike`) && nclose(time, footfall.time),
    ));
  }
  const end: IAutoMovieResolvedBones = sloped(slopeMotion.end);
  for (const side of ["left", "right"] as const) {
    const foot = end[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, up), normal, 1e-3));
  }
  for (const contact of slopeMotion.contacts) {
    if (contact.part !== "leftFoot" && contact.part !== "rightFoot") continue;
    if (contact.socket !== "heel" && contact.socket !== "toe") continue;
    const side: "Left" | "Right" = contact.part === "leftFoot" ? "Left" : "Right";
    const socket = body.surfaces.sockets[`${contact.socket}${side}`];
    const locate = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket);
    const index: number = AutoMovieEngineBoneIndex[socket.bone];
    const first: IAutoMovieVector3 = locate(sloped(contact.start * slopeMotion.end)[index]!);
    const middle: IAutoMovieVector3 = locate(sloped((contact.start + contact.end) * slopeMotion.end / 2)[index]!);
    assert.ok(Math.abs(middle.y - height(middle.z)) <= AutoMovieEngineFilmTolerance.SITE,
      `${contact.part} ${contact.socket} leaves the ground at its plant midpoint`);
    assert.ok(vclose(first, middle, AutoMovieEngineFilmTolerance.SLIP),
      `${contact.part} ${contact.socket} slides during its plant`);
  }
  assert.equal(reads, afterPreparation);

  const flat: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, route);
  const level: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, { ...route, ground: { height: () => 0 } });
  assert.ok(nclose(flat.end, level.end));
  const before: (t: number) => IAutoMovieResolvedBones = prepareBones(context, place(context, flat));
  const after: (t: number) => IAutoMovieResolvedBones = prepareBones(context, place(context, level));
  for (const t of [flat.end, 0, flat.end / 2]) {
    const a: IAutoMovieResolvedBones = before(t);
    const b: IAutoMovieResolvedBones = after(t);
    for (const bone of ["hips", "leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      assert.ok(vclose(a[index]!.worldPosition, b[index]!.worldPosition, AutoMovieEngineFilmTolerance.REFINEMENT));
    }
  }
  const slick: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, {
      ...route,
      ground: { ...ground, friction: () => slope / 2 },
    });
  assert.ok(!slick.success && slick.kind === "affordance" && slick.axis === "ground");
}

function place(
  context: IAutoMovieMotionHumanActionContext,
  planned: IAutoMovieMotionHumanStep.IPreparedLocomotion,
): IAutoMovieMotionHumanPrepared {
  const phases: IAutoMovieMotionHumanPhases<"walk" | "hold"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "walk", length: planned.end, fixed: true },
        { name: "hold", length: 0.2, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: planned.place({ phases, start: "start", end: "hold" }),
    parts: [],
  });
}

function prepareBones(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
): (t: number) => IAutoMovieResolvedBones {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  return (t: number): IAutoMovieResolvedBones =>
    body.poseResolution.resolveMap(display(read(t, [], undefined, entry.posture)));
}
