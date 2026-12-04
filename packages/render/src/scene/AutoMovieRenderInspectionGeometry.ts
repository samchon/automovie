import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieInspectionDrawable,
  IAutoMovieMark,
  IAutoMovieMeshDefect,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionKinds } from "./AutoMovieRenderInspectionKinds";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderInspectionMeasured } from "./IAutoMovieRenderInspectionMeasured";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";
import type { IAutoMovieRenderViewerSubjectBounds } from "./IAutoMovieRenderViewerSubjectBounds";
import { collectCollisionParts as collectCollisionPartsImplementation } from "../internal/collision-inspection/collectCollisionParts";
import type { ICollectedCollisionParts } from "../internal/collision-inspection/ICollectedCollisionParts";
import type { ICollisionPartLayer } from "../internal/collision-inspection/ICollisionPartLayer";
import type { ICollisionPartSurface } from "../internal/collision-inspection/ICollisionPartSurface";
import type { ICollisionSurface } from "../internal/collision-inspection/ICollisionSurface";

/** Public operations for Auto Movie Render Inspection Geometry. */
export namespace AutoMovieRenderInspectionGeometry {
  /** Inputs for measuring drawn object and mark bounds by inspection path. */
  export interface IMeasurePathsProps {
    /** Drawn objects with their paths. */
    objects: readonly IAutoMovieRenderInspectionPath[];
    /** Drawn marks with their anchor, or null for world space. */
    marks: readonly AutoMovieRenderInspectionGeometry.IAnchoredMark[];
    /** Whether a path is measured. */
    choose: (path: string) => boolean;
  }
  /** One source-owned layer, after its exact placement and world-matrix update. */
  export type ILayer = ICollisionPartLayer;
  /** Drawn world surface of one part. */
  export type ISurface = ICollisionSurface;
  /** A lazily posed surface and the part of it a collision part owns. */
  export type IPartSurface = ICollisionPartSurface;
  /** Parts, their drawn surfaces and collection coverage. */
  export type IResult = ICollectedCollisionParts;

  /**
   * Measure the world-space bounds of what the scene currently draws.
   *
   * Visible objects on an active layer contribute their posed geometry; screen
   * space inspection lines contribute their segment ends. Sprites and batched
   * meshes do not contribute. World matrices are updated before measurement. An
   * empty result means nothing measurable draws.
   *
   * @param root The scene object whose drawn descendants are measured.
   * @returns The finite world-space bounds, or null when nothing measured
   *   draws.
   */
  export function measureBounds(
    root: THREE.Object3D,
  ): IAutoMovieRenderViewerSubjectBounds | null {
    root.updateWorldMatrix(true, true);
    const box: THREE.Box3 = new THREE.Box3();
    const point: THREE.Vector3 = new THREE.Vector3();
    function include(matrix: THREE.Matrix4): void {
      point.applyMatrix4(matrix);
      box.expandByPoint(point);
    }

    root.traverseVisible((object: THREE.Object3D): void => {
      if (object.layers.mask === 0) return;

      // A screen-space line is a mesh of one widened quad per segment; its segments are its two instanced end attributes.
      if (AutoMovieRenderThreeKind.isLineSegments2(object)) {
        const geometry: THREE.BufferGeometry = object.geometry;
        for (const end of ["instanceStart", "instanceEnd"])
          if (geometry.hasAttribute(end)) {
            const ends: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
              geometry.getAttribute(end);
            for (let i: number = 0; i < ends.count; i++) {
              point.fromBufferAttribute(ends, i);
              include(object.matrixWorld);
            }
          }
        return;
      }
      if (AutoMovieRenderThreeKind.isMesh(object)) {
        if (AutoMovieRenderThreeKind.isBatchedMesh(object)) return;
        if (!object.geometry.hasAttribute("position")) return;
        const count: number = object.geometry.getAttribute("position").count;
        if (!AutoMovieRenderThreeKind.isInstancedMesh(object)) {
          for (let i: number = 0; i < count; i++) {
            object.getVertexPosition(i, point);
            include(object.matrixWorld);
          }
          return;
        }

        // The posed box in the mesh's space, then its eight corners under every instance.
        const local: THREE.Box3 = new THREE.Box3();
        for (let i: number = 0; i < count; i++) {
          object.getVertexPosition(i, point);
          local.expandByPoint(point);
        }
        if (local.isEmpty()) return;
        const placement: THREE.Matrix4 = new THREE.Matrix4();
        for (let n: number = 0; n < object.count; n++) {
          object.getMatrixAt(n, placement);
          placement.premultiply(object.matrixWorld);
          for (let corner: number = 0; corner < 8; corner++) {
            point.set(
              (corner & 1) === 0 ? local.min.x : local.max.x,
              (corner & 2) === 0 ? local.min.y : local.max.y,
              (corner & 4) === 0 ? local.min.z : local.max.z,
            );
            include(placement);
          }
        }
      } else if (
        AutoMovieRenderThreeKind.isLine(object) ||
        AutoMovieRenderThreeKind.isPoints(object)
      ) {
        if (!object.geometry.hasAttribute("position")) return;
        const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
          object.geometry.getAttribute("position");
        for (let i: number = 0; i < position.count; i++) {
          point.fromBufferAttribute(position, i);
          include(object.matrixWorld);
        }
      }
    });

    if (box.isEmpty()) return null;
    return {
      min: { x: box.min.x, y: box.min.y, z: box.min.z },
      max: { x: box.max.x, y: box.max.y, z: box.max.z },
    };
  }

