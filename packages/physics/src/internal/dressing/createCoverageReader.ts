import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentStretchFit,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieModelProducts,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { GarmentCoverageMask } from "./GarmentCoverageMask";
import { garmentProjection } from "./garmentProjection";
import { garmentProjectionGrid } from "./garmentProjectionGrid";
import { garmentRegionPlanes } from "./garmentRegionPlanes";
import { prepareGarmentBounds } from "./prepareGarmentBounds";
import { prepareHollowDepth } from "./prepareHollowDepth";
import { readGarmentGap } from "./readGarmentGap";
import { sideOfGarmentBound } from "./sideOfGarmentBound";

/**
 * Prepare a binding-owned coverage reader that clips neutral triangles into
 * ordered rational patch templates once per region and clones those mutable
 * masks when a posed evaluation needs clipping.
 *
 * Invalid-bound findings remain positioned at the exact triangle where they
 * occur so earlier posed failures still report in original order. A complete
 * direct cover can be reused when the posed face and all eligible panels
 * are unchanged and no contributor callback is requested. Hollow depth
 * always uses the current skin and draw buffers.
 */
export function createCoverageReader(
  wearer: IAutoMovieModelProducts["wearer"],
  layers: readonly IAutoMovieGarmentStretchFit.ILayer[],
  coverage: IAutoMovieGarmentCoverage,
  selected?: ReadonlySet<number>,
  privateCharts?: readonly Float64Array[],
): (
  skin: ArrayLike<number>,
  buffers: readonly ArrayLike<number>[],
  covered?: (triangle: number, layer: string) => void,
  bare?: Describe,
  work?: IAutoMovieWorkObserver,
) => IAutoMovieGarmentStretchFit.IReport {
  const { minimum, maximum } = coverage.standoff;
  const indices: ArrayLike<number> = wearer.indices;
  const range: IAutoMovieGarmentCoverage["standoff"] = { minimum, maximum };
  const regions: IRegion[] = coverage.regions.map(
    (region): IRegion => ({
      region,
      eligible: layers.flatMap(({ name }, i) =>
        region.by.includes(name) ? [i] : [],
      ),
      entries: [],
    }),
  );
  let ready: boolean = false;
  const requested = regions.filter(({ eligible }) => eligible.length);
  // Keep the initial split only until a valid refit carries that topology.
  const baseHierarchies: (IAutoMovieMeshQueryHierarchy<IBaseClothFace> | undefined)[] = [];
  let emptyHierarchy: IAutoMovieMeshQueryHierarchy<IClothFace> | undefined;

  // Keep one immutable refit per reached layer. A direct coverage proof
  // retains only its version token, never a superseded hierarchy.
  const last: {
    readonly corners: readonly number[][];
    readonly root: IAutoMovieMeshQueryHierarchy<IClothFace>;
    readonly version: object;
  }[] = [];

  /** Defer the neutral sweep until a valid draw asks for a covered region. */
  function prepareNeutral(observer?: IAutoMovieWorkObserver): void {
    const active = requested.map(
      ({ region, entries }) => ({
        entries,
        parts: region.parts.map((part) => {
          const bounds: ReturnType<typeof prepareGarmentBounds> = prepareGarmentBounds(
            wearer.joints,
            part,
          );
          return { part, bounds, sides: (bounds ?? []).map(sideOfGarmentBound) };
        }),
        failed: false,
      }),
    );
    for (let i: number = 0; i < indices.length; i += 3) {
      if (
        selected &&
        !selected.has(indices[i]!) &&
        !selected.has(indices[i + 1]!) &&
        !selected.has(indices[i + 2]!)
      )
        continue;
      const neutral: number[] = triangle(wearer.positions, indices, i, observer);
      let grid: bigint[] | undefined;
      for (const work of active) {
        if (work.failed) continue;
        const remaining: GarmentCoverageMask = new GarmentCoverageMask();
        const patches: IPatch[] = [];
        for (const { part, bounds, sides } of work.parts) {
          if (!bounds) {
            const reason: string =
              "The wearer has no way between the joints " +
              part.bounds
                .map(({ from, to }) => `${from.join(" + ")} and ${to.join(" + ")}`)
                .join(", ") +
              ".";
            work.entries.push({ type: "invalid", reason });
            work.failed = true;
            break;
          }
          if (remaining.empty()) continue;
          // A single outside plane excludes the whole part, even after an uncertain side.
          let outside = false;
          let near: typeof bounds | undefined;
          for (let at = 0; at < sides.length; ++at) {
            const side = sides[at]!(neutral);
            if (side === -1) {
              outside = true;
              break;
            }
            if (side === 0) {
              near ??= [];
              near.push(bounds[at]!);
            }
          }
          if (outside) continue;
          if (near)
            grid ??=
              AutoMovieGeometryBinary64Operations.finiteBinary64Grid([...neutral, 1]);
          const mask: GarmentCoverageMask =
            remaining.take(
              near
                ? garmentRegionPlanes(wearer.joints, neutral, part, near, grid)!
                : [],
            );
          if (!mask.empty()) patches.push({ mask, fraction: mask.fraction() });
        }
        if (!work.failed && patches.length)
          work.entries.push({ type: "patches", offset: i, patches });
      }
      if (active.every((work) => work.failed)) break;
    }
    ready = true;
  }

  return (
    skin: ArrayLike<number>,
    buffers: readonly ArrayLike<number>[],
    covered?: (triangle: number, layer: string) => void,
    bare?: Describe,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieGarmentStretchFit.IReport => {
    if (!regions.length) return { regions: [], success: true };
    // Preflight the draw before touching any neutral coordinates. Invalid
    // requests must neither prepare geometry nor consume a trial budget.
    const refusal = minimum < 0 || maximum < minimum || maximum === Infinity
      ? "Invalid standoff."
      : skin.length !== wearer.positions.length || layers.length !== buffers.length
        ? "Incompatible draw buffers."
        : null;
    if (!ready && !refusal && requested.length) {
      try {
        prepareNeutral(work);
      } catch (error) {
        for (const item of regions) item.entries.length = 0;
        throw error;
      }
    }
    const prepared = new Map<number, IAutoMovieMeshQueryHierarchy<IClothFace> | null>();
    const versions: object[] = [];
    const depths = new Map<string, ReturnType<typeof prepareHollowDepth>>();
    /** The depth of a hollow in the skin on which these layers rest. */
    function hollow(
      roots: readonly IAutoMovieMeshQueryHierarchy<IClothFace>[],
    ): (face: readonly number[]) => number {
      // An empty panel has no support. Reject distant rows using the same
      // closed differences as near(), checking X first so remote rows still
      // read only their first separated coordinate.
      let lowX: number = Infinity;
      let highX: number = -Infinity;
      let lowY: number = Infinity;
      let highY: number = -Infinity;
      let lowZ: number = Infinity;
      let highZ: number = -Infinity;
      for (const root of roots) {
        lowX = Math.min(lowX, root.low[0]!);
        highX = Math.max(highX, root.high[0]!);
        lowY = Math.min(lowY, root.low[1]!);
        highY = Math.max(highY, root.high[1]!);
        lowZ = Math.min(lowZ, root.low[2]!);
        highZ = Math.max(highZ, root.high[2]!);
      }
      if (lowX > highX) return () => 0;
      const worn: number[] = [];
      const at: number[] = [0, 0, 0];
      const point: Box = { low: at, high: at };
      const release = work?.reserve(3 * Float64Array.BYTES_PER_ELEMENT);
      try {
        const weights = new Float64Array(3);
        const pending: IAutoMovieMeshQueryHierarchy<IClothFace>[] = [];
        for (let i: number = 0; i < skin.length; i += 3) {
          const x: number = skin[i]!;
          if (lowerSum(lowX, -x) > maximum || lowerSum(x, -highX) > maximum) continue;
          const y: number = skin[i + 1]!;
          if (lowerSum(lowY, -y) > maximum || lowerSum(y, -highY) > maximum) continue;
          const z: number = skin[i + 2]!;
          if (lowerSum(lowZ, -z) > maximum || lowerSum(z, -highZ) > maximum) continue;
          at[0] = x;
          at[1] = y;
          at[2] = z;
          for (const root of roots)
            if (touches(root, point, maximum, pending, weights, work)) {
              worn.push(x, y, z);
              break;
            }
        }
      } finally {
        release?.();
      }
      return prepareHollowDepth(worn);
    }
    function panel(
      layer: number,
    ): IAutoMovieMeshQueryHierarchy<IClothFace> | null {
      const known = prepared.get(layer);
      if (known !== undefined) return known;
      const triangles = layers[layer]!.indices;
      if (triangles.length === 0) {
        emptyHierarchy ??= AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy<IClothFace>(
          [],
        );
        prepared.set(layer, emptyHierarchy);
        return emptyHierarchy;
      }
      const buf = buffers[layer]!;
      const previous = last[layer];
      let base: IAutoMovieMeshQueryHierarchy<IBaseClothFace> | undefined =
        previous?.root ?? baseHierarchies[layer];
      let first: number[][] | undefined;
      if (base === undefined) {
        // Only the fit's private zero-translation draw owns the neutral corners.
        // Public callers can mutate even an identical buffer between reads.
        if (privateCharts && privateCharts[layer] === buf) first = [];
        base = buildBaseHierarchy(layers[layer]!.positions, triangles, first, work);
        if (!base && !first) {
          // The first draw supplies a split when the neutral mesh has none.
          // The same corners supply the first refit and the comparison on the next draw.
          first = [];
          base = buildBaseHierarchy(buf, triangles, first, work);
        }
        if (!base) {
          prepared.set(layer, null);
          return null;
        }
        baseHierarchies[layer] = base;
      }
      let corners = first;
      if (previous) {
        // Read each corner once. A changed suffix and the unchanged prefix
        // supply the refit without rereading a mutable draw buffer.
        for (let j = 0; j < triangles.length; j += 3) {
          const old = previous.corners[j / 3]!;
          const row = triangle(buf, triangles, j, work, old);
          if (row === old && !corners) continue;
          corners ??= previous.corners.slice(0, j / 3);
          corners.push(row);
        }
        if (!corners) {
          versions[layer] = previous.version;
          prepared.set(layer, previous.root);
          return previous.root;
        }
      }
      const snapshot: number[][] = corners ?? [];
      let invalid: boolean = false;
      work?.debit("operations");
      const hierarchy: IAutoMovieMeshQueryHierarchy<IClothFace> =
        AutoMovieGeometryMeshQueryHierarchyOperations.refitMeshQueryHierarchy(
          base,
          (entry: IBaseClothFace | IClothFace): IClothFace => {
            const { ordinal } = entry;
            if (first) return { ...entry, cloth: first[ordinal / 3]! };
            const index = ordinal / 3;
            snapshot[index] ??= triangle(buf, triangles, ordinal, work);
            const cloth: number[] = snapshot[index]!;
            // Only nine Object.is matches keep this array. Its previous
            // box and exact grid depend on no other face or skin pose.
            if ("cloth" in entry && entry.cloth === cloth) return entry;
            // A drawn coordinate can overflow on conversion to Float32.
            for (let k: number = 0; k < 9; ++k)
              if (Math.abs(cloth[k]!) === Infinity) invalid = true;
            const { low, high } = box(cloth);
            return {
              cloth,
              low,
              high,
              ordinal,
              centre: low.map((lo, k) => lo / 2 + high[k]! / 2),
            };
          },
        );
      if (!invalid) {
        const version = {};
        versions[layer] = version;
        last[layer] = { corners: snapshot, root: hierarchy, version };
        baseHierarchies[layer] = undefined;
      }
      const result = invalid ? null : hierarchy;
      prepared.set(layer, result);
      return result;
    }
    function measure(
      { region, eligible, entries }: IRegion,
      index: number,
    ): IAutoMovieGarmentStretchFit.IRegion {
      const name: string = region.name;
      function refuse(reason: string): IAutoMovieGarmentStretchFit.IRegion {
        return {
          name,
          success: false,
          required: 0,
          uncovered: 0,
          unresolved: 0,
          reason,
        };
      }
      if (refusal) return refuse(refusal);
      if (!eligible.length)
        return refuse("No layer covers the requested region.");
      let roots: IAutoMovieMeshQueryHierarchy<IClothFace>[] | undefined;
      let depth: ReturnType<typeof prepareHollowDepth> | undefined;
      let required: number = 0;
      let uncovered: number = 0;
      let unresolved: number = 0;
      let directVersions: object[] | undefined;
      let worst: IUncovered | undefined;
      let boundary: IBoundary | undefined;
      for (const entry of entries) {
        if (entry.type === "invalid") return refuse(entry.reason);
        const i: number = entry.offset;
        const prior = covered ? undefined : entry.direct;
        const face: number[] = triangle(skin, indices, i, work, prior?.face);
        // Direct cover depends only on this posed face and its panels.
        // Preserve the original accumulation order across region patches.
        if (prior && face === prior.face &&
            eligible.every((layer, at) => panel(layer) && versions[layer] === prior.versions[at])) {
          for (const patch of entry.patches) required += prior.area * patch.fraction;
          continue;
        }
        const x: number = face[3]! - face[0]!;
        const y: number = face[4]! - face[1]!;
        const z: number = face[5]! - face[2]!;
        const u: number = face[6]! - face[0]!;
        const v: number = face[7]! - face[1]!;
        const w: number = face[8]! - face[2]!;
        const fnx: number = y * w - z * v;
        const fny: number = z * u - x * w;
        const fnz: number = x * v - y * u;
        const twiceArea: number = AutoMovieGeometryMath.hypot(fnx, fny, fnz);
        const area: number = twiceArea / 2;
        // Detects arithmetic overflow in the posed triangle area.
        if (!(area > 0 && area < Infinity))
          return refuse("Degenerate posed skin face.");
        for (const patch of entry.patches) required += area * patch.fraction;
        const patches: GarmentCoverageMask[] = entry.patches.map(
          ({ mask }): GarmentCoverageMask => mask.clone(),
        );
        const pending: IPossible[] = [];
        let direct: Project | undefined;
        const bounds = box(face);
        // Each cross-product component has error at most 2^-44 A²
        // (prepareGarmentPlace), plus subnormal rounding. Normalizing
        // magnifies a vector error by at most 2 / |computed cross|.
        // Four covers twice sqrt(3), with excess for the rounded bound.
        const edge = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(u), Math.abs(v), Math.abs(w));
        // Scale before squaring so large representable products survive.
        // A subnormal norm cannot bound the relative error of normalization.
        const component = upperSum(upperProduct(256 * Number.EPSILON * edge, edge), 16 * Number.MIN_VALUE);
        const directionError = twiceArea < Number.MIN_VALUE / Number.EPSILON ? Infinity : upperDiv(4 * component, twiceArea);
        const directPrism: Box | null = prismBounds(
          bounds,
          fnx / twiceArea,
          fny / twiceArea,
          fnz / twiceArea,
          directionError,
          minimum,
          maximum,
        );
        for (const layer of eligible) {
          const root = panel(layer);
          if (!root) return refuse("Nonfinite garment triangle.");
          // A later panel still needs validation and a version for replay,
          // but there is no remaining area for its tree to cover.
          if (patches.every((patch) => patch.empty())) continue;
          const list: IClothFace[] = directPrism
            ? candidatesInBox(root, directPrism, work)
            : candidates(root, bounds, maximum, work);
          for (const candidate of list) {
            if (
              patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
            )
              break;
            work?.debit("operations");
            direct ??= garmentProjection(face, range);
            const projection: ReturnType<Project> = direct(
              candidate.cloth,
              () => gridOf(candidate),
            );
            if (projection === null) continue;
            if (projection.possible)
              pending.push({
                planes: projection.possible, layer, panel: candidate.ordinal / 3,
                limit: range.maximum,
              });
            for (const patch of patches)
              if (!patch.take(projection.planes).empty())
                covered?.(i / 3, layers[layer]!.name);
          }
        }
        let extra: number = 0;
        if (patches.every((patch) => patch.empty())) {
          if (!covered && eligible.every((layer) => versions[layer] !== undefined)) {
            directVersions ??= eligible.map((layer) => versions[layer]!);
            entry.direct = { face, area, versions: directVersions };
          }
          continue;
        } else {
          // The direct pass validated every eligible panel for this draw.
          // Its prepared roots stay fixed, but each face has its own depth.
          roots ??= eligible.map((layer) => prepared.get(layer)!);
          if (!depth) {
            const worn = eligible.join();
            depth = depths.get(worn);
            if (!depth) depths.set(worn, depth = hollow(roots));
          }
          extra = depth(face);
          if (extra > 0) {
            const range: IAutoMovieGarmentCoverage["standoff"] = {
              minimum,
              maximum: maximum + extra,
            };
            const hollowLimit: number = upperSum(maximum, extra);
            const hollowPrism: Box | null = prismBounds(
              bounds,
              fnx / twiceArea,
              fny / twiceArea,
              fnz / twiceArea,
              directionError,
              minimum,
              hollowLimit,
            );
            let bridge: Project | undefined;
            for (const [at, layer] of eligible.entries()) {
              if (patches.every((patch) => patch.empty())) break;
              const list: IClothFace[] = hollowPrism
                ? candidatesInBox(roots[at]!, hollowPrism, work)
                : candidates(roots[at]!, bounds, hollowLimit, work);
              for (const candidate of list) {
                if (
                  patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
                )
                  break;
                // Across a hollow, cloth that shows its inside covers another
                // limb.
                if (facingWithNormal(fnx, fny, fnz, candidate.cloth) <= 0) continue;
                work?.debit("operations");
                bridge ??= garmentProjection(face, range);
                const projection: ReturnType<Project> = bridge(
                  candidate.cloth,
                  () => gridOf(candidate),
                );
                if (projection === null) continue;
                if (projection.possible)
                  pending.push({
                    planes: projection.possible, layer, panel: candidate.ordinal / 3,
                    limit: range.maximum,
                  });
                for (const patch of patches)
                  if (!patch.take(projection.planes).empty())
                    covered?.(i / 3, layers[layer]!.name);
              }
            }
          }
        }
        const before: number = uncovered;
        for (const patch of patches) {
          for (const projection of pending) {
            const uncertain: GarmentCoverageMask = patch.take(
              projection.planes,
            );
            if (!uncertain.empty()) {
              const amount: number = area * uncertain.fraction();
              if (!(amount > 0)) return refuse("Unrepresentable unresolved area.");
              unresolved += amount;
              // Later panels may certify a strip. Only describe what survived
              // all direct and hollow cuts, separately from a proven gap.
              if (bare && amount > (boundary?.amount ?? 0)) {
                const { layer, panel, limit } = projection;
                boundary = { amount, triangle: i / 3, depth: extra, layer, panel, limit };
              }
            }
          }
          if (!patch.empty()) {
            const amount: number = area * patch.fraction();
            if (amount > 0) uncovered += amount;
            else return refuse("Unrepresentable uncovered area.");
          }
        }
        if (uncovered - before > (worst?.amount ?? 0))
          worst =
            { face, amount: uncovered - before, triangle: i / 3, depth: extra, required: entry.patches, patches };
      }
      // Detects arithmetic overflow in the integrated required area.
      if (required <= 0 || required === Infinity)
        return refuse("No measurable required area.");
      const detail = boundary
        ? ` Largest unresolved strip of ${boundary.amount} square metres on skin triangle ${boundary.triangle} ` +
          `against ${layers[boundary.layer]!.name} triangle ${boundary.panel} between the inner and outer ` +
          `cuts for standoff [${minimum}, ${boundary.limit}] m.`
        : "";
      if (boundary && !worst) bare?.(index, boundary.triangle, boundary.depth, detail.trim());
      return {
        name,
        success: uncovered === 0 && unresolved === 0,
        required,
        uncovered,
        unresolved,
        reason: null,
        ...(worst && { bare: tellBare(index, worst, eligible, detail) }),
      };
    }
    /** Where the skin is uncovered, and the nearest of the cloths that should cover it. */
    function tellBare(
      index: number,
      worst: IUncovered,
      eligible: readonly number[],
      detail: string,
    ): IAutoMovieGarmentStretchFit.IBare {
      // Every eligible panel was refitted before this face was judged.
      const { face, triangle, depth } = worst;
      const panels = eligible.map((id) => prepared.get(id)!);
      const bridge = depth > 0 ? maximum + depth : 0;
      work?.debit("operations");
      const middle = readGarmentGap(face, panels, bridge);
      const { at: [x, y, z], gap } = middle;
      if (bare) {
        const missed = worst.patches.some((patch) => patch.containsCentre());
        const centre: string = missed
          ? "in the uncovered area"
          : worst.required.some(({ mask }) => mask.containsCentre())
            ? "in the required area outside the uncovered part"
            : "outside the required area";
        const rows: number[] = [
          indices[3 * triangle]!,
          indices[3 * triangle + 1]!,
          indices[3 * triangle + 2]!,
        ];
        const chosen: number = selected
          ? rows.filter((row) => selected.has(row)).length
          : 3;
        function describe({ panel, layer }: ReturnType<typeof readGarmentGap>): string {
          if (!panel) return "No nearby cloth face on the normal.";
          const outward = facing(face, panel.cloth) > 0;
          const limit = outward ? maximum + depth : maximum;
          return `${layers[eligible[layer]!]!.name} triangle ${panel.ordinal / 3} faces ${outward ? "out" : "in"} with a limit of ${limit} m.`;
        }
        // Keep the declared centre measurement. When the centre misses
        // the uncovered part, give one point on that part as well.
        let sample = "";
        if (!missed) {
          const weights = worst.patches.find((patch) => !patch.empty())!.interior();
          work?.debit("operations");
          const point = readGarmentGap(face, panels, bridge, weights);
          const distance = point.gap === null ? "" : ` signed cloth gap ${point.gap} m.`;
          sample = ` Uncovered sample at (${point.at.join(", ")}) m.${distance} ${describe(point)}`;
        }
        bare(index, triangle, depth,
          `Skin triangle ${triangle}, standoff [${minimum}, ${maximum}] m, ` +
          `hollow depth ${depth} m, maximum for outward-facing cloth ${maximum + depth} m. ` +
          `Rows ${rows.join(", ")} (${chosen} selected), ${worst.amount} square metres uncovered. ` +
          `The triangle centre is ${centre}. ${describe(middle)}${sample}${detail}`);
      }
      return { at: { x, y, z }, gap };
    }
    const measured: IAutoMovieGarmentStretchFit.IRegion[] = regions.map(
      measure,
    );
    return {
      regions: measured,
      success: measured.every(
        (region: IAutoMovieGarmentStretchFit.IRegion): boolean => region.success,
      ),
    };
  };
}

