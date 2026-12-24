import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentTopology,
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSolidMesh,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { simulateLoose } from "../loose-simulation/simulateLoose";
import type { IGarmentLevel } from "./IGarmentLevel";
import { raiseSurface } from "./raiseSurface";
import { readGarmentNear } from "./readGarmentNear";
import { writeGarmentSheet } from "./writeGarmentSheet";

/**
 * Let a cloth, sewn or still in pieces, come to rest on what it is worn on.
 *
 * It is one loose sheet on surfaces that stand still. Nothing rubs, so the shape at rest does not depend on the way
 * there. What is stitched is drawn together and what is held stays at its level, both only as far as the cloth and
 * what lies below admit.
 *
 * @param topology The cloth. Its particles are the points of the sheet.
 * @param start World `XYZ` triples per particle.
 * @param obstacles What the cloth lies on, each with the least distance that its middle keeps.
 * @param stitches Pairs of particles that are drawn together.
 * @returns The places per particle, with everything that was found on the way.
 */
export function settleGarment(
  cut: Pick<IAutoMovieGarmentCut, "name" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  fabric: IAutoMovieGarmentFabric,
  start: Float64Array,
  obstacles: readonly IGarmentObstacle[],
  levels: readonly IGarmentLevel[],
  stitches: readonly (readonly [number, number])[],
  gravity: IAutoMovieVector3,
): IAutoMovieStagingResult<Float64Array, Float64Array> {
  const { thickness } = fabric;
  /** Metres that nobody sees at a cloth. What rests on something keeps so much more, since it is known to within them. */
  const near: number = readGarmentNear(thickness);
  const written: IAutoMovieRigLooseSheet = writeGarmentSheet(
    cut,
    topology,
    fabric,
    topology.particles.flatMap((particle) => [...start.subarray(3 * particle, 3 * particle + 3)]),
    cut.name,
    topology.masses.map((_, particle) => particle),
    [],
  );
  const sheet: IAutoMovieRigLooseSheet = {
    ...written,
    thickness: written.thickness + near,
    ...(written.panels && {
      panels: written.panels.map((panel) => ({ ...panel, thickness: (panel.thickness ?? written.thickness) + near })),
    }),
  };
  const solids: readonly IAutoMovieRigSolidMesh[] = obstacles.flatMap((obstacle, index) => {
    const raised: IAutoMovieRigSolidMesh | null = raiseSurface(
      obstacle,
      Math.max(0, obstacle.clearance + (near - thickness) / 2),
      `${index}`,
    );
    return raised ? [raised] : [];
  });
  const always = { start: SECONDS.start, end: Infinity };
  const cloth: AutoMoviePhysicsLooseSimulation.IPart = { body: CLOTH, link: null, loose: 0 };
  function pointOf(particle: number): AutoMoviePhysicsLooseSimulation.IEnd {
    return { type: "points", body: CLOTH, part: 0, points: Uint32Array.of(particle), weights: Float64Array.of(1) };
  }
  const slides = { type: "meets", friction: 0, restitution: 0 } as const;
  const answer = simulateLoose({
    bodies: [{ body: CLOTH, rig: rigOf(cut.name, sheet), loose: [0], shape: [], pieces: {
      body: CLOTH, interval: SECONDS, holder: -1, ...STANDS, coordinates: [], still: new Float64Array(0),
    } }],
    led: [
      { body: WORLD, link: 0, solid: null, material: null, move: STANDS },
      ...solids.map((solid, index) => ({ body: WORLD, link: index + 1, solid, material: null, move: STANDS })),
    ],
    holds: [
      ...stitches.map(([a, b], index): AutoMoviePhysicsLooseSimulation.IHold => ({
        statement: index, during: always, a: pointOf(a), b: pointOf(b), directions: EVERY, turns: false, closes: DRAWN, breaks: null,
      })),
      ...levels.map(({ particle, height }, index): AutoMoviePhysicsLooseSimulation.IHold => ({
        statement: stitches.length + index, during: always, a: pointOf(particle),
        b: { type: "link", body: WORLD, link: 0, at: { position: { x: 0, y: height, z: 0 }, rotation: STILL } },
        directions: UP, turns: false, closes: DRAWN, breaks: null,
      })),
    ],
    contacts: [{ body: WORLD, link: null, loose: null }, cloth].map((other, index) => ({
      statement: stitches.length + levels.length + index, a: [cloth], b: [other], during: always, response: slides, resists: null, breaks: null,
    })),
    changes: [],
    laws: [],
    gravity,
    tolerance: { distance: near, angle: TURN, time: SECONDS.end },
    interval: SECONDS,
    start: "settled",
    most: OPERATIONS,
  });
  const places: Float64Array = answer.value.end[0]?.places.slice() ?? start;
  return { ...answer, value: places };
}

/** Bodies of the request: the cloth, and all on which it lies. */
const [CLOTH, WORLD]: readonly [number, number] = [0, 1];

/** Degrees that nobody sees at a cloth. A guess. */
const TURN: number = 1;

/** Seconds in which stitches are drawn together, before everything rests. Nobody sees that time. */
const DRAWN: number = 1;

/** The one frame that is played behind the rest. */
const SECONDS = { start: 0, end: 1 / 60 } as const;

/** Counted operations after which the best state so far is taken. A guess, far above what a dressed figure takes. */
const OPERATIONS: number = 1_099_511_627_776;

const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
const UP: Float64Array = Float64Array.of(0, 1, 0);
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

function still(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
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
function rigOf(id: string, sheet: IAutoMovieRigLooseSheet): IAutoMovieResolvedRig {
  return {
    rig: {
      type: "rig", id, location: { file: "", line: 1, column: 1 },
      links: [{ id: "root", mass: null, solids: [] }], loose: [sheet],
    },
    digest: id,
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
  };
}
