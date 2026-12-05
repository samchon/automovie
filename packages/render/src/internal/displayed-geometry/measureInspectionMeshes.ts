import { isObjectVisibleInHierarchy } from "./isObjectVisibleInHierarchy";
import type { IAutoMovieMeshDefect } from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieRenderInspectionMeasured } from "../../scene/IAutoMovieRenderInspectionMeasured";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { measureInspectionEdges } from "./measureInspectionEdges";
import { measureInspectionDefects } from "./measureInspectionDefects";

/** Find and measure the meshes an inspection draws and requests. */
export function measureInspectionMeshes(
  props: AutoMovieRenderInspectionGeometry.IMeasureMeshesProps,
): AutoMovieRenderInspectionGeometry.IMeasureMeshesResult {
  const meshes: IMeasureInspectionMeshesImplementationMesh[] = [];
  for (const { path, object } of props.drawn)
    if (
      AutoMovieRenderThreeKind.isMesh(object) &&
      !AutoMovieRenderThreeKind.isBatchedMesh(object) &&
      object.geometry.hasAttribute("position") &&
      isObjectVisibleInHierarchy(object)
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

interface IMeasureInspectionMeshesImplementationMesh {
  path: string;
  mesh: THREE.Mesh;
}

interface IMeasureInspectionMeshesImplementationKeptItem {
  path: string;
  mesh: THREE.Mesh;
}
