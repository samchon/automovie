import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedRig,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseCord,
  IAutoMovieStagedLoose,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindCollisionCapsules } from "../collision-inspection/bindCollisionCapsules";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { isMesh } from "../three-kinds/isMesh";
import type { ICarriedParts } from "./ICarriedParts";
import type { IDrawnParts } from "./IDrawnParts";
import type { ILooseCordFlat } from "./ILooseCordFlat";
import type { ILooseParts } from "./ILooseParts";
import type { ILooseSurface } from "./ILooseSurface";
import type { IMaterialGrouping } from "./IMaterialGrouping";
import type { IMaterialSlot } from "./IMaterialSlot";
import type { IPaint } from "./IPaint";
import type { ISheetPattern } from "./ISheetPattern";
import { LOOSE_MATTER } from "./LOOSE_MATTER";
import { cordSegments } from "./cordSegments";
import { cutPaint } from "./cutPaint";
import { cutSheetPattern } from "./cutSheetPattern";
import { followCarriedParts } from "./followCarriedParts";
import { groupByMaterial } from "./groupByMaterial";
import { looseCord } from "./looseCord";
import { looseSheet } from "./looseSheet";
import { looseVolume } from "./looseVolume";
import { matrixIn } from "./matrixIn";
import { meshesOf } from "./meshesOf";
import { prepareDrawnParts } from "./prepareDrawnParts";
import { prepareLooseBlocks } from "./prepareLooseBlocks";
import { prepareSheetPattern } from "./prepareSheetPattern";
import { readPaint } from "./readPaint";

/**
 * Draw the loose parts of a body, its cloths, cords and soft volumes, by the points of
 * each sample.
 *
 * The matter itself is drawn: a sheet in its thickness, a cord in its radius or flat width
 * and thickness, a volume by its surface, all by the cells of the sample, so a cut opens
 * where it runs. The parts of the model that the matter is, or the one with its id, give
 * the texture coordinates, colours and materials, and all are hidden while the points are
 * drawn. When several parts or sub-materials stand for one loose part, triangles are
 * grouped so each reads the material of the part nearest to it at rest. A sample without
 * points shows them again. A part that lies on the matter follows the points that carry
 * it, stiff or bending with them.
 *
 * A loose part that no part of the model shows is drawn plain, with the fault
 * `material-missing`.
 *
 * @param root Where the root link stands in the object of the model at rest.
 * @param own Takes what is made here and has to be released with the model.
 */
export function prepareLooseParts(
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  root: THREE.Matrix4,
  own: (resource: IOwnedResource) => void = (): void => undefined,
): ILooseParts {
  // A model that is bound again shows its older matter no more.
  for (const child of [...object.children]) if (
    isMesh(child) &&
    child.userData[LOOSE_MATTER] === true
  ) {
    child.removeFromParent();
    child.geometry.dispose();
  }
  // A skinned part is read where its bones hold it now.
  object.updateWorldMatrix(true, true);
  let every: ReadonlySet<THREE.Object3D> | undefined;
  const drawn: readonly (IDrawn | null)[] = (rig.rig.loose ?? []).map(
    (loose: IAutoMovieRigLoose): IDrawn | null =>
      loose.type === "joints"
        ? null
        : prepareMatter(
            loose,
            { object, parts },
            root,
            own,
            every ??= new Set(parts.values()),
          ),
  );
  const hasDrawn: boolean = drawn.some(
    (part: IDrawn | null): boolean => part !== null,
  );
  const toBody: THREE.Matrix4 = new THREE.Matrix4();
  function writer(
    blocks: readonly IAutoMovieStagedLoose[],
  ): ILooseParts["write"] {
    const grouped: IAutoMovieStagedLoose[][] = [];
    if (hasDrawn) for (const block of blocks) {
      const part: number = block.part;
      if (drawn[part]) (grouped[part] ??= []).push(block);
    }
    const readers: readonly (IReader | undefined)[] = drawn.map(
      (part: IDrawn | null, number: number): IReader | undefined =>
        part?.learn(grouped[number] ?? []),
    );
    return (
      { loose, cells }: Pick<IAutoMovieStagedSamplePresent, "loose" | "cells">,
      second?: number,
      side: AutoMovieCompilerSide = "right",
    ): void => {
      if (!hasDrawn) return;
      if (object.matrixAutoUpdate) object.updateMatrix();
      toBody.copy(object.matrix).invert();
      for (const [number, part] of drawn.entries()) {
        if (!part) continue;
        const raw: Uint32Array | null = cells[number] ?? null;
        const reader: IReader = readers[number]!;
        part.write(
          loose[number],
          raw,
          reader.read(raw, second, side),
          reader,
          toBody,
        );
      }
    };
  }
  let current: ILooseParts["write"] = writer([]);
  return {
    learn: (blocks: readonly IAutoMovieStagedLoose[]): ILooseParts["write"] => {
      current = writer(blocks);
      return current;
    },
    write: (...args: Parameters<ILooseParts["write"]>): void => current(...args),
  };
}

