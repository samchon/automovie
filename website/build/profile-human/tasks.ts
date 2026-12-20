import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { origin } from "../profile-entities/plan";
import { inHand, pose, site, stage, type HumanCases } from "./stage";

/** A round work implement placed at the work surface so pickUp enters at working height. */
function workRod(
  subject: string,
  length: number,
  diameter: number,
  at: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanProp {
  const radius = diameter / 2;
  const tail = Math.min(0.06, length);
  return AutoMovieMotionHumanObject.prop(subject, {
    affordances: [
      {
        ...site("grip", "bar"),
        aperture: diameter,
        symmetry: "round",
        grip: diameter < 0.015 ? "precision" : "power",
      },
      site("tip", "socket", { x: length, y: 0, z: 0 }),
    ],
    shapes: () => [{
      id: "shaft",
      kind: "capsule",
      material: "wood",
      radius,
      halfLength: (length + tail) / 2 - radius,
      transform: {
        position: { x: (length - tail) / 2, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    }],
  }, at);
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
    approachSeconds: 1, bedSeconds: 0.4, withdrawSeconds: 0.55,
  }), () => [{
    ...AutoMovieMotionHumanObject.prop("brick", {
      affordances: [
        { ...site("grip", "handle"), aperture: 0.075 },
        site("bottom", "surface", { x: 0, y: -0.03, z: 0 }),
      ],
      shapes: () => [{
        id: "brick", kind: "box", material: "stone", transform: origin,
        halfExtents: { x: 0.1, y: 0.03, z: 0.0375 },
      }],
    }, origin),
    held: { subject: "a", side: "right", site: "grip" },
  }]);
  stage(cases, act("holdInfant", {
    prop: "infant", hand: "left", approachSeconds: 1.5, holdSeconds: 2,
  }), () => [inHand("infant", "createInfant", "seat", "left")]);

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
    const shoulder: number = PlaygroundBodies.get("m1").body.measure.shoulderHalfWidth;
    function handle(id: string, x: number): IAutoMovieAffordance {
      const grip: IAutoMovieAffordance = site(id, "bar", { x, y: 0, z: 0 });
      if (id === "front") grip.frame.rotation = { x: 0, y: 1, z: 0, w: 0 };
      return { ...grip, aperture: 0.036, symmetry: "round" };
    }
    const handles: IAutoMovieAffordance[] = [handle("front", shoulder), handle("rear", separation - shoulder)];
    return [{
      subject: "plank", frame: pose(0, 1.18, 0.36), points: {}, affordances: handles,
      shapes: handles.map(({ id, frame }) => ({
        id, kind: "capsule", material: "wood", radius: 0.018, halfLength: 0.055,
        transform: {
          position: frame.translation,
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
        },
      })),
    }];
  }, [], [person("b", "m1", separation, 0, 0, [load])]);

  stage(cases, act("cprChestResponse", {
    by: { type: "root", entity: "press" }, depth: 0.025, seconds: 1.25,
  }), () => [{
    subject: "press", frame: origin, points: {},
    motion: (time: number) => pose(0, -0.025 * time, 0),
  }], [act("lieDown", { kind: "supine", hold: 0.25 })]);
}
