import type {
  IAutoMovieMark,
  IAutoMovieMeshDefect,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IAutoMovieRenderInspectionMeasured } from "../../scene/inspection/IAutoMovieRenderInspectionMeasured";
import { INSPECTION_KINDS } from "../inspection-identity/INSPECTION_KINDS";
import { measureGeometryDefects } from "./measureGeometryDefects";

/** Measure engine defects on one mesh and return posed inspection marks. */
export function measureInspectionDefects(
  props: AutoMovieRenderInspectionGeometry.IMeasureDefectsProps,
): IAutoMovieRenderInspectionMeasured {
  const mesh: THREE.Mesh = props.mesh;
  let defects: IAutoMovieMeshDefect[] | undefined = props.measured.get(
    mesh.geometry,
  );
  if (defects === undefined) {
    defects = measureGeometryDefects(mesh.geometry, props.path, props.sliver);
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
      label: INSPECTION_KINDS[kind]!.label,
      color: INSPECTION_KINDS[kind]!.color,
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
