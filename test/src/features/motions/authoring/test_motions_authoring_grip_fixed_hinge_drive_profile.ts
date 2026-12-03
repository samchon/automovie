import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGrip, AutoMovieMotionHumanRefusal } from "@automovie/motions";
import assert from "node:assert/strict";

import { prepareReadPreparedScalar } from "../../../../../packages/motions/src/perform/internal/readPreparedScalar";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { GripGeometryFixture } from "./internal/GripGeometryFixture";

/**
 * Drive a fixed cupboard handle through a profiled swing from a partly open hinge.
 *
 * Scenarios:
 *
 * 1. The stroke starts after the grip closes and ends before release. The
 *    prop and wrist replay the quintic and hold their final angle.
 * 2. A stroke past the hinge's stop, one before contact, a damped stroke and
 *    the same handle on a portable prop are refused on their owning axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the joint's entering travel, contact clock, held angle and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Grip.drive on a stored body and a fixed, single-joint fixture and displays its output with the prepared evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Computes the joint displacement with the minimum-jerk polynomial and rotates the entering held wrist about the fixed hinge with planar trigonometry.
 */
export async function test_motions_authoring_grip_fixed_hinge_drive_profile(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entered = motionActionContext(body, {}, { offset: 2 });
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(entered.entry.pose)[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const base: number = 4;
  const prop: IAutoMovieMotionHumanProp = cupboard(shoulder.x, true);
  const context: IAutoMovieMotionHumanActionContext = withReader(entered, prop, (): number => base);
  const phases = GripGeometryFixture.phasesOf(context);
  const held: number = phases.time("contact");
  const release: number = phases.time("release");
  const profile: IAutoMovieMotionProfileMinimumJerk = {
    type: "minimum-jerk",
    from: 0,
    to: 4,
    start: held + 0.1,
    end: release - 0.1,
  };
  const options = {
    phases,
    target: { type: "site", entity: prop.subject, site: "handle" },
    effector: { type: "hand", side: "right", surface: "grip" },
    mechanism: { type: "swing", angle: 1 },
    time: "contact",
    holdEnd: "release",
    end: "end",
    profile,
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.drive(context, options);
  assert.equal(part.drives.length, 1);
  assert.equal(part.drives[0]!.articulation, "hinge");
  assert.equal(part.claims[0]!.site, options.target.site);
  assert.deepEqual(
    part.events.filter(({ name }) => name === "drive" || name === "driven"),
    [{ name: "drive", time: held }, { name: "driven", time: release }],
  );
  const travel: (t: number) => number = prepareReadPreparedScalar(part.drives[0]!.travel);
  const displayed = GripGeometryFixture.displayed(
    withReader(entered, prop, (film: number): number => travel(film - entered.offset)),
    part,
  );
  const wrist = (time: number): IAutoMovieVector3 =>
    displayed(time)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const first: IAutoMovieVector3 = wrist(held);
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    prop.frame.position,
    prop.affordances![0]!.frame.translation,
  );
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(first, hinge);
  const quarter: number = profile.start + (profile.end - profile.start) / 4;
  const delta: number = profile.to * (10 / 4 ** 3 - 15 / 4 ** 4 + 6 / 4 ** 5);
  for (const [time, degrees] of [
    [held - 0.01, 0], [held, 0], [profile.start, 0], [quarter, delta],
    [profile.end, profile.to], [release, profile.to], [phases.end, profile.to],
  ] as const) {
    assert(nclose(travel(time), base + degrees, 1e-9));
    if (time < held || time > release) continue;
    const radians: number = (degrees * Math.PI) / 180;
    const expected: IAutoMovieVector3 = {
      x: hinge.x + arm.x * Math.cos(radians) + arm.z * Math.sin(radians),
      y: first.y,
      z: hinge.z + arm.z * Math.cos(radians) - arm.x * Math.sin(radians),
    };
    assert(AutoMovieEngineVector3.distance(wrist(time), expected) <= AutoMovieEngineFilmTolerance.SITE);
  }
  const overflow = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, { ...options, profile: { ...profile, to: 18 } }),
  );
  assert.equal(overflow?.axis, "profile.to");
  assert.deepEqual(overflow?.feasible, { kind: "range", minimum: -4, maximum: 16, unit: "deg" });
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, { ...options, profile: { ...profile, start: held - 0.01 } }),
  )?.axis, "profile");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, {
      ...options, profile: { type: "damped", from: 0, to: profile.to, start: profile.start, frequency: 1 },
    }),
  )?.axis, "profile.type");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(withReader(entered, cupboard(shoulder.x, false), (): number => base), options),
  )?.axis, "target");
}

/** A single hinged pull, using the rail fixture's known grip geometry. */
function cupboard(x: number, fixed: boolean): IAutoMovieMotionHumanProp {
  const rail: IAutoMovieMotionHumanProp = GripGeometryFixture.stockRail();
  const bar: IAutoMovieAffordance = rail.affordances!.find(({ id }) => id === "bar")!;
  const handle: IAutoMovieAffordance = { ...bar, id: "handle", kind: "handle", rides: "hinge" };
  const pivot: IAutoMovieVector3 = { ...handle.frame.translation, x: handle.frame.translation.x + 0.25 };
  const hinge: IAutoMovieAffordance = {
    id: "hinge",
    kind: "hinge",
    extent: null,
    travel: 20,
    frame: { ...handle.frame, translation: pivot, rotation: AutoMovieEngineQuaternion.identity() },
  };
  const shapes: readonly IAutoMoviePhysicalShape[] = rail.shapes!;
  return {
    subject: "cupboard",
    fixed,
    frame: { ...rail.frame, position: { ...rail.frame.position, x } },
    points: { handle: rail.points.bar! },
    affordances: [hinge, handle],
    shapes,
    articulate: (state): IAutoMovieMotionHumanProp.IPosed => {
      const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(state.hinge ?? 0);
      const place = AutoMovieEngineRigidTransform.prepareCompose({
        position: AutoMovieEngineVector3.subtract(pivot, AutoMovieEngineQuaternion.rotateVector(rotation, pivot)),
        rotation,
      });
      const site: IAutoMovieRigidTransform = place({ position: handle.frame.translation, rotation: handle.frame.rotation });
      return {
        affordances: [hinge, { ...handle, frame: { ...handle.frame, translation: site.position, rotation: site.rotation } }],
        shapes: shapes.map((shape): IAutoMoviePhysicalShape => ({ ...shape, transform: place(shape.transform) })),
      };
    },
  };
}

/** Supply the same one-joint site reader before placement and during replay. */
function withReader(
  context: IAutoMovieMotionHumanActionContext,
  prop: IAutoMovieMotionHumanProp,
  travel: (t: number) => number,
): IAutoMovieMotionHumanActionContext {
  const place = AutoMovieEngineRigidTransform.prepareCompose(prop.frame);
  const reader: IAutoMovieMotionHumanPropReader = {
    prop,
    frame: (): IAutoMovieRigidTransform => prop.frame,
    state: (t: number): Readonly<Record<string, number>> => ({ hinge: travel(t) }),
    prepareSite: (id: string) => (t: number): IAutoMovieRigidTransform => {
      const site: IAutoMovieAffordance = prop.articulate!({ hinge: travel(t) }).affordances.find((a) => a.id === id)!;
      return place({ position: site.frame.translation, rotation: site.frame.rotation });
    },
  };
  return { ...context, prop: (id: string): IAutoMovieMotionHumanPropReader => id === prop.subject ? reader : context.prop(id) };
}
