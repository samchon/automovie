import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import type { IRoundForm } from "./IRoundForm";
import { buildGroundTree } from "./buildGroundTree";
import { buildSurfaceTree } from "./buildSurfaceTree";
import { clearanceFinding } from "./clearanceFinding";
import { encloseCylinder } from "./encloseCylinder";
import { encloseLink } from "./encloseLink";
import { mendSurface } from "./mendSurface";
import { placeSurfaceCorners } from "./placeSurfaceCorners";
import { surfaceFault } from "./surfaceFault";

/**
 * Share valid solids and their local bounds within one immutable collection.
 *
 * Of a broken solid all that can be read is taken, and the link says what is wrong with it.
 * When `retain` is `false` (one-shot `prepare()`), cross-call retention maps and ball copies
 * are skipped while still deduplicating repeated solid references within that request.
 */
export function prepareClearanceSelections(
  retain: boolean = true,
): ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections> {
  let retainedKnown: Map<IAutoMovieRigSolid, IShape> | undefined;
  let singleLists: Map<IAutoMovieRigSolid, IPreparedList> | undefined;
  let singleAliases: Map<readonly IAutoMovieRigSolid[], IPreparedList> | undefined;
  let multiLists: Map<readonly IAutoMovieRigSolid[], IPreparedList> | undefined;
  // Every cylinder here has the same count of sides, so this holds one entry.
  let forms: Map<number, IRoundForm> | undefined;
  const recall = <K, V>(map: Map<K, V> | undefined, key: K): V | undefined => {
    if (!map) return undefined;
    const value = map.get(key);
    if (value !== undefined && map.size > 1) {
      map.delete(key);
      map.set(key, value);
    }
    return value;
  };
  const rememberBounded = <K, V>(map: Map<K, V>, max: number, key: K, value: V): void => {
    if (map.size >= max && !map.has(key)) {
      const oldest: K | undefined = map.keys().next().value;
      if (oldest !== undefined) map.delete(oldest);
    }
    map.set(key, value);
  };
  return ({ links: stated }, temporary) => {
    const producer: string = "AutoMoviePhysicsClearancePreparing.prepare";
    // A one-shot request indexes both unique solids and completed compound
    // rows in the same table. Row numbers never outlive these output arrays.
    let rows: Map<IAutoMovieRigSolid | readonly IAutoMovieRigSolid[], IShape | number> | undefined;
    const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
    const faults: (string | null)[] = new Array(stated.length).fill(null);
    const trees: (Float64Array | null)[][] = new Array(stated.length);
    const cores: (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[][] = new Array(stated.length);
    const balls = new Float64Array(4 * stated.length);
    const links: AutoMoviePhysicsClearancePreparing.ILink[] = new Array(stated.length);
    for (let link: number = 0; link < stated.length; ++link) {
      const own = stated[link]!;
      const { parent } = own;
      const isCarried: boolean = parent < link && parent >= -1;
      if (!isCarried)
        tell(link, {
          kind: "reference",
          segments: ["links", link, "parent"],
          value: parent,
          expected: "The number of a link that stands before it, or -1 for the world",
          reason: `Link ${link} is carried by ${parent}, which does not stand before it. It counts as carried by nothing.`,
          fix: "List each carrier before what it carries.",
        });
      // A carrier changes which turns matter, but never the local shape.
      const transient =
        temporary !== undefined &&
        temporary.size > 0 &&
        own.solids.some((solid) => temporary.has(solid));
      // Check empty and list identity before reading own.solids[0] so repeated singleton arrays are read once,
      // empty lists share one constant without retention, and all caches remain capacity-bounded.
      const isEmpty: boolean = own.solids.length === 0;
      const isSingle: boolean = !transient && own.solids.length === 1;
      let prior: IPreparedList | undefined = isEmpty
        ? EMPTY_PREPARED
        : !retain || transient
          ? undefined
          : isSingle
            ? recall(singleAliases, own.solids)
            : recall(multiLists, own.solids);
      const row = !retain && !transient && !isEmpty ? rows?.get(own.solids) : undefined;
      const single: IAutoMovieRigSolid | undefined =
        isSingle && prior === undefined && row === undefined ? own.solids[0] : undefined;
      // One-shot proofs key their parts by the prepared list. Reuse the first
      // singleton row even when the caller wraps its solid in a fresh array.
      const once = row ?? (!retain && single !== undefined ? rows?.get(single) : undefined);
      const first: number | undefined = typeof once === "number" ? once : once?.singleton;
      if (first !== undefined) {
        if (row === undefined) rows!.set(own.solids, first);
        links[link] = {
          ...own,
          parent: isCarried ? parent : -1,
          solids: links[first]!.solids,
        };
        trees[link] = trees[first]!;
        cores[link] = cores[first]!;
        balls.copyWithin(4 * link, 4 * first, 4 * first + 4);
        continue;
      }
      if (retain && single !== undefined) {
        prior = recall(singleLists, single);
        if (prior) rememberBounded(singleAliases ??= new Map(), MAX_SINGLE_ALIASES, own.solids, prior);
      }
      const solids: IAutoMovieRigSolid[] = prior?.solids ?? [];
      links[link] = { ...own, parent: isCarried ? parent : -1, solids };
      const linkTrees: (Float64Array | null)[] = prior?.trees ?? [];
      const linkCores: (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[] = prior?.cores ?? [];
      trees[link] = linkTrees;
      cores[link] = linkCores;
      if (prior) {
        balls.set(prior.ball, 4 * link);
        continue;
      }
      const start = errors.length;
      for (let number = 0; number < own.solids.length; ++number) {
        const solid = single !== undefined ? single : own.solids[number]!;
        const previous = temporary?.has(solid) ? undefined
          : retainedKnown ? recall(retainedKnown, solid)
          : single === undefined ? rows?.get(solid) : once;
        if (previous !== undefined && typeof previous !== "number") {
          // A shape first seen in a compound link has no singleton row yet.
          if (!retain && single !== undefined) previous.singleton = link;
          solids.push(solid);
          linkTrees.push(previous.tree);
          linkCores.push(previous.core);
          continue;
        }
        const size: number = leastSize(solid);
        if (size < 0) {
          tell(link, {
            kind: "range",
            segments: ["links", link, "solids", number],
            value: solid.id,
            expected: "A solid whose sizes are 0 or more",
            reason: `Solid ${solid.id} states a size of ${size} m, which is below 0.`,
            fix: "Give every size of the solid as 0 or more.",
          });
          continue;
        }
        if (solid.kind === "hull" && solid.points.length === 0) {
          tell(link, {
            kind: "range",
            segments: ["links", link, "solids", number],
            value: solid.id,
            expected: "A hull with at least one point",
            reason: `Solid ${solid.id} is a hull with no points.`,
            fix: "Give the hull at least one point.",
          });
          continue;
        }
        if (solid.kind === "mesh") {
          const corners: Float64Array = placeSurfaceCorners(solid);
          const fault: string | null = surfaceFault(solid, "positions", corners);
          if (fault !== null)
            tell(link, {
              kind: "range",
              segments: ["links", link, "solids", number],
              value: solid.id,
              expected: "Triangles that are a surface, and that bound a volume where the solid states it",
              reason: `Solid ${solid.id} ${fault}`,
              fix: "Repair the triangles, or state that the surface is open.",
            });
          const kept: ReturnType<typeof mendSurface> = fault === null
            ? { surface: solid, corners }
            : mendSurface(solid);
          if (kept)
            add(link, solids, kept.surface, buildSurfaceTree(kept.corners), fault === null);
          continue;
        }
        if (
          solid.kind !== "terrain" ||
          (solid.ground.depth === undefined &&
            (solid.ground.rule.kind === "constant" ||
            solid.ground.rule.kind === "plane"))
        ) {
          add(link, solids, solid, null);
          continue;
        }
        const before = errors.length;
        const ground: ReturnType<typeof buildGroundTree> = buildGroundTree(
          solid.ground,
          ({ value, expected, reason, fix }) => tell(link, {
            kind: "range",
            segments: ["links", link, "solids", number],
            value: typeof value === "number" || typeof value === "string" ||
              typeof value === "boolean" || value === null ? value : solid.id,
            expected,
            reason: `Solid ${solid.id}. ${reason}`,
            fix,
          }),
        );
        if (ground) add(link, solids, solid, ground.tree, ground.isWhole);
        if (!ground?.isWhole && errors.length === before)
          tell(link, {
            kind: "range",
            segments: ["links", link, "solids", number],
            value: solid.id,
            expected: "A ground whose height rule covers a boundary with an area",
            reason: `Solid ${solid.id} is a ground, and its height rule gives no face over the whole boundary.`,
            fix: "Give a boundary that lies within the extent of the rule.",
          });
      }
      const ball = balls.subarray(4 * link, 4 * link + 4);
      encloseLink(linkCores, linkTrees, ball, solids);
      if (!retain && !transient && !isEmpty && stated.length > 1 &&
          errors.length === start)
        rows!.set(own.solids, link);
      // Never retain transient links, partial repairs, or one-shot requests.
      if (retain && !transient && errors.length === start) {
        const saved: IPreparedList = { solids, trees: linkTrees, cores: linkCores, ball: ball.slice() };
        if (single !== undefined) {
          rememberBounded(singleLists ??= new Map(), MAX_SINGLE_LISTS, single, saved);
          rememberBounded(singleAliases ??= new Map(), MAX_SINGLE_ALIASES, own.solids, saved);
        } else {
          rememberBounded(multiLists ??= new Map(), MAX_MULTI_LISTS, own.solids, saved);
        }
      }
    }
    const value: AutoMoviePhysicsClearancePreparing.IPrepared = {
      links,
      balls,
      trees,
      cores,
      faults,
    };
    return errors.length > 0
      ? { success: false, value, errors }
      : { success: true, value };

    function tell(
      link: number,
      fault: Parameters<typeof clearanceFinding>[1],
    ): void {
      errors.push(clearanceFinding(producer, fault));
      faults[link] ??= fault.reason;
    }

    function add(
      link: number,
      solids: IAutoMovieRigSolid[],
      solid: IAutoMovieRigSolid,
      tree: Float64Array | null,
      valid: boolean = true,
    ): void {
      const form = core(solid);
      solids.push(solid);
      trees[link]!.push(tree);
      cores[link]!.push(form);
      // Broken shapes must produce diagnostics at each occurrence in the new order.
      if (valid && !temporary?.has(solid)) {
        if (retain) {
          rememberBounded(retainedKnown ??= new Map(), MAX_KNOWN_SOLIDS, solid, { tree, core: form });
        } else if (stated.length > 1 || stated[link]!.solids.length > 1) {
          rows ??= new Map();
          rows.set(solid, {
            tree,
            core: form,
            singleton: stated[link]!.solids.length === 1 ? link : undefined,
          });
        }
      }
    }

    function core(solid: IAutoMovieRigSolid): AutoMovieGeometrySeparationOperations.ISeparationCore | null {
      if (solid.kind === "mesh" || solid.kind === "terrain") return null;
      if (solid.kind === "cylinder") {
        forms ??= new Map();
        return encloseCylinder(solid, CYLINDER_SIDES, forms);
      }
      return AutoMovieGeometrySeparationOperations.prepareSeparationCore(solid);
    }
  };
}

/** Maximum retained individual solid shapes in a selection preparer. */
const MAX_KNOWN_SOLIDS: number = 1024;

/** Maximum retained singleton solid list entries in a selection preparer. */
const MAX_SINGLE_LISTS: number = 1024;

/** Maximum retained singleton wrapper-array aliases to bound memory without unbounded retention. */
const MAX_SINGLE_ALIASES: number = 256;

/** Maximum retained multi-solid wrapper-array entries to bound memory without unbounded retention. */
const MAX_MULTI_LISTS: number = 256;

/** Shared empty link preparation so fresh empty `solids: []` arrays are never retained. */
const EMPTY_PREPARED: IPreparedList = {
  solids: [],
  trees: [],
  cores: [],
  ball: new Float64Array(4),
};

interface IShape {
  readonly tree: Float64Array | null;
  readonly core: AutoMovieGeometrySeparationOperations.ISeparationCore | null;
  /** Row in this request only. Never set on retained shapes. */
  singleton?: number;
}

interface IPreparedList {
  readonly solids: IAutoMovieRigSolid[];
  readonly trees: (Float64Array | null)[];
  readonly cores: (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[];
  readonly ball: Float64Array;
}

/** The least size that a solid states, metres. One that states corners or a ground has none, which reads 0. */
function leastSize(solid: IAutoMovieRigSolid): number {
  switch (solid.kind) {
    case "box": {
      const { x, y, z } = solid.halfExtents;
      return Math.min(x, y, z);
    }
    case "sphere":
      return solid.radius;
    case "capsule":
    case "cylinder":
      return Math.min(solid.radius, solid.halfLength);
    case "hull":
    case "mesh":
    case "terrain":
      return 0;
  }
}
