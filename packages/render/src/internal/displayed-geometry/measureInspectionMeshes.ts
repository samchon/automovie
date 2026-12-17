import type { IAutoMovieMeshDefect } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IAutoMovieRenderInspectionMeasured } from "../../scene/inspection/IAutoMovieRenderInspectionMeasured";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isObjectVisibleInHierarchy } from "./isObjectVisibleInHierarchy";
import { measureInspectionDefects } from "./measureInspectionDefects";
import { measureInspectionEdges } from "./measureInspectionEdges";

/** Find and measure the meshes an inspection draws and requests. */
export function measureInspectionMeshes(
  props: AutoMovieRenderInspectionGeometry.IMeasureMeshesProps,
): AutoMovieRenderInspectionGeometry.IMeasureMeshesResult {
  const meshes: AutoMovieRenderInspectionGeometry.IMeasuredMesh[] = [];
  for (const { path, object } of props.drawn)
    if (
      isMesh(object) &&
      !isBatchedMesh(object) &&
      object.geometry.hasAttribute("position") &&
      isObjectVisibleInHierarchy(object)
    )
      meshes.push({ path, mesh: object });

  const measured: IAutoMovieRenderInspectionMeasured[] = [];
  const kept: AutoMovieRenderInspectionGeometry.IMeasuredMesh[] = meshes.filter(
    (
      { path, mesh }: AutoMovieRenderInspectionGeometry.IMeasuredMesh,
    ): boolean =>
      !props.hidden(path, mesh),
  );
  if (props.asks("edge"))
    for (const { path, mesh } of kept)
      measured.push(
        measureInspectionEdges({ mesh, path }),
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
        measureInspectionDefects({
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
