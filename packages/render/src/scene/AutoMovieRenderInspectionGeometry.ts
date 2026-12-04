import type {
  IAutoMovieInspectionDrawable,
  IAutoMovieMark,
  IAutoMovieMeshDefect,
} from "@automovie/interface";
import type * as THREE from "three";
import type { IAutoMovieRenderInspectionMeasured } from "./IAutoMovieRenderInspectionMeasured";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";
import type { IAutoMovieRenderViewerSubjectBounds } from "./IAutoMovieRenderViewerSubjectBounds";
import type { ICollectedCollisionParts } from "../internal/collision-inspection/ICollectedCollisionParts";
import type { ICollisionPartLayer } from "../internal/collision-inspection/ICollisionPartLayer";
import type { ICollisionPartSurface } from "../internal/collision-inspection/ICollisionPartSurface";
import type { ICollisionSurface } from "../internal/collision-inspection/ICollisionSurface";
import type { IMeasureInspectionEdgesProps } from "../internal/displayed-geometry/IMeasureInspectionEdgesProps";
import type { IMeasureInspectionPathsProps } from "../internal/displayed-geometry/IMeasureInspectionPathsProps";
import { measureInspectionBounds } from "../internal/displayed-geometry/measureInspectionBounds";
import { measureInspectionEdges } from "../internal/displayed-geometry/measureInspectionEdges";
import { collectPlacedCollisionParts } from "../internal/displayed-geometry/collectPlacedCollisionParts";
import { measureInspectionPaths } from "../internal/displayed-geometry/measureInspectionPaths";
import { measureInspectionDefects } from "../internal/displayed-geometry/measureInspectionDefects";
import { measureInspectionMeshes } from "../internal/displayed-geometry/measureInspectionMeshes";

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
    return measureInspectionBounds(root);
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
    return measureInspectionEdges(props);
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
    return collectPlacedCollisionParts(layer, budget);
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
    return measureInspectionPaths(props);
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
    return measureInspectionDefects(props);
  }
  /** Find and measure the meshes an inspection draws and requests. */
  export function measureMeshes(
    props: AutoMovieRenderInspectionGeometry.IMeasureMeshesProps,
  ): AutoMovieRenderInspectionGeometry.IMeasureMeshesResult {
    return measureInspectionMeshes(props);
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
