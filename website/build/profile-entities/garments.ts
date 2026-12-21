import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieArchetypeShirt as Shirt } from "@automovie/archetypes";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanSide,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionMovementClothDressing,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionGarmentClosures as Closures,
  AutoMovieMotionGarmentDressing as Dressing,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";

import { createProfileCompiler } from "../profileCompiler";
import {
  admitted,
  compileMovement,
  origin,
  profileEntityLocation,
  type IProfileEntityPlan,
  type ProfileEntityFactory,
} from "./plan";

/** Draft and cut a shirt through the model compiler. */
function shirtCut(cuff: number = 0.28): IAutoMovieGarmentCut {
  const quarters: Shirt.IQuarters = {
    frontLeft: 0.24,
    frontRight: 0.24,
    backLeft: 0.24,
    backRight: 0.24,
  };
  const ease: Shirt.IQuarters = {
    frontLeft: 0.02,
    frontRight: 0.02,
    backLeft: 0.02,
    backRight: 0.02,
  };
  const garment = Shirt.draft(profileEntityLocation, {
    left: { shoulder: 0.2, arm: 0.28, ease: 0.06, length: 0.6, cuff, passage: 0.22 },
    chest: quarters,
    chestEase: ease,
    hip: quarters,
    hipEase: ease,
    levels: [],
    allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
    torso: 0.625,
    depth: 0.21,
    frontDrop: 0.125,
    backDrop: 0.03,
    halfNeck: 0.09,
    placket: 0.025,
    band: 0.035,
    segments: 8,
    stations: [0.125, 0.25, 0.375],
    density: 0.16,
  });
  const compiler: AutoMovieCompiler = createProfileCompiler();
  try {
    return admitted(compiler.model.product(garment, { type: "cut" }));
  } finally {
    compiler.close();
  }
}

function worldTarget(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: origin.rotation },
  };
}

function clothIndices(topology: IAutoMovieGarmentTopology): number[] {
  return topology.indices.map((draw: number): number => topology.particles[draw]!);
}

function closureParticleIndex(
  topology: IAutoMovieGarmentTopology,
  site: IAutoMovieGarmentClosure["left"],
): number {
  const draw: number = topology.flat.findIndex(
    (point, i) =>
      topology.panels[i] === site.panel &&
      point.x === site.point.x &&
      point.y === site.point.y,
  );
  if (draw < 0) throw new Error(`Missing closure vertex on ${site.panel}`);
  return topology.particles[draw]!;
}

function particlePoint(positions: readonly number[], index: number): IAutoMovieVector3 {
  return {
    x: positions[3 * index]!,
    y: positions[3 * index + 1]!,
    z: positions[3 * index + 2]!,
  };
}

function stagedPerformer(
  id: string,
  timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
  parts: readonly IAutoMovieMotionHumanOperand<string>[],
): IAutoMovieMotionPerformance.IPerformer {
  const track = AutoMovieMotionHumanChain.subject(id).play({
    id: "garment-act",
    name: "garmentAct",
    location: profileEntityLocation,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "stand", name: "stance" },
      parts: [{ type: "inputs", name: "arms", over: ["base"] }],
      policy: {},
    },
    binding: {
      timing,
      operands: { stance: AutoMovieMotionHumanBase.stand() },
      groups: { arms: parts },
    },
  });
  return {
    id,
    location: profileEntityLocation,
    seed: id,
    source: {
      type: "spawn",
      subject: PlaygroundBodies.source("m1", id),
      frame: origin,
    },
    profile: { proficiency: { type: "level", level: "trained" } },
    actions: track.actions,
  };
}

