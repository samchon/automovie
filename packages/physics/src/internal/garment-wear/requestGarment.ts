import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseSheet,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { meshSweepCost } from "../loose-simulation/meshSweepCost";
import { GARMENT_STEP } from "./GARMENT_STEP";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IRaisedSolid } from "./IRaisedSolid";
import { readGarmentNear } from "./readGarmentNear";

/**
 * Ask the simulation of loose parts for a cloth on surfaces that stand still, itself included.
 *
 * Without weight nothing rubs, so a pull spreads evenly over the supporting surface until the sheet
 * lies well. What hangs by its weight rubs. Else an open sheet with one heavier side would slide over a curved support like a
 * chain over a peg.
 *
 * @param sheet The cloth, whose rest shape is where it begins.
 * @param thickness Metres of the cloth.
 * @param solids What it lies on, raised by `raiseObstacles`.
 * @param levels Points that stay at a level of the wearer's frame, whichever way the weight acts.
 * @param stitches Pairs that are one point of the cloth, drawn together where they stand apart.
 * @param friction Dimensionless coefficient for loaded sheet contacts.
 * @param seconds How long it moves at most, the time included in which its holds shut.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): one friction for cloth on the body and on cloth
 */
export function requestGarment(
  sheet: IAutoMovieRigLooseSheet,
  thickness: number,
  solids: readonly IRaisedSolid[],
  levels: readonly IGarmentLevel[],
  stitches: readonly (readonly [number, number])[],
  gravity: IAutoMovieVector3,
  friction: number,
  seconds?: number,
): AutoMoviePhysicsLooseSimulation.IProps {
  /** What rests on something keeps so much more, since it is known to within so much. */
  const near: number = readGarmentNear(thickness);
  const hangs: boolean = gravity.x !== 0 || gravity.y !== 0 || gravity.z !== 0;
  const cloth: IAutoMovieRigLooseSheet = {
    ...sheet,
    thickness: sheet.thickness + near,
    ...(sheet.panels && {
      panels: sheet.panels.map((panel) => ({
        ...panel,
        thickness: (panel.thickness ?? sheet.thickness) + near,
        ...(!hangs && panel.friction !== undefined && { friction: 0 }),
      })),
    }),
  };
  const always = { start: SECONDS.start, end: Infinity };
  const part: AutoMoviePhysicsLooseSimulation.IPart = {
    body: CLOTH,
    link: null,
    loose: 0,
  };
  function pointOf(point: number): AutoMoviePhysicsLooseSimulation.IEnd {
    return {
      type: "points",
      body: CLOTH,
      part: 0,
      points: Uint32Array.of(point),
      weights: Float64Array.of(1),
    };
  }
  const levelCloses: boolean = levels.some(({ particle, height, up = UP }) => {
    const [x, y, z] = [0, 1, 2].map((axis) => sheet.rest[3 * particle + axis]!) as [number, number, number];
    return Math.abs(x * up.x + y * up.y + z * up.z - height) > near;
  });
  const hasClosing: boolean = stitches.length > 0 || levelCloses;
  const closes: number = hasClosing
    ? seconds === undefined
      ? DRAWN
      : Math.min(DRAWN, seconds / 2)
    : 0;
  const slides = {
    type: "meets",
    friction: hangs ? friction : 0,
    restitution: 0,
  } as const;
  // Each triangle contributes at most three distinct edges. A sweep may compare
  // every point with every face and each unordered pair of edges, plus up to 7
  // coupled orthotropic reprojection passes when active holds are present.
  const corners: number = sheet.triangles.length;
  const points: number = sheet.rest.length / 3;
  const candidates: number = points * (corners /
    3) +
    corners * (corners -
    1) / 2;
  // comeToRest takes whole 60 Hz frames, then runLoose plays one more.
  const steps: number = (Math.ceil((seconds ?? 0.5) / SECONDS.end) +
    1) *
    (SECONDS.end /
    GARMENT_STEP);
  const holdPasses: number =
    stitches.length > 0 || levels.length > 0 || sheet.ties?.length
      ? 7 * meshSweepCost(corners, 0, points, 0)
      : 0;
  const perStep: number =
    meshSweepCost(corners, points * solids.length, points, candidates) +
      holdPasses;
  return {
    bodies: [{ body: CLOTH, rig: rigOf(cloth), loose: [0], shape: [], pieces: {
      body: CLOTH, interval: SECONDS, holder: -1, ...STANDS, coordinates: [], still: new Float64Array(0),
    } }],
    led: [
      { body: WORLD, link: 0, solid: null, material: null, move: STANDS },
      ...solids.map((solid, index): AutoMoviePhysicsLooseSimulation.ILed => ({
        body: WORLD, link: index + 1, solid, material: null, move: STANDS,
        ...(solid.clearance !== undefined && { clearance: solid.clearance }),
      })),
    ],
    holds: [
      ...stitches.map(([a, b], index): AutoMoviePhysicsLooseSimulation.IHold => ({
        statement: index, during: always, a: pointOf(a), b: pointOf(b), directions: EVERY, turns: false, closes, breaks: null,
      })),
      ...levels.map((
        { particle, height, up = UP },
        index,
      ): AutoMoviePhysicsLooseSimulation.IHold => ({
        statement: stitches.length + index, during: always, a: pointOf(particle),
        b: {
          type: "link", body: WORLD, link: 0,
          at: { position: { x: height * up.x, y: height * up.y, z: height * up.z }, rotation: STILL },
        },
        directions: Float64Array.of(up.x, up.y, up.z), turns: false, ...(closes > 0 ? { closes } : {}), breaks: null,
      })),
    ],
    contacts: [{ body: WORLD, link: null, loose: null }, part].map((
      other,
      index,
    ) => ({
      statement: stitches.length + levels.length + index, a: [part], b: [other], during: always, response: slides, resists: null, breaks: null,
    })),
    changes: [],
    laws: [],
    gravity,
    tolerance: { distance: near, angle: TURN, time: SECONDS.end },
    interval: SECONDS,
    start: "settled",
    ...(seconds !== undefined && { settling: hasClosing ? seconds - closes : seconds }),
    // The settling window is strictly bounded by `steps`, so scale the finite
    // operation budget to cover every sweep without cutting off stitching or drape.
    most: Math.max(MIN_GARMENT_BUDGET, steps * perStep),
  };
}

