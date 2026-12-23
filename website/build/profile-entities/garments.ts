import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieArchetypeHoodie as Hoodie,
  AutoMovieArchetypeShirt as Shirt,
} from "@automovie/archetypes";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanSide,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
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
    left: { shoulder: 0.2, arm: 0.28, ease: 0.06, length: 0.6, cuff, passage: 0.22, lowered: 0, forward: 0 },
    chest: quarters,
    chestEase: ease,
    hip: quarters,
    hipEase: ease,
    levels: [],
    allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
    torso: 0.625,
    depth: 0.21,
    slope: 13,
    frontDrop: 0.125,
    backDrop: 0.03,
    halfNeck: 0.09,
    placket: 0.025,
    band: 0.035,
    segments: 8,
    stations: [0.125, 0.25, 0.375],
    density: 0.16,
  });
  return garmentCut(garment);
}

/** Draft and cut a hoodie that opens in front along a zipper, the edges of its fronts meeting at the centre. */
function zipHoodieCut(): IAutoMovieGarmentCut {
  const quarters = (width: number): Hoodie.IBase["chest"] => ({
    frontLeft: width, frontRight: width, backLeft: width, backRight: width,
  });
  return garmentCut(Hoodie.draft(profileEntityLocation, {
    kind: "zipUp",
    left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.24, passage: 0.22, lowered: 0, forward: 0 },
    chest: quarters(0.25),
    chestEase: quarters(0.03),
    hip: quarters(0.23),
    hipEase: quarters(0.04),
    levels: [],
    allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
    density: 0.3,
    torso: 0.7,
    depth: 0.22,
    slope: 13,
    halfNeck: 0.1,
    frontDrop: 0.155,
    backDrop: 0.045,
    placket: 0.02,
    band: 0.05,
    segments: 8,
    head: 0.57,
    pocket: { level: 0.08, height: 0.2, width: 0.3, top: 0.2 },
    hoodUp: false,
    stations: [0.125, 0.25, 0.375],
  }));
}