type Project = ReturnType<typeof garmentProjection>;

/** Zero-based region and skin triangle, hollow depth in metres and the limit on the nearest panel. */
type Describe = (
  region: number,
  triangle: number,
  depth: number,
  detail: string,
) => void;

interface IPanelCut {
  readonly layer: number;
  readonly panel: number;
  readonly limit: number;
}

interface IPossible extends IPanelCut {
  readonly planes: NonNullable<ReturnType<Project>>["planes"];
}

interface IBoundary extends IPanelCut {
  readonly triangle: number;
  readonly depth: number;
  readonly amount: number;
}

interface IUncovered {
  readonly face: number[];
  readonly amount: number;
  readonly triangle: number;
  readonly depth: number;
  readonly required: readonly IPatch[];
  readonly patches: readonly GarmentCoverageMask[];
}

interface IRegion {
  readonly region: IAutoMovieGarmentCoverage.IRegion;
  readonly eligible: readonly number[];
  readonly entries: NeutralEntry[];
}

interface IPatch {
  readonly mask: GarmentCoverageMask;
  readonly fraction: number;
}

type NeutralEntry =
  | {
      readonly type: "patches";
      readonly offset: number;
      direct?: { readonly face: number[]; readonly area: number; readonly versions: readonly object[] };
      readonly patches: readonly IPatch[];
    }
  | {
      readonly type: "invalid";
      readonly reason: string;
    };

