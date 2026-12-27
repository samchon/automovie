import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryVesselContents,
} from "@automovie/geometry";
import type { IAutoMovieModelOutputStream } from "@automovie/interface";
import type * as THREE from "three";

import type { ILooseSurface } from "../loose-matter/ILooseSurface";
import { looseCord } from "../loose-matter/looseCord";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import type { IRedrawnShape } from "./IRedrawnShape";
import { prepareRedrawnShape } from "./prepareRedrawnShape";
import { upOf } from "./upOf";

/**
 * Prepare a stream that leaves the origin of a part along its Y axis: a tube along the
 * curve of a thrown body, as thick as the driven flow is at each place. Without a flow
 * nothing is drawn.
 */
export function prepareStream(
  { speed, falls }: IAutoMovieModelOutputStream,
  mesh: THREE.Mesh,
  own?: (resource: IOwnedResource) => void,
): IDrivenNumber {
  const { draw }: IRedrawnShape = prepareRedrawnShape(mesh, own);
  /** What is drawn: the flow, and the way up that it falls against. */
  let drawnFlow: number | undefined;
  let drawnUp: THREE.Vector3 | undefined;
  return {
    rest: 0,
    write: (flow): void => {
      const up: THREE.Vector3 = upOf(mesh);
      if (flow === drawnFlow && (flow === 0 || drawnUp!.equals(up))) return;
      drawnFlow = flow;
      drawnUp = up.clone();
      const { x, y, z }: THREE.Vector3 = up.multiplyScalar(
        -AutoMovieGeometryGravity.STANDARD,
      );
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
      const points: Float32Array = Float32Array.from(
        places.flatMap(({ place }): readonly number[] => [
          place.x,
          place.y,
          place.z,
        ]),
      );
      const tube: ILooseSurface = looseCord(
        places.slice(1).flatMap((_, i): readonly number[] => [i, i + 1]),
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
