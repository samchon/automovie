import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";
import { inspectionEntityPathOfImplementation } from "../internal/inspection-identity/inspectionEntityPathOfImplementation";
import { inspectionPathOfImplementation } from "../internal/inspection-identity/inspectionPathOfImplementation";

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
  /**
   * Return the object path below root, joining nonempty names with /. The root
   * itself has an empty path; unnamed objects add no segment, while a name
   * containing / contributes those segments.
   *
   * @throws {Error} When the object is not the root or beneath it.
   */
  export function pathOf(props: IPathOfProps): string {
    return inspectionPathOfImplementation(props.root, props.object);
  }
  /**
   * Return a unique identity below root. Repeated named siblings take #k in
   * depth-first child order; unnamed nodes add their child index. A supplied
   * frontier cache is reused while the graph remains unchanged.
   *
   * @throws {Error} When the object is not the root or beneath it.
   */
  export function entityPathOf(props: IEntityPathOfProps): string {
    return inspectionEntityPathOfImplementation(
      props.root,
      props.object,
      props.frontiers,
    );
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
   * for (const { path } of listInspectionPaths(scene)) console.log(path);
   * ```
   */
  export function list(
    root: THREE.Object3D,
  ): IAutoMovieRenderInspectionPath[] {
    const paths: IAutoMovieRenderInspectionPath[] = [];
    root.traverse((object: THREE.Object3D): void => {
      if (
        AutoMovieRenderThreeKind.isMesh(object) ||
        AutoMovieRenderThreeKind.isLine(object) ||
        AutoMovieRenderThreeKind.isPoints(object) ||
        AutoMovieRenderThreeKind.isSprite(object)
      )
        paths.push({ path: AutoMovieRenderInspectionPath.pathOf({ root, object }), object });
    });
    return paths;
  }
}