interface IBaseClothFace extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly ordinal: number;
}

interface IClothFace extends IBaseClothFace {
  readonly cloth: number[];
  grid?: ReturnType<typeof garmentProjectionGrid>;
}

/** Only a face reached in this refit needs exact coordinates. */
function gridOf(face: IClothFace): ReturnType<typeof garmentProjectionGrid> {
  face.grid ??= garmentProjectionGrid(face.cloth);
  return face.grid;
}

function buildBaseHierarchy(
  positions: ArrayLike<number>,
  triangles: readonly number[],
  first?: number[][],
  work?: IAutoMovieWorkObserver,
): IAutoMovieMeshQueryHierarchy<IBaseClothFace> | undefined {
  if (triangles.length === 0) return undefined;
  const entries: IBaseClothFace[] = [];
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let j: number = 0; j < triangles.length; j += 3) {
    const i0: number = 3 * triangles[j]!;
    const i1: number = 3 * triangles[j + 1]!;
    const i2: number = 3 * triangles[j + 2]!;
    if (
      i0 + 2 >= positions.length ||
      i1 + 2 >= positions.length ||
      i2 + 2 >= positions.length
    )
      return undefined;
    const cloth: number[] = triangle(positions, triangles, j, work);
    // The fallback draw can have overflowed during conversion to Float32.
    for (let k: number = 0; k < 9; ++k)
      if (Math.abs(cloth[k]!) === Infinity) return undefined;
    const { low, high } = box(cloth);
    first?.push(cloth);
    if (low[0]! < minX) minX = low[0]!;
    if (low[1]! < minY) minY = low[1]!;
    if (low[2]! < minZ) minZ = low[2]!;
    if (high[0]! > maxX) maxX = high[0]!;
    if (high[1]! > maxY) maxY = high[1]!;
    if (high[2]! > maxZ) maxZ = high[2]!;
    entries.push({
      ordinal: j,
      low,
      high,
      centre: low.map((lo, k) => lo / 2 + high[k]! / 2),
    });
  }
  if (!first && maxX <= minX && maxY <= minY && maxZ <= minZ)
    return undefined;
  work?.debit("operations");
  return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
    entries,
  );
}

