import type * as THREE from "three";

import { escapeInspectionName } from "../../internal/inspection-identity/escapeInspectionName";
import { listRenderInspectionPaths } from "../../internal/inspection-identity/listRenderInspectionPaths";
import { matchInspectionPath } from "../../internal/inspection-identity/matchInspectionPath";
import { readInspectionSelection } from "../../internal/inspection-identity/readInspectionSelection";
import { readRenderInspectionEntityPath } from "../../internal/inspection-identity/readRenderInspectionEntityPath";
import { readRenderInspectionPath } from "../../internal/inspection-identity/readRenderInspectionPath";
import { selectInspectionPath } from "../../internal/inspection-identity/selectInspectionPath";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";

/** Public operations for Auto Movie Render Inspection Path. */
export namespace AutoMovieRenderInspectionPath {
  /** Named input contract for making a path from the inspected root. */
  /** Root and object pair used to form one inspection path. */
  export interface IPathOfProps {
    /** Root excluded from the path. */
    root: THREE.Object3D;
    /** Root or descendant whose path is read. */
    object: THREE.Object3D;
  }
  /** Named input contract for making a unique node identity. */
  /** Root, object and optional cache used to form one unique identity. */
  export interface IEntityPathOfProps {
    /** Root excluded from the identity. */
    root: THREE.Object3D;
    /** Root or descendant to identify. */
    object: THREE.Object3D;
    /**
     * Optional named-frontier cache, valid while the scene graph is
     * unchanged.
     */
    frontiers?: Map<
      THREE.Object3D,
      ReadonlyMap<string, readonly THREE.Object3D[]>
    >;
  }
  /** One path a request pattern names. */
  export interface ISelection {
    /** The path, its percent codes read. */
    path: string;
    /** Whether what is beneath the path is selected too. */
    descendants: boolean;
  }
  /**
   * Return the object path below root, joining nonempty names with /. The root
   * itself has an empty path; unnamed objects add no segment, while a name
   * containing / contributes those segments.
   *
   * @throws {Error} When the object is not the root or beneath it.
   */
  export function pathOf(props: IPathOfProps): string {
    return readRenderInspectionPath(props);
  }
  /**
   * Return a unique identity below root. Repeated named siblings take #k in
   * depth-first child order; unnamed nodes add their child index. A supplied
   * frontier cache is reused while the graph remains unchanged.
   *
   * @throws {Error} When the object is not the root or beneath it.
   */
  export function entityPathOf(props: IEntityPathOfProps): string {
    return readRenderInspectionEntityPath(props);
  }

  /**
   * Write the request pattern that selects the objects at one path and nothing
   * else, with everything beneath them or without.
   *
   * ```ts
   * AutoMovieRenderInspectionPath.select("hero", true); // "!hero/**"
   * ```
   *
   * @param path The path, whatever its names hold; empty for objects without a
   *   named ancestor or name.
   * @param descendants Whether what is beneath the path is selected too.
   */
  export function select(path: string, descendants: boolean): string {
    return selectInspectionPath(path, descendants);
  }

  /**
   * Read the one path a request pattern names, or null when it matches by a
   * name at any depth or by a wildcard.
   *
   * @throws {Error} For a `%` that begins no percent code.
   */
  export function readSelection(pattern: string): ISelection | null {
    return readInspectionSelection(pattern);
  }

  /**
   * Write a name so that a pattern matches that name alone. A `/` still joins
   * the names of a path.
   */
  export function escape(name: string): string {
    return escapeInspectionName(name);
  }

  /**
   * Whether a request pattern selects what sits at a path.
   *
   * @throws {Error} For an empty pattern or a `%` that begins no percent code.
   */
  export function matches(path: string, pattern: string): boolean {
    return matchInspectionPath(path, pattern);
  }

  /**
   * List every object of a scene that three.js draws, each with its inspection
   * path, in traversal order.
   *
   * Meshes, lines, points and sprites are listed whether or not they are
   * visible, because a path names a part of the scene, not a state of it.
   * Groups, bones, lights and cameras are not listed; their names appear as
   * segments of the paths beneath them.
   *
   * ```ts
   * for (const { path } of AutoMovieRenderInspectionPath.list(scene)) console.log(path);
   * ```
   */
  export function list(
    root: THREE.Object3D,
  ): IAutoMovieRenderInspectionPath[] {
    return listRenderInspectionPaths(root);
  }
}