/** Pull the slider from the lower stop with the left hand bracing the facing. */
function closeZip(): IProfileEntityPlan {
  const cut: IAutoMovieGarmentCut = shirtCut();
  const topology: IAutoMovieGarmentTopology | null = cut.topology;
  if (topology === null) throw new Error("Missing shirt garment topology");

  const pairs = cut.closures.map((site) => ({
    site,
    left: closureParticleIndex(topology, site.left),
    right: closureParticleIndex(topology, site.right),
  }));
  const distances: number[] = [0];
  for (let i: number = 1; i < pairs.length; ++i) {
    const prev = pairs[i - 1]!.site.left.point;
    const curr = pairs[i]!.site.left.point;
    distances.push(distances[i - 1]! + Math.hypot(curr.x - prev.x, curr.y - prev.y));
  }
  const stop: number = distances.at(-1)!;

  // Stage the cut's physical particles in front of the wearer's chest with the
  // placket teeth separated by 4 mm (< 6 mm slider width).
  const rest: number[] = new Array<number>(3 * topology.masses.length).fill(0);
  const placed: boolean[] = new Array<boolean>(topology.masses.length).fill(false);
  const baseY: number = 1.04;
  const frontZ: number = 0.28;
  const gap: number = 0.004;
  for (const [draw, point] of topology.flat.entries()) {
    const particle: number = topology.particles[draw]!;
    if (placed[particle]) continue;
    placed[particle] = true;
    rest[3 * particle] = point.x;
    rest[3 * particle + 1] = baseY + point.y;
    rest[3 * particle + 2] = topology.panels[draw]!.startsWith("right.") ? frontZ + gap : frontZ;
  }

  const startY: number = baseY + pairs[0]!.site.left.point.y;
  const endY: number = baseY + pairs.at(-1)!.site.left.point.y;
  const bracePoint: IAutoMovieVector3 = { x: 0, y: startY, z: frontZ + gap };
  const sliderStart: IAutoMovieVector3 = { x: 0, y: startY, z: frontZ + gap / 2 };
  const sliderEnd: IAutoMovieVector3 = { x: 0, y: endY, z: frontZ + gap / 2 };

  const soft: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "shirt",
    rest,
    indices: clothIndices(topology),
    mass: [...topology.masses],
    solver: {
      fixedStepDuration: 0.5,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 0.001,
      referenceSpeed: 1e-6,
      maxSteps: 3,
    },
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    contact: null,
  };

  const gripTarget = (
    side: AutoMovieHumanSide,
    position: IAutoMovieVector3,
  ): IAutoMovieMotionFrameTargetWorld => ({
    type: "world",
    transform: {
      position,
      rotation: { x: 0, y: 0, z: (side === "left" ? 1 : -1) * Math.SQRT1_2, w: Math.SQRT1_2 },
    },
  });
  const sphereFreedom = { type: "sphere" as const, normal: { x: 0, y: 1, z: 0 } };

  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "profile-garment-closures",
    location: profileEntityLocation,
    performers: [
      stagedPerformer(
        "wearer",
        {
          phases: [
            { name: "approach", length: 0.5, fixed: true, event: false },
            { name: "ready", length: 1, fixed: true },
          ],
        },
        [
          AutoMovieMotionHumanReach.arm({
            side: "left",
            start: "start",
            stages: [
              {
                type: "goal",
                start: "ready",
                end: "end",
                goal: {
                  effector: { type: "hand", side: "left", surface: "grip" },
                  target: gripTarget("left", bracePoint),
                  freedom: sphereFreedom,
                },
              },
            ],
          }),
          AutoMovieMotionHumanReach.arm({
            side: "right",
            start: "start",
            stages: [
              {
                type: "goal",
                start: "ready",
                goal: {
                  effector: { type: "hand", side: "right", surface: "grip" },
                  target: gripTarget("right", sliderStart),
                  freedom: sphereFreedom,
                },
              },
              {
                type: "goal",
                start: "end",
                goal: {
                  effector: { type: "hand", side: "right", surface: "grip" },
                  target: gripTarget("right", sliderEnd),
                  freedom: sphereFreedom,
                },
              },
            ],
          }),
        ],
      ),
    ],
    props: [{ id: "shirt", location: profileEntityLocation, frame: origin, soft, points: {} }],
  };

  const moved = compileMovement(
    Closures.prepare({
      garment: "shirt",
      performer: "wearer",
      topology,
      sites: cut.closures,
      mechanism: { type: "zipper", width: 0.006 },
      strokes: [
        {
          type: "zip",
          start: 0.5,
          end: 1.5,
          travel: stop,
          grip: "right",
          brace: "left",
        },
      ],
    }),
    [],
    performance,
  );
  if (moved.cloth === undefined) throw new Error("Missing garment closure cloth reader");
  return {
    duration: 1.5,
    read: (t: number) => {
      const frame = moved.cloth!(t);
      let contacts: number = 0;
      for (const pair of pairs) {
        const a: IAutoMovieVector3 = particlePoint(frame.positions, pair.left);
        const b: IAutoMovieVector3 = particlePoint(frame.positions, pair.right);
        if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-5) ++contacts;
      }
      return { ...frame, contacts };
    },
  };
}