type Box = Pick<IClothFace, "low" | "high">;

function triangle(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  at: number,
  work?: IAutoMovieWorkObserver,
  previous?: number[],
): number[] {
  if (work) {
    const width = indices instanceof Uint32Array ? 4 : indices instanceof Uint16Array ? 2 : 8;
    work.debit("operations", 9);
    work.debit("traversed", 3 * width + 9 * (positions instanceof Float32Array ? 4 : 8) + 9 * 8);
  }
  if (previous) {
    let changed: number[] | undefined;
    for (let corner = 0; corner < 3; ++corner) {
      const start = 3 * indices[at + corner]!;
      for (let axis = 0; axis < 3; ++axis) {
        const index = 3 * corner + axis;
        const value = positions[start + axis]!;
        if (!changed && !Object.is(value, previous[index])) changed = previous.slice(0, index);
        if (changed) changed.push(value);
      }
    }
    return changed ?? previous;
  }
  const a: number = 3 * indices[at]!;
  const b: number = 3 * indices[at + 1]!;
  const c: number = 3 * indices[at + 2]!;
  return [
    positions[a]!,
    positions[a + 1]!,
    positions[a + 2]!,
    positions[b]!,
    positions[b + 1]!,
    positions[b + 2]!,
    positions[c]!,
    positions[c + 1]!,
    positions[c + 2]!,
  ];
}