/** A loose part that is made of points. */
type Matter = Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>;

/** The mark on a mesh of the model that its loose matter hides now. */
const HIDDEN: string = "automovieLooseHidden";

/** The motion's writer owns the cut history and the attachments derived from it. */
interface IReader {
  readonly read: ReturnType<typeof prepareLooseBlocks>["read"];
  readonly known: ReadonlyMap<Uint32Array | null, ITopologyState>;
  readonly carry: ReturnType<ICarriedParts["learn"]>;
}

interface IDrawn {
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => IReader;
  readonly write: (
    points: Float32Array | undefined,
    raw: Uint32Array | null,
    learned: Uint32Array | null | undefined,
    reader: IReader,
    toBody: THREE.Matrix4,
  ) => void;
}

/** Geometry and paint prepared once for each known set of cells. */
interface ITopologyState {
  readonly paint: readonly IPaint[];
  readonly count: number;
  readonly surface: ILooseSurface;
  readonly grouping: IMaterialGrouping;
  readonly lostPattern: boolean;
}

function prepareMatter(
  loose: Matter,
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  root: THREE.Matrix4,
  own: (resource: IOwnedResource) => void,
  every: ReadonlySet<THREE.Object3D>,
): IDrawn {
  // The compiler calls a loose part like the part of its model, with an ending where the name was taken.
  const id: string = loose.id.replace(/#loose$/, "");
  const named: readonly (THREE.Object3D | undefined)[] =
    loose.parts?.map((part: string): THREE.Object3D | undefined => parts.get(part)) ??
    [parts.get(loose.id) ?? parts.get(id)];
  const shown: readonly THREE.Mesh[] = named.flatMap(
    (part: THREE.Object3D | undefined): readonly THREE.Mesh[] =>
      meshesOf(part, every),
  );
  const rest: Float32Array = moved(loose.rest, root);
  const carried: ICarriedParts = followCarriedParts(
    loose,
    { object, parts },
    root,
    own,
    rest,
    every,
  );
  const visible: ReadonlyMap<THREE.Mesh, boolean> = new Map(shown.map((
    mesh: THREE.Mesh,
  ): readonly [THREE.Mesh, boolean] => {
    // One that is hidden for its matter now was shown before that.
    const before: boolean = mesh.visible || mesh.userData[HIDDEN] === true;
    delete mesh.userData[HIDDEN];
    mesh.visible = before;
    return [mesh, before];
  }));
  const [model]: readonly THREE.Mesh[] = shown;
  const restCount: number = rest.length / 3;
  const restOrigins: Uint32Array = Uint32Array.from(
    { length: restCount },
    (_: unknown, point: number): number => point,
  );
  const flatOuts: readonly THREE.Vector3[] | null =
    loose.type === "cord" && loose.flat !== undefined
      ? movedDirections(loose.flat.out, root)
      : null;
  const drawnParts: IDrawnParts | null = shown.length > 0
    ? prepareDrawnParts(
        shown.map(
          (mesh: THREE.Mesh): Parameters<typeof prepareDrawnParts>[0][number] => ({
            mesh,
            toBody: matrixIn(object, mesh),
          }),
        ),
      )
    : null;
  const pattern: ISheetPattern | undefined = loose.type === "sheet"
    ? prepareSheetPattern(loose, drawnParts, rest)
    : undefined;
  const whole: ILooseSurface = surfaceOf(
    loose,
    null,
    rest,
    restOrigins,
    flatOuts,
    restCount,
    pattern,
  );
  // A cord has texture coordinates of its own.
  const paint: readonly IPaint[] = drawnParts !== null && loose.type !== "cord"
    ? readPaint(drawnParts, whole, rest)
    : [];
  function group(
    shape: ILooseSurface,
    places: Float32Array,
  ): IMaterialGrouping {
    return drawnParts
      ? groupByMaterial(shape, places, drawnParts)
      : { triangles: shape.triangles, groups: [], slots: [] };
  }
  const baseState: ITopologyState = {
    paint,
    count: restCount,
    surface: whole,
    grouping: group(whole, rest),
    lostPattern: false,
  };

  const initialMaterial: THREE.Material =
    materialOf(model) ?? plainMaterial(id, own);
  const mesh: THREE.Mesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    initialMaterial,
  );
  mesh.name = `${id}#loose`;
  mesh.userData[LOOSE_MATTER] = true;
  mesh.visible = false;
  own({ dispose: (): void => mesh.geometry.dispose() });
  object.add(mesh);

  let surface: ILooseSurface = whole;
  let activeSlots: readonly IMaterialSlot[] = drawnParts?.slots.slice(0, 1) ??
    [];
  /** The cells and the number of points that the geometry is made for. */
  let made: Uint32Array | null = null;
  let active: ITopologyState | undefined;
  let count: number = -1;
  function build(
    cells: Uint32Array | null,
    points: Float32Array,
    state: ITopologyState | undefined,
  ): void {
    made = cells;
    active = state;
    count = points.length / 3;
    const dressed: readonly IPaint[] = state?.paint ?? [];
    surface = state?.surface ?? surfaceOf(
      loose, cells, points,
      restOrigins, null, restCount,
    );
    clearDrawFaults(mesh, "loose-cut-unknown");
    const needsCutOrigin: boolean =
      pattern !== undefined ||
      paint.length > 0 ||
      (loose.carries?.length ?? 0) > 0 ||
      (drawnParts !== null && drawnParts.slots.length > 1) ||
      flatOuts !== null;
    if (state?.lostPattern || (needsCutOrigin &&
      state === undefined)) setDrawFault(mesh, {
      code: "loose-cut-unknown",
      category: "warning",
      message: `The loose part "${loose.id}" was cut without a known origin for each new face or point. Its paint or thickness may be wrong there.`,
    });

    mesh.geometry.dispose();
    const geometry: THREE.BufferGeometry = mesh.geometry =
      new THREE.BufferGeometry();
    const vertices: number = surface.points.length;
    const grouping: IMaterialGrouping = state?.grouping ??
      group(surface, points);
    activeSlots = grouping.slots;
    geometry.setIndex([...grouping.triangles]);
    for (const group of grouping.groups)
      geometry.addGroup(group.start, group.count, group.materialIndex);
    for (const name of ["position", "normal"]) {
      const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(
        new Float32Array(3 * vertices),
        3,
      );
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
    }
    if (surface.coordinates) {
      const names: readonly string[] = shown.flatMap(
        (part: THREE.Mesh): readonly string[] =>
          Object.keys(part.geometry.attributes).filter(
            (name: string): boolean => /^uv\d*$/.test(name),
          ),
      );
      for (const name of new Set(["uv", ...names]))
        geometry.setAttribute(name, new THREE.BufferAttribute(surface.coordinates, 2));
      return;
    }
    for (const { name, size, values } of surface.attributes ?? [])
      geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
    for (const { name, size, sides } of dressed) {
      const values: Float32Array = new Float32Array(size * vertices);
      const last: number = sides[0]!.length / size - 1;
      for (const [vertex, point] of surface.points.entries()) {
        const from: number = Math.min(point, last);
        values.set(
          sides[surface.sides[vertex]!]!.subarray(
            size * from,
            size * (from + 1),
          ),
          size * vertex,
        );
      }
      geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
    }
  }
  const scratchPoint: THREE.Vector3 = new THREE.Vector3();
  let hereBuffer: Float32Array = new Float32Array(0);
  /** The motion whose points the geometry shows, while it is shown. */
  let drawnBy: IReader | undefined;
  const cordRadius: number =
    loose.type === "cord"
      ? loose.flat?.thickness !== undefined
        ? loose.flat.thickness / 2
        : loose.radius
      : 0;
  let cachedSegmentCount: number = -1;
  let cachedSegments: readonly number[] = [];
  const capsuleRecord: {
    points: Float32Array;
    segments: ArrayLike<number>;
    radius: number;
  } | null =
    loose.type === "cord"
      ? { points: hereBuffer, segments: cachedSegments, radius: cordRadius }
      : null;
  let capsulesBound: boolean = false;
  return {
    learn: (blocks: readonly IAutoMovieStagedLoose[]): IReader => {
      const known: Map<Uint32Array | null, ITopologyState> = new Map([[null, baseState]]);
      let cells: Uint32Array | null = null;
      let lastPaint: readonly IPaint[] = paint;
      let lastRest: Float32Array = rest;
      let lastOrigins: Uint32Array = restOrigins;
      let lastPattern: ISheetPattern | undefined = pattern;
      const { ordered, read }: ReturnType<typeof prepareLooseBlocks> = prepareLooseBlocks(loose, blocks);
      const changes: IAutoMovieStagedLoose[] = [];
      for (const block of ordered) {
        if (!block.from && (block.cells === undefined || block.cells === cells))
          continue;
        changes.push(block);
        cells = block.cells ?? cells;
        if (lastPattern)
          lastPattern = cutSheetPattern(lastPattern, cells ?? lastPattern.cells, block);
        if (block.from) {
          lastPaint = cutPaint(lastPaint, block.from, block.points);
          lastRest = cutPaint(
            [{ name: "position", size: 3, sides: [lastRest] }],
            block.from,
            block.points,
          )[0]!.sides[0]!;
          if (flatOuts)
            lastOrigins = cutOrigins(lastOrigins, block.from, block.points);
        }
        const shape: ILooseSurface =
          surfaceOf(loose, cells, lastRest, lastOrigins, flatOuts, restCount, lastPattern);
        known.set(cells, {
          paint: lastPaint, count: lastRest.length / 3,
          surface: shape, grouping: group(shape, lastRest),
          lostPattern: pattern !== undefined && lastPattern === undefined,
        });
      }
      return { read, known, carry: carried.learn(changes) };
    },
    write: (
      points: Float32Array | undefined,
      raw: Uint32Array | null,
      learned: Uint32Array | null | undefined,
      reader: IReader,
      toBody: THREE.Matrix4,
    ): void => {
      const isDrawn: boolean = points !== undefined && points.length > 0;
      mesh.visible = isDrawn;
      for (const [part, before] of visible) {
        part.visible = before && !isDrawn;
        part.userData[HIDDEN] = isDrawn && before;
      }
      if (!points || !isDrawn) {
        reader.carry(null, null);
        drawnBy = undefined;
        return;
      }
      if (hereBuffer.length < points.length)
        hereBuffer = new Float32Array(points.length);
      const here: Float32Array =
        hereBuffer.length === points.length
          ? hereBuffer
          : hereBuffer.subarray(0, points.length);
      const movedOn: boolean = movedInto(points, toBody, scratchPoint, here);
      const cells: Uint32Array | null = learned === undefined ? raw : learned;
      const pointCount: number = here.length / 3;
      const found: ITopologyState | undefined = learned === undefined ? undefined : reader.known.get(cells);
      const state: ITopologyState | undefined = found?.count === pointCount ? found : undefined;
      const cut: boolean = made !== cells || count !== pointCount || active !== state;
      // Matter that rests is drawn already, and so is everything that lies on it.
      const rests: boolean = !movedOn && !cut && drawnBy === reader;
      drawnBy = reader;
      if (cut) build(cells, here, state);
      const across: Float32Array | undefined = rests ? undefined : surface.across?.(here);
      if (!rests) reader.carry(here, state ? cells : undefined, across);
      if (model) {
        mesh.castShadow = model.castShadow;
        mesh.receiveShadow = model.receiveShadow;
        mesh.renderOrder = model.renderOrder;
        mesh.layers.mask = model.layers.mask;
        mesh.material = activeSlots.length > 1
          ? activeSlots.map(slotMaterial)
          : activeSlots.length === 1
            ? slotMaterial(activeSlots[0]!)
            : materialOf(model)!;
      } else {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      if (rests) return;
      const { position, normal }: THREE.NormalBufferAttributes = mesh.geometry.attributes;
      surface.place(here, position!.array as Float32Array, normal!.array as Float32Array, across);
      if (capsuleRecord !== null && loose.type === "cord") {
        let segments: ArrayLike<number>;
        if (cells !== null) {
          segments = cells;
        } else {
          if (pointCount !== cachedSegmentCount) {
            cachedSegmentCount = pointCount;
            cachedSegments = cordSegments(loose, pointCount);
          }
          segments = cachedSegments;
        }
        capsuleRecord.points = here;
        capsuleRecord.segments = segments;
        if (!capsulesBound) {
          bindCollisionCapsules(mesh, capsuleRecord);
          capsulesBound = true;
        }
      }
      position!.needsUpdate = true;
      normal!.needsUpdate = true;
      mesh.geometry.boundingBox = null;
      mesh.geometry.computeBoundingSphere();
    },
  };
}

/** The surface around the matter by some cells, or by those of its rig. */
function surfaceOf(
  loose: Matter,
  cells: Uint32Array | null,
  places: Float32Array,
  origins: Uint32Array,
  flatOuts: readonly THREE.Vector3[] | null,
  restCount: number,
  pattern?: ISheetPattern,
): ILooseSurface {
  if (loose.type === "sheet")
    return looseSheet(cells ?? loose.triangles, loose.thickness, places.length / 3, pattern);
  if (loose.type === "volume")
    return looseVolume(cells ?? loose.tetrahedra, places);
  const { radius }: typeof loose = loose;
  const flat: ILooseCordFlat | undefined =
    loose.flat !== undefined && flatOuts !== null && flatOuts.length > 0
      ? flatSectionOf(loose, origins, flatOuts, restCount)
      : undefined;
  return looseCord(
    cells ?? cordSegments(loose, places.length / 3),
    (): number => radius,
    places,
    loose.ends,
    flat,
  );
}

/** Derive the flat elliptical section and piece-direction lookup of a flat cord. */
function flatSectionOf(
  loose: IAutoMovieRigLooseCord,
  origins: Uint32Array,
  flatOuts: readonly THREE.Vector3[],
  restCount: number,
): ILooseCordFlat {
  const flat: IAutoMovieRigLooseCord.IFlat = loose.flat!;
  const halfThickness: number = flat.thickness !== undefined
    ? flat.thickness / 2
    : loose.bend > 0 && flat.bend > loose.bend
      ? loose.radius / AutoMovieGeometryMath.pow(flat.bend / loose.bend, 0.25)
      : loose.radius;
  const halfWidth: number = (loose.radius * loose.radius) / halfThickness;
  const lastPiece: number = flatOuts.length - 1;
  return {
    halfThickness,
    halfWidth,
    outOf: (from: number, to: number): THREE.Vector3 => {
      const a: number = origins[from] ?? Math.min(from, lastPiece);
      const b: number = origins[to] ?? Math.min(to, lastPiece);
      if (
        loose.closed && ((a === restCount - 1 && b === 0) || (a === 0 && b === restCount - 1))
      )
        return flatOuts[Math.min(restCount - 1, lastPiece)]!;
      return flatOuts[Math.min(Math.min(a, b), lastPiece)]!;
    },
  };
}

/** Track the dominant rest point index of each cut point across `block.from`. */
function cutOrigins(
  previous: Uint32Array,
  { points, weights }: IAutoMovieStagedLoose.IOrigins,
  count: number,
): Uint32Array {
  const width: number = points.length / count;
  const next: Uint32Array = new Uint32Array(count);
  for (let i: number = 0; i < count; ++i) {
    let best: number = width * i;
    for (let at: number = best + 1; at < width * (i + 1); ++at)
      if (weights[at]! > weights[best]!) best = at;
    const originIndex: number = points[best]!;
    next[i] = previous[originIndex] ?? originIndex;
  }
  return next;
}

function slotMaterial({ mesh, index }: IMaterialSlot): THREE.Material {
  if (!Array.isArray(mesh.material)) return mesh.material;
  const selected: THREE.Material | undefined = mesh.material[index];
  return selected !== undefined ? selected : mesh.material[0]!;
}

function materialOf(mesh: THREE.Mesh | undefined): THREE.Material | undefined {
  return Array.isArray(mesh?.material) ? mesh.material[0] : mesh?.material;
}

/** The default of matter that no part of the model shows. */
function plainMaterial(
  id: string,
  own: (resource: IOwnedResource) => void,
): THREE.Material {
  const material: THREE.Material =
    createUnstatedMaterial(
      `The loose part "${id}", which no part of the model shows,`,
    );
  own(material);
  return material;
}

/**
 * Points in other axes, writing into a caller-owned output buffer.
 *
 * @returns Whether a number of the buffer changed.
 */
function movedInto(
  points: ArrayLike<number>,
  by: THREE.Matrix4,
  scratch: THREE.Vector3,
  out: Float32Array,
): boolean {
  let changed: boolean = false;
  for (let first: number = 0; first < points.length; first += 3) {
    const x: number = out[first]!;
    const y: number = out[first + 1]!;
    const z: number = out[first + 2]!;
    scratch.fromArray(points, first).applyMatrix4(by).toArray(out, first);
    changed ||=
      out[first] !== x || out[first +
      1] !== y || out[first +
      2] !== z;
  }
  return changed;
}

/** Points in other axes. */
function moved(points: ArrayLike<number>, by: THREE.Matrix4): Float32Array {
  const out: Float32Array = new Float32Array(points.length);
  movedInto(points, by, new THREE.Vector3(), out);
  return out;
}

/** Surface-normal directions in other axes. */
function movedDirections(
  directions: ArrayLike<number>,
  by: THREE.Matrix4,
): readonly THREE.Vector3[] {
  const normalMatrix: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(by);
  const out: THREE.Vector3[] = [];
  for (let first: number = 0; first < directions.length; first += 3)
    out.push(
      new THREE.Vector3()
        .fromArray(directions, first)
        .applyMatrix3(normalMatrix),
    );
  return out;
}
