import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { SceneBuild } from "@automovie/gallery";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { origin, profileEntityLocation } from "../profile-entities/plan";
import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { bodyMeasure, inHand, pose, rigProp, shaft, site, stage, type HumanCases } from "./stage";

/** A round work implement placed at the work surface so pickUp enters at working height. */
function workRod(
  subject: string,
  length: number,
  diameter: number,
  at: IAutoMovieRigidTransform,
): IAutoMovieMotionPerformance.IProp {
  const radius = diameter / 2;
  const tail = Math.min(0.06, length);
  return rigProp(subject, at, [
    {
      ...site("grip", "bar"),
      aperture: diameter,
      symmetry: "round",
      grip: diameter < 0.015 ? "precision" : "power",
    },
    site("tip", "socket", { x: length, y: 0, z: 0 }),
  ], [shaft(-tail, length, radius)]);
}

/** Stage one work surface in front of the performer's right elbow. */
export function tasks(cases: HumanCases): void {
  const { act, person }: typeof SceneBuild = SceneBuild;
  const surface: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(-0.22, 1.03, 0.33) };
  const zero: IAutoMovieVector3 = origin.position;
  const contact: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0 };
  const pulled: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0.015 };
  const raised: IAutoMovieVector3 = { x: 0.015, y: 0.008, z: 0.025 };
  const digit = { type: "pose", digit: "middle", flexion: [8, 4, 2] } as const;
  function tipSurface(length: number): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: pose(-0.22 + length, 1.03, 0.33) };
  }
  function takeRight(prop: string): SceneBuild.Action[] {
    return [act("pickUp", { prop, handle: "grip", hand: "right", lift: 0 })];
  }
  stage(cases, act("paintStroke", {
    brush: "brush", tip: "tip", surface: tipSurface(0.12), seconds: 1.25,
    path: { type: "polyline", points: [zero, { x: 0.03, y: 0, z: 0 }, { x: 0.06, y: 0, z: 0.03 }] },
  }), () => [workRod("brush", 0.12, 0.012, surface.transform)], takeRight("brush"));
  stage(cases, act("hoeBed", {
    hoe: "hoe", blade: "tip", bed: tipSurface(0.18), raised: { x: 0, y: 0.05, z: 0.05 },
    bite: { x: 0, y: -0.01, z: 0.05 }, pullEnd: { x: 0, y: -0.01, z: -0.04 },
    lifted: { x: 0, y: 0.05, z: -0.04 }, lowerSeconds: 0.45, pullSeconds: 0.75, liftSeconds: 0.45,
  }), () => [workRod("hoe", 0.18, 0.025, surface.transform)], takeRight("hoe"));
  stage(cases, act("wrapBandage", {
    roll: "roll", site: "tip", limb: tipSurface(0.03),
    path: { type: "polyline", points: [
      zero, { x: 0.035, y: 0.035, z: 0 }, { x: 0, y: 0.07, z: 0.005 },
      { x: -0.035, y: 0.035, z: 0.01 }, { x: 0, y: 0, z: 0.015 },
    ] }, seconds: 1.5,
  }), () => [workRod("roll", 0.03, 0.045, surface.transform)], takeRight("roll"));
  stage(cases, act("sewStitch", {
    needle: "needle", tip: "tip", side: "right", fabric: tipSurface(0.035),
    ready: zero, pierced: contact, underFabric: { x: 0.015, y: -0.008, z: 0.008 },
    emerged: pulled, drawn: raised,
    insertSeconds: 0.25, passSeconds: 0.25, emergeSeconds: 0.25, drawSeconds: 0.25,
    digits: [{ time: "pierced", digits: [digit], event: "pinchAdjusted" }],
  }), () => [workRod("needle", 0.035, 0.006, surface.transform)], takeRight("needle"));
  stage(cases, act("knitStitch", {
    needle: "needle", tip: "tip", side: "right", restingNeedle: { type: "held", prop: "resting" },
    ready: zero, inserted: contact, wrapped: pulled, drawn: raised,
    slipped: { x: 0.005, y: 0.01, z: 0.024 },
    insertSeconds: 0.25, wrapSeconds: 0.25, drawSeconds: 0.25, slipSeconds: 0.25,
    digits: [{ time: "wrapped", digits: [digit], event: "yarnGuided" }],
  }), () => [
    workRod("needle", 0.12, 0.006, pose(-0.14, 1.03, 0.33)),
    workRod("resting", 0.12, 0.006, pose(0.08, 1.03, 0.33)),
  ], [
    act("pickUp", { prop: "resting", handle: "grip", hand: "left", lift: 0 }),
    act("pickUp", { prop: "needle", handle: "grip", hand: "right", lift: 0 }),
  ]);
  stage(cases, act("setBrick", {
    brick: "brick", side: "right", beddingSite: "bottom", course: surface,
    setback: 0.06, retreat: 0.08,
    approachSeconds: 1, bedSeconds: 0.4, withdrawSeconds: 0.55,
  }), () => [rigProp("brick", origin, [
    { ...site("grip", "handle"), aperture: 0.075 },
    site("bottom", "surface", { x: 0, y: -0.03, z: 0 }),
  ], [{
    id: "brick", kind: "box", material: "stone", transform: origin,
    halfExtents: { x: 0.1, y: 0.03, z: 0.0375 },
  }], { held: { subject: "a", side: "right", site: "grip" } })]);
  stage(cases, act("holdInfant", {
    prop: "infant", hand: "left", approachSeconds: 1.5, holdSeconds: 2,
  }), () => [inHand("infant", "createInfant", "seat", "left", PROFILE_SPECIMENS.infant)]);

  // The rig's two handle centres follow the facing shoulders of the carriers.
  const separation: number = 0.68;
  const load: SceneBuild.Action = act("carryWorkLoad", {
    load: "plank", frame: { type: "world", transform: origin },
    departure: pose(0, 1.18, 0.36), arrival: pose(0, 1.18, 0.395),
    holders: [
      { subject: "a", side: "left", site: "front", start: "start" },
      { subject: "b", side: "right", site: "rear", start: "start" },
    ], travelSeconds: 1.2, settleSeconds: 0.3,
  });
  stage(cases, load, () => {
    const shoulder: number = bodyMeasure("m1", "shoulderHalfWidth");
    function handle(id: string, x: number, reverse: boolean): IAutoMovieAffordance {
      const grip: IAutoMovieAffordance = site(id, "bar", { x, y: 0, z: 0 });
      if (reverse) grip.frame.rotation = { x: 0, y: 1, z: 0, w: 0 };
      return { ...grip, aperture: 0.036, symmetry: "round" };
    }
    const handles: IAutoMovieAffordance[] = [handle("front", shoulder, true), handle("rear", separation - shoulder, false)];
    return [rigProp("plank", pose(0, 1.18, 0.36), handles, handles.map(({ id, frame }) => ({
      id, kind: "capsule", material: "wood", radius: 0.018, halfLength: 0.055,
      transform: {
        position: frame.translation,
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
      },
    })))];
  }, [], [person("b", "m1", separation, 0, 0, [load])]);

  stage(cases, act("cprChestResponse", {
    by: { type: "root", entity: "press" }, depth: 0.025, seconds: 1.25,
  }), () => [{
    id: "press", location: profileEntityLocation, frame: origin, points: {},
  }], [act("lieDown", {
    kind: "supine", lead: "right", side: "right", from: "standing", kneel: 1.2, stage: 1.2, hold: 0.25,
  })]);
}
