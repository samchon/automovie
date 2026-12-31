import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { IRoundForm } from "./IRoundForm";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { prepareClearancePart } from "./prepareClearancePart";
import { turnsAboutLine } from "./turnsAboutLine";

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
  /** Only a cylinder prism changes when the proof slack changes. */
  const fixed: Map<readonly IAutoMovieRigSolid[], IShape> = new Map();
  const shapes: Map<number, Map<readonly IAutoMovieRigSolid[], IShape>> = new Map();
  return (bodies) => {
    /** By link, for each slack (bounded). */
    const parts: Map<number, Map<number, IClearancePart>> = new Map();
    const invariant: Map<number, IClearancePart> = new Map();
    const forms: Map<number, IRoundForm> = new Map();
    const parents: Int32Array = new Int32Array(bodies.links.length);
    for (let k: number = 0; k < bodies.links.length; ++k)
      parents[k] = bodies.links[k]!.parent;
    // The original symmetry axes do not depend on prism refinement.
    // Leave unrequested links at zero, and record a yes or no as +1 or -1.
    const symmetry: Int8Array = new Int8Array(bodies.links.length);
    let work: IClearanceWorkspace | null = null;
    let workEdges: number = 0;
    let workFaces: number = 0;
    let workCorners: number = 0;
    let workHasDisc: boolean = false;
    return {
      bodies,
      parents,
      partOf: (link, slack) => {
        const ready = invariant.get(link);
        if (ready !== undefined) return ready;
        let own: Map<number, IClearancePart> | undefined = recent(parts, slack);
        const cached = own?.get(link);
        if (cached !== undefined) return cached;
        const { solids, line } = bodies.links[link]!;
        // Only convex pairs have per-slack overlap history. Pure surfaces
        // keep one view, including the ground's prepared rings and walls.
        if (solids.every((solid) => solid.kind === "mesh" || solid.kind === "terrain"))
          own = invariant;
        if (own === undefined) {
          if (parts.size >= MAX_SLACKS) {
            const oldest: number = parts.keys().next().value!;
            // A retiring view can be either side of an overlap.
            if (work !== null) {
              const { overlaps } = work;
              for (const previous of parts.get(oldest)!.values())
                for (const solid of previous.solids) {
                  overlaps.delete(solid);
                  if (solid.type === "ground") work.releaseGround(solid);
                }
              for (const partners of overlaps.values())
                for (const partner of partners)
                  if (!overlaps.has(partner)) partners.delete(partner);
            }
            parts.delete(oldest);
          }
          own = new Map();
          parts.set(slack, own);
        }
        const part: IClearancePart = preparePart();
        own.set(link, part);
        // Grow the workspace only if the new core exceeds its capacity.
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
        return part;

        function preparePart(): IClearancePart {
          const known: Map<readonly IAutoMovieRigSolid[], IShape> =
            own === invariant ? fixed : boundedSlackMap(shapes, slack);
          let shape: IShape | undefined = recent(known, solids);
          if (shape === undefined) {
            const base = known === fixed ? undefined : recent(fixed, solids);
            if (base !== undefined) {
              // The workspace keys overlap history by the solid record.
              // Give a new slack fresh keys while keeping every core,
              // tree, hull, enclosing ball and symmetry axis by reference.
              shape = { ...base, solids: base.solids.map((solid) => ({ ...solid })) };
            } else {
              shape = prepareClearancePart(bodies, link, slack, forms);
              if (known !== fixed && !solids.some((solid) => solid.kind === "cylinder"))
                rememberBounded(fixed, MAX_SHAPES_PER_SLACK, solids, shape);
            }
            rememberBounded(known, MAX_SHAPES_PER_SLACK, solids, shape);
          }
          if (symmetry[link] === 0)
            symmetry[link] = turnsAboutLine(line, shape.axes) ? 1 : -1;
          return { ...shape, link, spins: symmetry[link] === 1 };
        }
      },
      workspace: () => {
        if (work === null) {
          const retained: Set<IClearanceSolid> = new Set();
          for (const part of invariant.values())
            for (const solid of part.solids) retained.add(solid);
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