/** Lower finite operation budget floor for small garment settling meshes. */
const MIN_GARMENT_BUDGET: number = 10_000_000;

/** Bodies of the request: the cloth, and all on which it lies. */
const [CLOTH, WORLD]: readonly [number, number] = [0, 1];

/** Degrees that nobody sees at a cloth. A guess. */
const TURN: number = 1;

/** Seconds in which stitches are drawn together, before everything rests. Nobody sees that time. A guess. */
const DRAWN: number = 1 / 8;

/** The one frame that is played behind the rest. */
const SECONDS = { start: 0, end: 1 / 60 } as const;

const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
const UP = { x: 0, y: 1, z: 0 } as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

function still(
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as IAutoMovieStagedCurve["width"],
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  };
}

/** What stands at the origin of the world. */
const STANDS: AutoMoviePhysicsInfluencePreparing.IMove = {
  place: still("place", [0, 0, 0]),
  attitude: still("attitude", [0, 0, 0, 1]),
};

/** A rig that is nothing but its cloth. */
function rigOf(sheet: IAutoMovieRigLooseSheet): IAutoMovieResolvedRig {
  const { id } = sheet;
  return {
    rig: {
      type: "rig",
      id,
      links: [{ id: "root", mass: null, solids: [] }],
      loose: [sheet],
    },
    digest: id,
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [],
    sites: [],
    shares: [],
    couplings: [],
    ends: [],
    carriers: [],
    symmetries: [],
    mass: null,
  };
}