function box(xyz: number[]): Box {
  const x0: number = xyz[0]!;
  const y0: number = xyz[1]!;
  const z0: number = xyz[2]!;
  const x1: number = xyz[3]!;
  const y1: number = xyz[4]!;
  const z1: number = xyz[5]!;
  const x2: number = xyz[6]!;
  const y2: number = xyz[7]!;
  const z2: number = xyz[8]!;
  return {
    low: [Math.min(x0, x1, x2), Math.min(y0, y1, y2), Math.min(z0, z1, z2)],
    high: [Math.max(x0, x1, x2), Math.max(y0, y1, y2), Math.max(z0, z1, z2)],
  };
}

/**
 * Conservative AABB of the extruded ray prism `{ Q + t * n : Q in face, t in [min, max] }`.
 * Any cloth triangle intersecting the prism must overlap this box. Returns null if
 * any bound would overflow or become non-finite, falling back to isotropic culling.
 */
function prismBounds(
  faceBox: Box,
  nx: number,
  ny: number,
  nz: number,
  directionError: number,
  minimum: number,
  maximum: number,
): Box | null {
  // A projected normal or an unbounded interval cannot give a bounded extrusion.
  if (
    AutoMovieGeometryMath.overflowsBinary64(nx) ||
    AutoMovieGeometryMath.overflowsBinary64(ny) ||
    AutoMovieGeometryMath.overflowsBinary64(nz) ||
    AutoMovieGeometryMath.overflowsBinary64(minimum) ||
    AutoMovieGeometryMath.overflowsBinary64(maximum) ||
    !(directionError < 1)
  )
    return null;
  const pad: number = upperProduct(maximum, directionError);
  if (AutoMovieGeometryMath.overflowsBinary64(pad)) return null;
  const { signedProductLower, signedProductUpper } = AutoMovieGeometryBinary64Operations;
  const lowX: number = lowerSum(
    lowerSum(
      faceBox.low[0]!,
      Math.min(signedProductLower(minimum, nx), signedProductLower(maximum, nx)),
    ),
    -pad,
  );
  const lowY: number = lowerSum(
    lowerSum(
      faceBox.low[1]!,
      Math.min(signedProductLower(minimum, ny), signedProductLower(maximum, ny)),
    ),
    -pad,
  );
  const lowZ: number = lowerSum(
    lowerSum(
      faceBox.low[2]!,
      Math.min(signedProductLower(minimum, nz), signedProductLower(maximum, nz)),
    ),
    -pad,
  );
  const highX: number = upperSum(
    upperSum(
      faceBox.high[0]!,
      Math.max(signedProductUpper(minimum, nx), signedProductUpper(maximum, nx)),
    ),
    pad,
  );
  const highY: number = upperSum(
    upperSum(
      faceBox.high[1]!,
      Math.max(signedProductUpper(minimum, ny), signedProductUpper(maximum, ny)),
    ),
    pad,
  );
  const highZ: number = upperSum(
    upperSum(
      faceBox.high[2]!,
      Math.max(signedProductUpper(minimum, nz), signedProductUpper(maximum, nz)),
    ),
    pad,
  );
  // Extrusion or padding can overflow the rounded endpoints.
  if (
    AutoMovieGeometryMath.overflowsBinary64(lowX) ||
    AutoMovieGeometryMath.overflowsBinary64(lowY) ||
    AutoMovieGeometryMath.overflowsBinary64(lowZ) ||
    AutoMovieGeometryMath.overflowsBinary64(highX) ||
    AutoMovieGeometryMath.overflowsBinary64(highY) ||
    AutoMovieGeometryMath.overflowsBinary64(highZ)
  )
    return null;
  return {
    low: [lowX, lowY, lowZ],
    high: [highX, highY, highZ],
  };
}

