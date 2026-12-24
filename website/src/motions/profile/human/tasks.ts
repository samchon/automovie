import { AutoMovieArchetypeClinicalMedical } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { SceneBuild } from "@automovie/gallery";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { origin, profileEntityLocation } from "../entities/plan";
import { PROFILE_SPECIMENS } from "../profileSpecimens";
import {
  bodyMeasure,
  humanPlan,
  type IPlacedStock,
  inHand,
  placedStock,
  pose,
  rigProp,
  shaft,
  site,
  stage,
  stageRead,
  type HumanCases,
} from "./stage";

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
  /**
   * One action of a stock tool that the right hand takes at the work surface.
   * `end` is the site that works. The marks are steps of the world from where
   * that site is when the tool is taken.
   */
  function work(
    name: string,
    tool: { id: string; producer: string; params: Record<string, unknown>; handle: string; end: string },
    action: (placed: {
      target: IAutoMovieMotionFrameTargetWorld;
      mark(step: IAutoMovieVector3): IAutoMovieVector3;
    }) => SceneBuild.Action,
  ): void {
    stageRead(cases, name, { motions: ["pickUp", name], actionCount: 2 }, () => {
      const placed: IPlacedStock = placedStock(tool.id, tool.producer, tool.params, surface.transform, tool.handle);
      return humanPlan([person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: tool.id, handle: tool.handle, hand: "right", lift: 0 }),
        action({
          target: { type: "world", transform: placed.frame(tool.end) },
          mark: (step) => placed.within(tool.end, step),
        }),
      ])], [placed.prop]);
    });
  }
  work("paintStroke", {
    id: "brush", producer: "createCraftTool", params: { kind: "paintbrush" }, handle: "grip", end: "tip",
  }, ({ target, mark }) => act("paintStroke", {
    brush: "brush", tip: "tip", surface: target, seconds: 1.25,
    path: { type: "polyline", points: [zero, { x: 0.03, y: 0, z: 0 }, { x: 0.06, y: 0, z: 0.03 }].map(mark) },
  }));
  stage(cases, act("hoeBed", {
    hoe: "hoe", blade: "tip", bed: tipSurface(0.18), raised: { x: 0, y: 0.05, z: 0.05 },
    bite: { x: 0, y: -0.01, z: 0.05 }, pullEnd: { x: 0, y: -0.01, z: -0.04 },
    lifted: { x: 0, y: 0.05, z: -0.04 }, lowerSeconds: 0.45, pullSeconds: 0.75, liftSeconds: 0.45,
  }), () => [workRod("hoe", 0.18, 0.025, surface.transform)], takeRight("hoe"));
  work("wrapBandage", {
    id: "roll", producer: "createClinicalMedical", handle: "rollCore", end: "tailEnd",
    params: { kind: "bandageRoll", ...AutoMovieArchetypeClinicalMedical.REFERENCE.bandageRoll },
  }, ({ target, mark }) => act("wrapBandage", {
    roll: "roll", site: "tailEnd", limb: target,
    path: { type: "polyline", points: [
      zero, { x: 0.035, y: 0.035, z: 0 }, { x: 0, y: 0.07, z: 0.005 },
      { x: -0.035, y: 0.035, z: 0.01 }, { x: 0, y: 0, z: 0.015 },
    ].map(mark) }, seconds: 1.5,
  }));
  work("sewStitch", {
    id: "needle", producer: "createCraftTool", params: { kind: "needle" }, handle: "grip", end: "tip",
  }, ({ target, mark }) => act("sewStitch", {
    needle: "needle", tip: "tip", side: "right", fabric: target,
    ready: zero, pierced: mark(contact), underFabric: mark({ x: 0.015, y: -0.008, z: 0.008 }),
    emerged: mark(pulled), drawn: mark(raised),
    insertSeconds: 0.25, passSeconds: 0.25, emergeSeconds: 0.25, drawSeconds: 0.25,
    digits: [{ time: "pierced", digits: [digit], event: "pinchAdjusted" }],
  }));
  // @todo The knitting needles of the archetypes cross at the `stitch` of the
  //   resting one. `knitStitch` reads that needle's root alone. Once it takes a
  //   site of it, two stock needles replace these rods.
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