  /** Inputs for measuring one mesh's posed triangle edges. */
  export interface IMeasureEdgesProps {
    /** The mesh to read, drawn and with a position buffer. */
    mesh: THREE.Mesh;
    /** The mesh's inspection path. */
    path: string;
  }

  /**
   * Read a mesh's triangle edges and return one mark attached to the mesh.
   *
   * Each undirected triangle edge is drawn once. Corners are welded by stored
   * positions, and a degenerate edge draws nothing. The returned measured
   * object owns a refresh callback that updates mark coordinates from the
   * mesh's current posed vertices.
   *
   * @param props The drawn mesh and its inspection path.
   * @returns The mesh anchor, its edge mark when nonempty, and its pose
   *   refresh.
   */
  export function measureEdges(
    props: IMeasureInspectionEdgesProps,
  ): IAutoMovieRenderInspectionMeasured {
    const mesh: THREE.Mesh = props.mesh;
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      mesh.geometry.getAttribute("position");

    // Weld: the first stored vertex at each position stands for every vertex there.
    const welded: Map<string, number> = new Map<string, number>();
    const corner: Int32Array = new Int32Array(position.count);
    for (let i: number = 0; i < position.count; i++) {
      const key: string = `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
      const first: number | undefined = welded.get(key);
      if (first === undefined) welded.set(key, i);
      corner[i] = first ?? i;
    }

    // Each triangle side once, keyed by its welded ends.
    const index: THREE.BufferAttribute | null = mesh.geometry.getIndex();
    const count: number = index === null ? position.count : index.count;
    function at(k: number): number {
      return corner[index === null ? k : index.getX(k)]!;
    }
    const seen: Set<number> = new Set<number>();
    const ends: number[] = [];
    for (let k: number = 0; k + 2 < count; k += 3)
      for (const [a, b] of sides(at(k), at(k + 1), at(k + 2))) {
        if (a === b) continue;
        const key: number = Math.min(a, b) * position.count + Math.max(a, b);
        if (seen.has(key)) continue;
        seen.add(key);
        ends.push(a, b);
      }

    const points: number[] = new Array<number>(ends.length * 3).fill(0);
    const marks: IAutoMovieMark[] = [];
    if (ends.length !== 0)
      marks.push({
        path: props.path === "" ? "edge" : `${props.path}/edge`,
        kind: "edge",
        label: AutoMovieRenderInspectionKinds.edge!.label,
        color: AutoMovieRenderInspectionKinds.edge!.color,
        shape: { type: "segments", points },
        flagged: false,
        anchor: props.path,
      });
    const posed: THREE.Vector3 = new THREE.Vector3();
    function refresh(): void {
      ends.forEach((vertex: number, k: number): void => {
        mesh.getVertexPosition(vertex, posed);
        points[k * 3] = posed.x;
        points[k * 3 + 1] = posed.y;
        points[k * 3 + 2] = posed.z;
      });
    }
    refresh();
    return { anchor: mesh, marks, refresh };
  }
  /**
   * Read every visible drawn object of one placed layer as collision parts.
   *
   * @param layer The placed layer and its source-owned identities.
   * @param budget Posed vertices for exact skin bounds and surfaces, and an
   *   optional part allowance charged per collected part.
   * @returns Parts in traversal order, lazy surfaces and collection coverage.
   */
  export function collectCollisionParts(
    layer: ILayer,
    budget: AutoMovieRenderInspectionGeometry.ICollisionCollectionBudget,
  ): IResult {
    return collectCollisionPartsImplementation(layer, budget);
  }
  /**
   * Measure each chosen path's drawn object and mark bounds in world space.
   *
   * @param props Drawn objects and marks with their paths and anchors, plus the
   *   path predicate.
   * @returns Nonempty measured bounds in first-seen object-then-mark order.
   */
  export function measurePaths(
    props: IMeasureInspectionPathsProps,
  ): IAutoMovieInspectionDrawable[] {
    const boxes: Map<string, THREE.Box3> = new Map<string, THREE.Box3>();
    function box(path: string): THREE.Box3 {
      let found: THREE.Box3 | undefined = boxes.get(path);
      if (found === undefined) {
        found = new THREE.Box3();
        boxes.set(path, found);
      }
      return found;
    }

    for (const { path, object } of props.objects) {
      if (!props.choose(path)) continue;
      const measured: IMeasureInspectionPathsMeasured | null =
        AutoMovieRenderInspectionGeometry.measureBounds(object);
      if (measured !== null)
        box(path)
          .expandByPoint(vector(measured.min))
          .expandByPoint(vector(measured.max));
    }

    const point: THREE.Vector3 = new THREE.Vector3();
    const placement: THREE.Matrix4 = new THREE.Matrix4();
    for (const { mark, anchor } of props.marks) {
      if (!props.choose(mark.path)) continue;
      placement.identity();
      if (anchor !== null) {
        anchor.updateWorldMatrix(true, false);
        placement.copy(anchor.matrixWorld);
        if (
          AutoMovieRenderThreeKind.isInstancedMesh(anchor) &&
          anchor.count > 0
        ) {
          const instance: THREE.Matrix4 = new THREE.Matrix4();
          anchor.getMatrixAt(0, instance);
          placement.multiply(instance);
        }
      }
      const target: THREE.Box3 = box(mark.path);
      const shape: IAutoMovieMark.IShape = mark.shape;
      const lists: number[][] =
        shape.type === "arrows"
          ? [
              shape.origins,
              shape.origins.map(
                (value: number, i: number): number => value + shape.vectors[i]!,
              ),
            ]
          : [shape.points];
      for (const list of lists)
        for (let i: number = 0; i + 2 < list.length; i += 3)
          target.expandByPoint(
            point
              .set(list[i]!, list[i + 1]!, list[i + 2]!)
              .applyMatrix4(placement),
          );
    }

    return [...boxes]
      .filter(([, found]: [string, THREE.Box3]): boolean => !found.isEmpty())
      .map(
        ([path, found]: [string, THREE.Box3]): {
          path: string;
          min: IAutoMovieVector3;
          max: IAutoMovieVector3;
        } => ({
          path,
          min: { x: found.min.x, y: found.min.y, z: found.min.z },
          max: { x: found.max.x, y: found.max.y, z: found.max.z },
        }),
      );
  }
  /** Named input contract for measuring a mesh's defects. */
  /** Mesh, defect selection and geometry cache for one measurement. */
  export interface IMeasureDefectsProps {
    /** Drawn mesh with a position buffer. */
    mesh: THREE.Mesh;
    /** Inspection path used when reporting a refusal. */
    path: string;
    /** Engine defect kinds to retain. */
    kinds: ReadonlySet<IAutoMovieMeshDefect.Kind>;
    /** Sliver aspect limit, or null when disabled. */
    sliver: number | null;
    /** Cached engine defects by geometry. */
    measured: Map<THREE.BufferGeometry, IAutoMovieMeshDefect[]>;
  }
  /** Named input and result contracts for inspection mesh measurement. */
  /** Drawn paths and request predicates used to select meshes and defects. */
  export interface IMeasureMeshesProps {
    /** Drawn objects and their inspection paths. */
    drawn: readonly IAutoMovieRenderInspectionPath[];
    /** Engine defect kinds enabled by the request. */
    defects: readonly IAutoMovieMeshDefect.Kind[];
    /** Sliver aspect limit, or null. */
    sliver: number | null;
    /** Whether an inspection kind is requested. */
    asks: (kind: string) => boolean;
    /**
     * Whether a drawn mesh at a path is hidden, given the mesh so its stable
     * identity can decide as well as its path.
     */
    hidden: (path: string, mesh: THREE.Mesh) => boolean;
  }
  /** Meshes found in the drawing and measurements retained by the request. */
  export interface IMeasureMeshesResult {
    /** Drawn, visible-position meshes before path hiding. */
    meshes: AutoMovieRenderInspectionGeometry.IMeasuredMesh[];
    /** Measurements retained after request filtering. */
    measured: IAutoMovieRenderInspectionMeasured[];
  }
  /** Measure engine defects on one mesh and return posed inspection marks. */
  export function measureDefects(
    props: AutoMovieRenderInspectionGeometry.IMeasureDefectsProps,
  ): IAutoMovieRenderInspectionMeasured {
    const mesh: THREE.Mesh = props.mesh;
    let defects: IAutoMovieMeshDefect[] | undefined = props.measured.get(
      mesh.geometry,
    );
    if (defects === undefined) {
      defects = measure(mesh.geometry, props.path, props.sliver);
      props.measured.set(mesh.geometry, defects);
    }

    // One mark per kept defect, numbered within its kind on this mesh.
    const ordinals: Map<string, number> = new Map<string, number>();
    const runs: number[][] = [];
    const marks: IAutoMovieMark[] = [];
    for (const defect of defects) {
      if (!props.kinds.has(defect.kind)) continue;
      const ordinal: number = ordinals.get(defect.kind) ?? 0;
      ordinals.set(defect.kind, ordinal + 1);
      const edge: boolean = defect.vertices.length === 2;
      const kind: string = `defect/${defect.kind}`;
      const points: number[] = new Array<number>(defect.vertices.length * 3).fill(
        0,
      );
      runs.push([...defect.vertices]);
      marks.push({
        path:
          props.path === ""
            ? `${kind}/${ordinal}`
            : `${props.path}/${kind}/${ordinal}`,
        kind,
        label: AutoMovieRenderInspectionKinds[kind]!.label,
        color: AutoMovieRenderInspectionKinds[kind]!.color,
        shape: edge
          ? { type: "segments", points }
          : { type: "polyline", points, closed: true },
        flagged: false,
        anchor: props.path,
      });
    }

    const posed: THREE.Vector3 = new THREE.Vector3();
    function refresh(): void {
      marks.forEach((mark: IAutoMovieMark, m: number): void => {
        if (mark.shape.type !== "segments" && mark.shape.type !== "polyline")
          return;
        const points: number[] = mark.shape.points;
        runs[m]!.forEach((vertex: number, k: number): void => {
          mesh.getVertexPosition(vertex, posed);
          points[k * 3] = posed.x;
          points[k * 3 + 1] = posed.y;
          points[k * 3 + 2] = posed.z;
        });
      });
    }
    refresh();
    return { anchor: mesh, marks, refresh };
  }
  /** Find and measure the meshes an inspection draws and requests. */
  export function measureMeshes(
    props: AutoMovieRenderInspectionGeometry.IMeasureMeshesProps,
  ): AutoMovieRenderInspectionGeometry.IMeasureMeshesResult {
    const meshes: IMeasureInspectionMeshesImplementationMesh[] = [];
    for (const { path, object } of props.drawn)
      if (
        AutoMovieRenderThreeKind.isMesh(object) &&
        !AutoMovieRenderThreeKind.isBatchedMesh(object) &&
        object.geometry.hasAttribute("position") &&
        shown(object)
      )
        meshes.push({ path, mesh: object });

    const measured: IAutoMovieRenderInspectionMeasured[] = [];
    const kept: IMeasureInspectionMeshesImplementationKeptItem[] = meshes.filter(
      ({ path, mesh }: { path: string; mesh: THREE.Mesh }): boolean =>
        !props.hidden(path, mesh),
    );
    if (props.asks("edge"))
      for (const { path, mesh } of kept)
        measured.push(
          AutoMovieRenderInspectionGeometry.measureEdges({ mesh, path }),
        );
    const kinds: Set<IAutoMovieMeshDefect.Kind> =
      new Set<IAutoMovieMeshDefect.Kind>(
        props.defects.filter((kind: IAutoMovieMeshDefect.Kind): boolean =>
          props.asks(`defect/${kind}`),
        ),
      );
    if (kinds.size !== 0) {
      const cache: Map<THREE.BufferGeometry, IAutoMovieMeshDefect[]> = new Map<
        THREE.BufferGeometry,
        IAutoMovieMeshDefect[]
      >();
      for (const { path, mesh } of kept)
        measured.push(
          AutoMovieRenderInspectionGeometry.measureDefects({
            mesh,
            path,
            kinds,
            sliver: props.sliver,
            measured: cache,
          }),
        );
    }
    return { meshes, measured };
  }

  /** A drawn mark and the object its coordinates are local to. */
  export interface IAnchoredMark {
    /** The drawn mark. */
    mark: IAutoMovieMark;
    /** The mark's anchor, or null for world space. */
    anchor: THREE.Object3D | null;
  }

  /**
   * The allowances collision collection charges in place; the caller reads what
   * is left.
   */
  export interface ICollisionCollectionBudget {
    /** Posed vertices left for exact skin bounds and surfaces. */
    posedVertices: number;
    /** Parts left to collect; collection stops when they run out. */
    parts?: number;
  }

  /** A drawn mesh with a position buffer and its inspection path. */
  export interface IMeasuredMesh {
    /** The mesh's inspection path. */
    path: string;
    /** The drawn mesh. */
    mesh: THREE.Mesh;
  }
}

/*
 * The three sides of one triangle, each as its two corner indices.
 */
function sides(a: number, b: number, c: number): [number, number][] {
  return [
    [a, b],
    [b, c],
    [c, a],
  ];
}

interface IMeasureInspectionEdgesProps {
  /*
   * The mesh to read, drawn and with a position buffer.
   */
  mesh: THREE.Mesh;

  /*
   * The mesh's inspection path.
   */
  path: string;
}

/*
 * A three.js vector from a plain one.
 */
function vector(value: IAutoMovieVector3): THREE.Vector3 {
  return new THREE.Vector3(value.x, value.y, value.z);
}

interface IMeasureInspectionPathsPropsMark {
  mark: IAutoMovieMark;
  anchor: THREE.Object3D | null;
}

interface IMeasureInspectionPathsMeasured {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IMeasureInspectionPathsProps {
  /*
   * Drawn objects with their paths.
   */
  objects: readonly IAutoMovieRenderInspectionPath[];

  /*
   * Drawn marks with the object their frame belongs to, `null` for world space.
   */
  marks: readonly IMeasureInspectionPathsPropsMark[];

  /*
   * Whether a path is measured.
   */
  choose: (path: string) => boolean;
}

/*
 * Measure one geometry's defects on its stored positions, naming the mesh's
 * path when the engine refuses the buffers.
 */
function measure(
  geometry: THREE.BufferGeometry,
  path: string,
  sliver: number | null,
): IAutoMovieMeshDefect[] {
  // Read through the attribute so interleaved and normalized buffers give metres.
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const positions: Float32Array = new Float32Array(position.count * 3);
  for (let i: number = 0; i < position.count; i++) {
    positions[i * 3] = position.getX(i);
    positions[i * 3 + 1] = position.getY(i);
    positions[i * 3 + 2] = position.getZ(i);
  }
  try {
    return AutoMovieEngineGeometry.measureMeshDefects(
      { positions, indices: geometry.getIndex()?.array ?? null },
      sliver === null ? {} : { sliver },
    );
  } catch (error) {
    throw new Error(
      `Mesh "${path}" cannot be measured for defects: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

/*
 * Whether an object and every ancestor are visible.
 */
function shown(object: THREE.Object3D): boolean {
  for (
    let current: THREE.Object3D | null = object;
    current !== null;
    current = current.parent
  )
    if (!current.visible) return false;
  return true;
}

interface IMeasureInspectionMeshesImplementationMesh {
  path: string;
  mesh: THREE.Mesh;
}

interface IMeasureInspectionMeshesImplementationKeptItem {
  path: string;
  mesh: THREE.Mesh;
}