/** Whether two boxes overlap along every axis. */
function overlaps(a: Box, b: Box): boolean {
  return (
    a.low[0]! <= b.high[0]! &&
    b.low[0]! <= a.high[0]! &&
    a.low[1]! <= b.high[1]! &&
    b.low[1]! <= a.high[1]! &&
    a.low[2]! <= b.high[2]! &&
    b.low[2]! <= a.high[2]!
  );
}

/** Whether two boxes come within a distance along every axis using outward-rounded gap bounds. */
function near(a: Box, b: Box, maximum: number): boolean {
  return (
    lowerSum(a.low[0]!, -b.high[0]!) <= maximum &&
    lowerSum(b.low[0]!, -a.high[0]!) <= maximum &&
    lowerSum(a.low[1]!, -b.high[1]!) <= maximum &&
    lowerSum(b.low[1]!, -a.high[1]!) <= maximum &&
    lowerSum(a.low[2]!, -b.high[2]!) <= maximum &&
    lowerSum(b.low[2]!, -a.high[2]!) <= maximum
  );
}

/**
 * A face box can reach well beyond the panel. Count support only
 * where the drawn triangle itself lies within the closed standoff,
 * so splitting a planar face cannot manufacture or remove a bridge.
 */
function touches(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>, skin: Box, maximum: number,
  pending: IAutoMovieMeshQueryHierarchy<IClothFace>[],
  weights: Float64Array,
  work?: IAutoMovieWorkObserver,
): boolean {
  const at = skin.low;
  const low = AutoMovieGeometryBinary64Operations.lowerProduct(maximum, maximum);
  const high = upperProduct(maximum, maximum);
  pending.push(root);
  while (pending.length) {
    work?.debit("operations");
    const node = pending.pop()!;
    if (!near(node, skin, maximum)) continue;
    if (node.type === "branch") pending.push(node.right, node.left);
    else
      for (const face of node.triangles) {
        work?.debit("operations");
        if (!near(face, skin, maximum)) continue;
        const { cloth } = face;
        work?.debit("operations");
        const squared = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
          at[0]!, at[1]!, at[2]!,
          cloth[0]!, cloth[1]!, cloth[2]!,
          cloth[3]!, cloth[4]!, cloth[5]!,
          cloth[6]!, cloth[7]!, cloth[8]!,
          weights,
        );
        // closestPointOnTriangle bounds squared error by 2^-40 times
        // the squared component sum, including thin and collapsed faces.
        // Double it for rounded offsets and sums, allowing subnormal steps.
        const size = Math.abs(at[0]! - cloth[0]!) + Math.abs(at[1]! - cloth[1]!) + Math.abs(at[2]! - cloth[2]!) +
          Math.abs(cloth[3]! - cloth[0]!) + Math.abs(cloth[4]! - cloth[1]!) + Math.abs(cloth[5]! - cloth[2]!) +
          Math.abs(cloth[6]! - cloth[0]!) + Math.abs(cloth[7]! - cloth[1]!) + Math.abs(cloth[8]! - cloth[2]!);
        const error = 8192 * Number.EPSILON * size * size + 16 * Number.MIN_VALUE;
        // An overflowing residual or error cannot certify separation.
        if (squared < Infinity && error < Infinity &&
          AutoMovieGeometryBinary64Operations.lowerSum(squared, -error) > high) continue;
        let within = upperSum(squared, error) < low;
        if (!within) {
          work?.debit("operations");
          const witness = AutoMovieGeometryTriangleGeometryOperations.exactTriangleWitness(
            cloth, 0, 3, 6, at[0]!, at[1]!, at[2]!,
          );
          within = AutoMovieGeometryTriangleGeometryOperations.withinSurfaceRadius(witness, maximum, true);
        }
        if (!within) continue;
        pending.length = 0;
        return true;
      }
  }
  return false;
}

