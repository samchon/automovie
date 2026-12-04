import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderInspectionKinds } from "../../scene/AutoMovieRenderInspectionKinds";
import type { IAutoMovieRenderInspectionMeasured } from "../../scene/IAutoMovieRenderInspectionMeasured";
import type { IMeasureInspectionEdgesProps } from "./IMeasureInspectionEdgesProps";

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
export function measureInspectionEdges(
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
