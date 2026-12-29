import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { prepareClearancePart } from "./prepareClearancePart";
import { turnsInItself } from "./turnsInItself";

/**
 * Hold the parts of solids that are proven more than once, and the buffers for each set of links.
 *
 * What a proof reads of a link follows from its solids and the slack alone. So links of several sets
 * that have the same list of solids share it, whatever carries them and whatever their numbers are.
 * Only whether the turn of a link leaves its solids where they are hangs on the link too.
 *
 * Retention maps are bounded per slack and solid list; the shared `IClearanceWorkspace` is retained
 * across newly demanded links whenever its separation buffer capacity already covers them.
 */
export function prepareClearanceGrounds(): (
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
) => IClearanceGrounds {
  /** By the solids of a link, for each slack (bounded). */
  const shapes: Map<number, Map<readonly IAutoMovieRigSolid[], IShape>> = new Map();
  return (bodies) => {
    /** By link, for each slack (bounded). */
    const parts: Map<number, Map<number, IClearancePart>> = new Map();
    const parents: Int32Array = new Int32Array(bodies.links.length);
    for (let k: number = 0; k < bodies.links.length; ++k)
      parents[k] = bodies.links[k]!.parent;
    let still: Float64Array | null = null;
    const scratch: Float64Array = new Float64Array(3);
    let work: IClearanceWorkspace | null = null;
    let workEdges: number = 0;
    let workFaces: number = 0;
    let workCorners: number = 0;
    let workHasDisc: boolean = false;
    return {
      bodies,
      parents,
      partOf: (link, slack) => {
        let own: Map<number, IClearancePart> | undefined = recent(parts, slack);
        if (own === undefined) {
          if (parts.size >= MAX_SLACKS) {
            const oldest: number = parts.keys().next().value!;
            // Both sides of every retained overlap belong to the same proof
            // slack. Drop the bucket together, keeping the separation buffers.
            if (work !== null)
              for (const previous of parts.get(oldest)!.values())
                for (const solid of previous.solids) work.overlaps.delete(solid);
            parts.delete(oldest);
          }
          own = new Map();
          parts.set(slack, own);
        }
        let part: IClearancePart | undefined = own.get(link);
        if (part === undefined) {
          const known: Map<readonly IAutoMovieRigSolid[], IShape> = boundedSlackMap(
            shapes,
            slack,
          );
          const { solids } = bodies.links[link]!;
          let shape: IShape | undefined = recent(known, solids);
          if (shape === undefined) {
            shape = prepareClearancePart(bodies, link, slack);
            rememberBounded(known, MAX_SHAPES_PER_SLACK, solids, shape);
          }
          if (still === null) {
            still = new Float64Array(7 * bodies.links.length);
            for (let k: number = 0; k < bodies.links.length; ++k)
              still[7 * k + 6] = 1;
          }
          const shaped: IClearancePart = { ...shape, link, spins: false };
          part = {
            ...shape,
            link,
            // The part is fixed to its link, so any pose of the link tells. Here all of them stand in the world itself.
            spins: turnsInItself(bodies.links, link, shaped, still, scratch),
          };
          own.set(link, part);
          // Grow workspace only when a new solid exceeds existing separation buffer capacities;
          // otherwise register new solids in `overlaps` in place without cross-slack flattening.
          if (work !== null)
            for (const solid of part.solids) {
              if (work.overlaps.has(solid)) continue;
              if (
                solid.type === "convex" &&
                exceedsCapacity(solid.corners, workEdges, workFaces, workCorners, workHasDisc)
              ) {
                work = null;
                break;
              }
              work.overlaps.set(solid, new Set());
            }
        }
        return part;
      },
      workspace: () => {
        if (work === null) {
          const retained: Set<IClearanceSolid> = new Set();
          for (const bucket of parts.values())
            for (const part of bucket.values())
              for (const solid of part.solids) retained.add(solid);
          const allSolids: IClearanceSolid[] = [...retained];
          work = createClearanceWorkspace(allSolids);
          workEdges = 0;
          workFaces = 0;
          workCorners = 0;
          workHasDisc = false;
          for (let i: number = 0; i < allSolids.length; ++i) {
            const solid: IClearanceSolid = allSolids[i]!;
            if (solid.type === "convex") {
              const core = solid.corners;
              updateCoreCapacity(core);
              if (core.disc !== null) {
                workHasDisc = true;
                updateCoreCapacity(core.disc.outer);
              }
            }
          }
        }
        return work;
      },
    };

    function updateCoreCapacity(
      core: AutoMovieGeometrySeparationOperations.ISeparationCore,
    ): void {
      if (core.edges.length > workEdges) workEdges = core.edges.length;
      if (core.faces.length > workFaces) workFaces = core.faces.length;
      if (core.count > workCorners) workCorners = core.count;
    }
  };
}

/** Maximum distinct slack buckets retained by one `prepareClearanceGrounds` instance. */
const MAX_SLACKS: number = 64;

/** Maximum distinct solid lists retained per slack bucket. */
const MAX_SHAPES_PER_SLACK: number = 512;

/** What the solids of a link give, whatever carries it. */
type IShape = ReturnType<typeof prepareClearancePart>;

function exceedsCapacity(
  core: AutoMovieGeometrySeparationOperations.ISeparationCore,
  maxEdges: number,
  maxFaces: number,
  maxCorners: number,
  hasDisc: boolean,
): boolean {
  if (
    core.edges.length > maxEdges ||
    core.faces.length > maxFaces ||
    core.count > maxCorners
  )
    return true;
  if (core.disc !== null) {
    if (!hasDisc) return true;
    const outer = core.disc.outer;
    if (
      outer.edges.length > maxEdges ||
      outer.faces.length > maxFaces ||
      outer.count > maxCorners
    )
      return true;
  }
  return false;
}

function recent<K, V>(map: Map<K, V>, key: K): V | undefined {
  const value = map.get(key);
  if (value !== undefined && map.size > 1) {
    map.delete(key);
    map.set(key, value);
  }
  return value;
}

function rememberBounded<K, V>(map: Map<K, V>, max: number, key: K, value: V): void {
  if (map.size >= max && !map.has(key)) {
    const oldest: K | undefined = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

/** What is known for one slack (with bounded slack-bucket eviction). */
function boundedSlackMap<Key, Value>(
  known: Map<number, Map<Key, Value>>,
  slack: number,
): Map<Key, Value> {
  let own: Map<Key, Value> | undefined = recent(known, slack);
  if (own === undefined) {
    own = new Map();
    rememberBounded(known, MAX_SLACKS, slack, own);
  }
  return own;
}