/** Positive where a cloth face looks the same way as a skin face with normal (mx, my, mz). */
function facingWithNormal(
  mx: number,
  my: number,
  mz: number,
  b: readonly number[],
): number {
  const ux: number = b[3]! - b[0]!;
  const uy: number = b[4]! - b[1]!;
  const uz: number = b[5]! - b[2]!;
  const vx: number = b[6]! - b[0]!;
  const vy: number = b[7]! - b[1]!;
  const vz: number = b[8]! - b[2]!;
  return mx * (uy * vz - uz * vy) + my * (uz * vx - ux * vz) + mz * (ux * vy - uy * vx);
}

/** Positive where two faces look the same way. */
function facing(a: readonly number[], b: readonly number[]): number {
  const ux: number = a[3]! - a[0]!;
  const uy: number = a[4]! - a[1]!;
  const uz: number = a[5]! - a[2]!;
  const vx: number = a[6]! - a[0]!;
  const vy: number = a[7]! - a[1]!;
  const vz: number = a[8]! - a[2]!;
  return facingWithNormal(
    uy * vz - uz * vy,
    uz * vx - ux * vz,
    ux * vy - uy * vx,
    b,
  );
}

/** Cull a whole branch by an extruded prism box, preserving declaration order. */
function candidatesInBox(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>,
  prism: Box,
  work?: IAutoMovieWorkObserver,
): IClothFace[] {
  const found: IClothFace[] = [];
  const pending: IAutoMovieMeshQueryHierarchy<IClothFace>[] = [root];
  while (pending.length) {
    work?.debit("operations");
    const node = pending.pop()!;
    if (!overlaps(node, prism)) continue;
    if (node.type === "branch") pending.push(node.left, node.right);
    else {
      work?.debit("operations", node.triangles.length);
      for (const face of node.triangles)
        if (overlaps(face, prism)) found.push(face);
    }
  }
  if (found.length > 1) found.sort((a, b) => a.ordinal - b.ordinal);
  return found;
}

/** Cull a whole branch by the same closed standoff as one face, then
 * preserve declaration order for the first layer claiming a patch. */
function candidates(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>, skin: Box, maximum: number,
  work?: IAutoMovieWorkObserver,
): IClothFace[] {
  const found: IClothFace[] = [];
  const pending = [root];
  while (pending.length) {
    work?.debit("operations");
    const node = pending.pop()!;
    if (!near(node, skin, maximum)) continue;
    if (node.type === "branch") pending.push(node.left, node.right);
    else {
      work?.debit("operations", node.triangles.length);
      for (const face of node.triangles)
        if (near(face, skin, maximum)) found.push(face);
    }
  }
  if (found.length > 1) found.sort((a, b) => a.ordinal - b.ordinal);
  return found;
}
