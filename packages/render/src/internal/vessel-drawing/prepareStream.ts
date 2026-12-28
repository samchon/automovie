import { AutoMovieGeometryVesselContents } from "@automovie/geometry";
import type { IAutoMovieModelOutputStream } from "@automovie/interface";
import type * as THREE from "three";

import type { ILooseSurface } from "../loose-matter/ILooseSurface";
import { looseCord } from "../loose-matter/looseCord";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import type { IRedrawnShape } from "./IRedrawnShape";
import { STANDARD_FALL } from "./STANDARD_FALL";
import { prepareRedrawnShape } from "./prepareRedrawnShape";
import { strengthOf } from "./strengthOf";
import { upOf } from "./upOf";

/**
 * Prepare a stream that leaves the origin of a part along its Y axis: a tube along the
 * curve of a thrown body, as thick as the driven flow is at each place. Without a flow, or
 * a free fall that ends it, nothing is drawn.
 */
export function prepareStream(
  { speed, falls }: IAutoMovieModelOutputStream,
  mesh: THREE.Mesh,
  own?: (resource: IOwnedResource) => void,
): IDrivenNumber {
  const { draw }: IRedrawnShape = prepareRedrawnShape(mesh, own);
  /** What is drawn: the flow, and the free fall that bends it, in the axes of the part. */
  let drawnFlow: number | undefined;
  let drawnFall: THREE.Vector3 | undefined;
  return {
    rest: 0,
    write: (flow, gravity = STANDARD_FALL): void => {
      const fall: THREE.Vector3 = upOf(mesh, gravity).multiplyScalar(
        -strengthOf(gravity),
      );
      if (flow === drawnFlow && (flow === 0 || drawnFall!.equals(fall))) return;
      drawnFlow = flow;
      drawnFall = fall;
      const { x, y, z }: THREE.Vector3 = fall;
      const places: readonly AutoMovieGeometryVesselContents.IStreamPlace[] = AutoMovieGeometryVesselContents.stream(
        {
          from: { x: 0, y: 0, z: 0 },
          velocity: { x: 0, y: speed, z: 0 },
          gravity: { x, y, z },
          flow,
          falls,
        },
      );
      if (!places.length) {
        draw(new Float32Array(), new Float32Array());
        return;
      }
      const points: Float32Array = new Float32Array(places.length * 3);
      for (let i: number = 0; i < places.length; ++i) {
        const { place } = places[i]!;
        points[3 * i] = place.x;
        points[3 * i + 1] = place.y;
        points[3 * i + 2] = place.z;
      }
      const cells: Uint32Array = new Uint32Array(
        Math.max(0, places.length - 1) * 2,
      );
      for (let i: number = 0; i + 1 < places.length; ++i) {
        cells[2 * i] = i;
        cells[2 * i + 1] = i + 1;
      }
      const tube: ILooseSurface = looseCord(
        cells,
        (point): number => places[point]!.radius,
        points,
      );
      const positions: Float32Array = new Float32Array(3 * tube.points.length);
      const normals: Float32Array = new Float32Array(positions.length);
      tube.place(points, positions, normals);
      draw(positions, normals, tube.triangles);
    },
  };
}