/** Transfer a staged shirt across supports while both hands cross its cuffs. */
function dress(): IProfileEntityPlan {
  const cut: IAutoMovieGarmentCut = shirtCut(0.42);
  const topology: IAutoMovieGarmentTopology | null = cut.topology;
  if (topology === null) throw new Error("Missing shirt garment topology");

  const cuffRims: Record<AutoMovieHumanSide, readonly number[]> = {
    left: topology.rims.find((rim) => rim.names.every((n) => n === "left.cuff"))!.particles,
    right: topology.rims.find((rim) => rim.names.every((n) => n === "right.cuff"))!.particles,
  };
  const cuffSet: Set<number> = new Set([...cuffRims.left, ...cuffRims.right]);
  const cuffCentre: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: { x: 0.22, y: 1.24, z: 0.3 },
    right: { x: -0.22, y: 1.24, z: 0.3 },
  };
  const cuffRadius: number = 0.072;

  const rest: number[] = new Array<number>(3 * topology.masses.length).fill(0);
  const placed: boolean[] = new Array<boolean>(topology.masses.length).fill(false);
  for (const [draw, point] of topology.flat.entries()) {
    const particle: number = topology.particles[draw]!;
    if (placed[particle]) continue;
    placed[particle] = true;
    rest[3 * particle] = point.x;
    rest[3 * particle + 1] = 1.1 + point.y;
    rest[3 * particle + 2] = 0.36;
  }
  // Place both closed cuff loops as planar circles in XY (Newell normal +Z).
  for (const side of ["left", "right"] as const) {
    const rim = cuffRims[side];
    const c = cuffCentre[side];
    for (const [k, particle] of rim.entries()) {
      const angle: number = (2 * Math.PI * k) / rim.length;
      rest[3 * particle] = c.x + cuffRadius * Math.cos(angle);
      rest[3 * particle + 1] = c.y + cuffRadius * Math.sin(angle);
      rest[3 * particle + 2] = c.z;
    }
  }

  // Hold one non-cuff particle continuously at the wearer's origin across all
  // overlapping support transfers so the held point never drifts before pickup.
  let supportParticle: number = -1;
  for (let p: number = 0; p < topology.masses.length; ++p) {
    if (!cuffSet.has(p)) {
      supportParticle = p;
      break;
    }
  }
  if (supportParticle < 0) throw new Error("Missing non-cuff support particle");
  rest[3 * supportParticle] = 0;
  rest[3 * supportParticle + 1] = 0;
  rest[3 * supportParticle + 2] = 0;

  const worldOriginAnchor = { type: "world" as const, transform: origin };
  const wearerAnchor = { type: "root" as const, entity: "wearer" };

  const supports: IAutoMovieMotionMovementClothDressing.ISupport[] = [
    { owner: "hanger", start: 0, end: 2, particle: supportParticle, anchor: worldOriginAnchor },
    { owner: "grip", start: 1, end: 5.5, particle: supportParticle, anchor: worldOriginAnchor },
    { owner: "wearer", start: 5, end: 7.5, particle: supportParticle, anchor: wearerAnchor },
    { owner: "grip", start: 7, end: 11, particle: supportParticle, anchor: worldOriginAnchor },
    { owner: "hanger", start: 10, end: 12, particle: supportParticle, anchor: worldOriginAnchor },
  ];

  const passages: IAutoMovieMotionMovementClothDressing.IPassage[] = [];
  for (const direction of ["enter", "remove"] as const)
    for (const side of ["left", "right"] as const) {
      const time: number = (direction === "enter" ? 3 : 8) + (side === "left" ? 0 : 1);
      passages.push({
        limb: `${side}Hand`,
        opening: `${side}.cuff`,
        start: time - 0.5,
        time,
        end: time + 0.5,
        direction,
      });
    }

  const cuffAnchors: IAutoMovieIndexedSoftCloth["anchors"] = [...cuffSet].map((particle) => ({
    id: `cuff-${particle}`,
    particle,
    position: particlePoint(rest, particle),
  }));

  const soft: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "shirt",
    rest,
    indices: clothIndices(topology),
    mass: [...topology.masses],
    solver: {
      fixedStepDuration: 0.5,
      gravity: { x: 0, y: -0.001, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 0.001,
      referenceSpeed: 1e-6,
      maxSteps: 24,
    },
    anchors: cuffAnchors,
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    contact: null,
  };

  // Newell normal of the XY cuff loop points along +Z. Entering moves from
  // +Z to -Z across the cuff plane; removing reverses from -Z to +Z.
  const margin: number = 0.08;
  const handReach = (
    side: AutoMovieHumanSide,
    inStart: string,
    inCross: string,
    inEnd: string,
    outStart: string,
    outCross: string,
    outEnd: string,
  ): IAutoMovieMotionHumanOperand<string> => {
    const c = cuffCentre[side];
    const front = worldTarget({ x: c.x, y: c.y, z: c.z + margin });
    const mid = worldTarget(c);
    const back = worldTarget({ x: c.x, y: c.y, z: c.z - margin });
    const effector = { type: "hand" as const, side, surface: "wrist" as const };
    return AutoMovieMotionHumanReach.arm({
      side,
      start: "start",
      stages: [
        { type: "goal", start: inStart, goal: { effector, target: front, align: "position" } },
        { type: "goal", start: inCross, goal: { effector, target: mid, align: "position" } },
        { type: "goal", start: inEnd, end: outStart, goal: { effector, target: back, align: "position" } },
        { type: "goal", start: outCross, goal: { effector, target: mid, align: "position" } },
        { type: "goal", start: outEnd, goal: { effector, target: front, align: "position" } },
      ],
    });
  };

  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "profile-garment-dressing",
    location: profileEntityLocation,
    performers: [
      stagedPerformer(
        "wearer",
        {
          phases: [
            { name: "p0", length: 2.5, fixed: true, event: false },
            { name: "lInStart", length: 0.5, fixed: true },
            { name: "lInCross", length: 0.5, fixed: true },
            { name: "lInEnd", length: 0.5, fixed: true },
            { name: "rInCross", length: 0.5, fixed: true },
            { name: "rInEnd", length: 3, fixed: true },
            { name: "lOutStart", length: 0.5, fixed: true },
            { name: "lOutCross", length: 0.5, fixed: true },
            { name: "lOutEnd", length: 0.5, fixed: true },
            { name: "rOutCross", length: 0.5, fixed: true },
            { name: "rOutEnd", length: 2.5, fixed: true },
          ],
        },
        [
          handReach("left", "lInStart", "lInCross", "lInEnd", "lOutStart", "lOutCross", "lOutEnd"),
          handReach("right", "lInEnd", "rInCross", "rInEnd", "lOutEnd", "rOutCross", "rOutEnd"),
        ],
      ),
    ],
    props: [{ id: "shirt", location: profileEntityLocation, frame: origin, soft, points: {} }],
  };

  const moved = compileMovement(
    Dressing.prepare({
      item: "shirt",
      garment: "shirt",
      topology,
      supports,
      passages,
    }),
    [],
    performance,
  );
  if (moved.cloth === undefined) throw new Error("Missing garment dressing cloth reader");
  return {
    duration: 12,
    read: (t: number) => ({
      ...moved.cloth!(t),
      owners: supports
        .filter((support) => support.start <= t && t <= support.end)
        .map((support) => support.owner),
    }),
  };
}

export const garmentFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionGarmentClosures.prepare": closeZip,
  "AutoMovieMotionGarmentDressing.prepare": dress,
};
