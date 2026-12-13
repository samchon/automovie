import { AutoMovieEngineQuaternion } from "@automovie/engine";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  IAutoMovieAffordance, IAutoMovieMotionFrameTargetWorld, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { origin } from "../profile-entities/plan";
import { inHand, pose, rod, site, stage, type HumanCases } from "./stage";

/** Stage one work surface in front of the performer's right elbow. */
export function tasks(cases: HumanCases): void {
  const { act, person }: typeof SceneBuild = SceneBuild;
  const surface: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(-0.22, 1.03, 0.33) };
  const zero: IAutoMovieVector3 = origin.position;
  const contact: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0 };
  const pulled: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0.015 };
  const raised: IAutoMovieVector3 = { x: 0.015, y: 0.008, z: 0.025 };
  const digit = { type: "pose", digit: "middle", flexion: [8, 4, 2] } as const;
  stage(cases, act("paintStroke", {
    brush: "brush", tip: "tip", surface, seconds: 1.25,
    path: { type: "polyline", points: [zero, { x: 0.03, y: 0, z: 0 }, { x: 0.06, y: 0, z: 0.03 }] },
  }), () => [rod("brush", "right", 0.12, 0.012)]);
  stage(cases, act("hoeBed", {
    hoe: "hoe", blade: "tip", bed: surface, raised: { x: 0, y: 0.05, z: 0.05 },
    bite: { x: 0, y: -0.01, z: 0.05 }, pullEnd: { x: 0, y: -0.01, z: -0.04 },
    lifted: { x: 0, y: 0.05, z: -0.04 }, lowerSeconds: 0.45, pullSeconds: 0.75, liftSeconds: 0.45,
  }), () => [rod("hoe", "right", 0.18, 0.025)]);
  stage(cases, act("wrapBandage", {
    roll: "roll", site: "tip", limb: surface,
    path: { type: "polyline", points: [
      zero, { x: 0.035, y: 0.035, z: 0 }, { x: 0, y: 0.07, z: 0.005 },
      { x: -0.035, y: 0.035, z: 0.01 }, { x: 0, y: 0, z: 0.015 },
    ] }, seconds: 1.5,
  }), () => [rod("roll", "right", 0.03, 0.045)]);
  stage(cases, act("sewStitch", {
    needle: "needle", tip: "tip", side: "right", fabric: surface,
    ready: zero, pierced: contact, underFabric: { x: 0.015, y: -0.008, z: 0.008 },
    emerged: pulled, drawn: raised,
    insertSeconds: 0.25, passSeconds: 0.25, emergeSeconds: 0.25, drawSeconds: 0.25,
    digits: [{ time: "pierced", digits: [digit], event: "pinchAdjusted" }],
  }), () => [rod("needle", "right", 0.035, 0.002)]);
  stage(cases, act("knitStitch", {
    needle: "needle", tip: "tip", side: "right", restingNeedle: { type: "held", prop: "resting" },
    ready: zero, inserted: contact, wrapped: pulled, drawn: raised,
    slipped: { x: 0.005, y: 0.01, z: 0.024 },
    insertSeconds: 0.25, wrapSeconds: 0.25, drawSeconds: 0.25, slipSeconds: 0.25,
    digits: [{ time: "wrapped", digits: [digit], event: "yarnGuided" }],
  }), () => [rod("needle", "right", 0.12, 0.006), rod("resting", "left", 0.12, 0.006)]);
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
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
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