function garmentCut(garment: IAutoMovieGarmentDeclaration): IAutoMovieGarmentCut {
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

/** The particle on one side of a closure, as the cut placed it. */
function closureParticleIndex(
  topology: IAutoMovieGarmentTopology,
  closure: IAutoMovieGarmentClosure,
  side: "left" | "right",
): number {
  const shut = topology.closures?.find(({ id }) => id === closure.id);
  if (shut === undefined) throw new Error(`Missing closure ${closure.id} in the cut`);
  return topology.particles[shut[side]]!;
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

/** Metres between the two facings of a front that waits to be closed. */
const FACING_GAP: number = 0.004;

/** The height and the distance of the staged front before the wearer, in metres. */
const FRONT = { y: 1.04, z: 0.28 } as const;

/** The left pieces flat in the front plane, and the right ones on a plane beside it. */
function flatFront(topology: IAutoMovieGarmentTopology, beside: number): number[] {
  const rest: number[] = new Array<number>(3 * topology.masses.length).fill(0);
  const placed: boolean[] = new Array<boolean>(topology.masses.length).fill(false);
  for (const [draw, point] of topology.flat.entries()) {
    const particle: number = topology.particles[draw]!;
    if (placed[particle]) continue;
    placed[particle] = true;
    rest[3 * particle] = point.x;
    rest[3 * particle + 1] = FRONT.y + point.y;
    rest[3 * particle + 2] = topology.panels[draw]!.startsWith("right.") ? FRONT.z + beside : FRONT.z;
  }
  return rest;
}

/**
 * The garment before the wearer, whose left hand braces one place while the right one
 * goes from a second place to a third in the second that the stroke lasts.
 */
function closurePerformance(props: {
  garment: string;
  topology: IAutoMovieGarmentTopology;
  rest: number[];
  brace: IAutoMovieVector3;
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}): IAutoMovieMotionPerformance {
  const { garment, topology, rest, brace, from, to } = props;
  const soft: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: garment,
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
  const goal = (side: AutoMovieHumanSide, position: IAutoMovieVector3) => ({
    effector: { type: "hand" as const, side, surface: "grip" as const },
    target: {
      type: "world" as const,
      transform: {
        position,
        rotation: { x: 0, y: 0, z: (side === "left" ? 1 : -1) * Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
    freedom: { type: "sphere" as const, normal: { x: 0, y: 1, z: 0 } },
  });
  return {
    type: "performance",
    id: "profile-garment-closures",
    location: profileEntityLocation,
    performers: [
      stagedPerformer(
        "wearer",
        {
          phases: [
            { name: "approach", length: STROKE.start, fixed: true, event: false },
            { name: "ready", length: STROKE.end - STROKE.start, fixed: true },
          ],
        },
        [
          AutoMovieMotionHumanReach.arm({
            side: "left",
            start: "start",
            stages: [{ type: "goal", start: "ready", end: "end", goal: goal("left", brace) }],
          }),
          AutoMovieMotionHumanReach.arm({
            side: "right",
            start: "start",
            stages: [
              { type: "goal", start: "ready", goal: goal("right", from) },
              { type: "goal", start: "end", goal: goal("right", to) },
            ],
          }),
        ],
      ),
    ],
    props: [{ id: garment, location: profileEntityLocation, frame: origin, soft, points: {} }],
  };
}

/** Film seconds of the only stroke. */
const STROKE = { start: 0.5, end: 1.5 } as const;

/** The cloth in time, with the number of closures whose two sides are together. */
function closurePlan(
  topology: IAutoMovieGarmentTopology,
  movement: Parameters<typeof Closures.prepare>[0],
  sites: readonly IAutoMovieGarmentClosure[],
  performance: IAutoMovieMotionPerformance,
): IProfileEntityPlan {
  const pairs = sites.map((site) => ({
    left: closureParticleIndex(topology, site, "left"),
    right: closureParticleIndex(topology, site, "right"),
  }));
  const moved = compileMovement(Closures.prepare(movement), [], performance);
  if (moved.cloth === undefined) throw new Error("Missing garment closure cloth reader");
  return {
    duration: STROKE.end,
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

/** Pull the slider from the lower stop with the left hand bracing the facing. */
function closeZip(): IProfileEntityPlan {
  const cut: IAutoMovieGarmentCut = zipHoodieCut();
  const topology: IAutoMovieGarmentTopology | null = cut.topology;
  if (topology === null) throw new Error("Missing hoodie garment topology");

  // The slider runs over the front's teeth. The corner of the hood closes apart from them.
  const teeth: IAutoMovieGarmentClosure[] = cut.closures.filter(({ left }) => left.panel === "left.placket");
  let stop: number = 0;
  for (let i: number = 1; i < teeth.length; ++i) {
    const prev = teeth[i - 1]!.left.point;
    const curr = teeth[i]!.left.point;
    stop += Math.hypot(curr.x - prev.x, curr.y - prev.y);
  }
  const startY: number = FRONT.y + teeth[0]!.left.point.y;
  const endY: number = FRONT.y + teeth.at(-1)!.left.point.y;
  return closurePlan(
    topology,
    {
      garment: "hoodie",
      performer: "wearer",
      topology,
      sites: teeth,
      // Wider than the gap between the facings, so the slider takes the teeth.
      mechanism: { type: "zipper", width: 0.006 },
      strokes: [{ type: "zip", ...STROKE, travel: stop, grip: "right", brace: "left" }],
    },
    teeth,
    closurePerformance({
      garment: "hoodie",
      topology,
      rest: flatFront(topology, FACING_GAP),
      brace: { x: 0, y: startY, z: FRONT.z + FACING_GAP },
      from: { x: 0, y: startY, z: FRONT.z + FACING_GAP / 2 },
      to: { x: 0, y: endY, z: FRONT.z + FACING_GAP / 2 },
    }),
  );
}

/** Push the middle button of a shirt's lapped front through its hole with the left hand bracing the hole. */
function closeButton(): IProfileEntityPlan {
  const cut: IAutoMovieGarmentCut = shirtCut();
  const topology: IAutoMovieGarmentTopology | null = cut.topology;
  if (topology === null) throw new Error("Missing shirt garment topology");

  const buttons: IAutoMovieGarmentClosure[] = cut.closures.filter(({ left }) => left.panel === "left.placket");
  const button: IAutoMovieGarmentClosure = buttons[1]!;
  const radius: number = 0.006;
  // The hole lies on the side that its piece faces, and the button comes through to there.
  const out: 1 | -1 = facedZ(topology, closureParticleIndex(topology, button, "right"));
  const hole: IAutoMovieVector3 = {
    x: button.right.point.x, y: FRONT.y + button.right.point.y, z: FRONT.z + out * FACING_GAP,
  };
  return closurePlan(
    topology,
    {
      garment: "shirt",
      performer: "wearer",
      topology,
      sites: buttons,
      mechanism: { type: "buttons", radius },
      strokes: [{
        type: "button", id: button.id, close: true, aperture: 2 * radius, ...STROKE, grip: "right", brace: "left",
      }],
    },
    buttons,
    closurePerformance({
      garment: "shirt",
      topology,
      rest: flatFront(topology, out * FACING_GAP),
      brace: hole,
      from: { ...hole, z: FRONT.z - out * radius },
      to: { ...hole, z: hole.z + 2 * out * radius },
    }),
  );
}

/** The side of the flat front, along Z, that the triangles around a particle face. */
function facedZ(topology: IAutoMovieGarmentTopology, particle: number): 1 | -1 {
  let area: number = 0;
  for (let i: number = 0; i < topology.indices.length; i += 3) {
    const corners = topology.indices.slice(i, i + 3);
    if (!corners.some((draw) => topology.particles[draw] === particle)) continue;
    const [a, b, c] = corners.map((draw) => topology.flat[draw]!);
    area += (b!.x - a!.x) * (c!.y - a!.y) - (b!.y - a!.y) * (c!.x - a!.x);
  }
  return area > 0 ? 1 : -1;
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
        { type: "goal", start: inStart, goal: { effector, target: front } },
        { type: "goal", start: inCross, goal: { effector, target: mid } },
        { type: "goal", start: inEnd, end: outStart, goal: { effector, target: back } },
        { type: "goal", start: outCross, goal: { effector, target: mid } },
        { type: "goal", start: outEnd, goal: { effector, target: front } },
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
  "AutoMovieMotionGarmentClosures.prepare:buttons": closeButton,
  "AutoMovieMotionGarmentDressing.prepare": dress,
};
