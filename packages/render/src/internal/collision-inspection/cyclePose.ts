import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPopulationFormation,
} from "@automovie/geometry";
import * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import { readCycleInfluences } from "../formation-instancing/readCycleInfluences";
import { sampleFormationClipMatrix } from "../formation-instancing/sampleFormationClipMatrix";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * The vertex stage's law for one member: fract(phase + advance + radius *
 * turn), with the radius read from the instance translation in the unit's XZ
 * plane, or the advance alone where the motion is played once, then the mixed
 * baked matrices of the rows that carry the vertex, by their shares, and the
 * member's placement.
 */
export function cyclePose(
  mesh: THREE.InstancedMesh,
  index: number,
  instance: THREE.Matrix4,
  placement: THREE.Matrix4,
  topology: Pick<ICollisionTopology, "positions">,
  cycle: IAutoMovieRenderFormationClip,
  take: IAutoMovieRenderFormationClipTake,
): ((vertex: number, target: THREE.Vector3) => THREE.Vector3) | null {
  const phases:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("automoviePhase");
  const visit: ReturnType<typeof readCycleInfluences> = readCycleInfluences(
    mesh.geometry,
  );
  if (phases === undefined || visit === null) return null;
  const e: number[] = instance.elements;
  const advance: number = cycle.uniforms.automovieCycleAdvance.value;
  const position: number = take.once
    ? advance
    : AutoMovieGeometryPopulationFormation.formationClipPosition(
        { advance, turn: cycle.uniforms.automovieCycleTurn.value },
        phases.getX(index),
        AutoMovieGeometryMath.hypot(e[12]!, e[14]!),
      );
  const matrices: Map<number, THREE.Matrix4> = new Map();
  const rest: THREE.Vector3 = new THREE.Vector3();
  const carried: THREE.Vector3 = new THREE.Vector3();
  return (vertex: number, target: THREE.Vector3): THREE.Vector3 => {
    rest.fromBufferAttribute(topology.positions, vertex);
    target.set(0, 0, 0);
    visit(vertex, (row, share): void => {
      let matrix: THREE.Matrix4 | undefined = matrices.get(row);
      if (matrix === undefined) {
        matrix = sampleFormationClipMatrix(cycle, row, position, take);
        matrices.set(row, matrix);
      }
      target.addScaledVector(carried.copy(rest).applyMatrix4(matrix), share);
    });
    return target.applyMatrix4(placement);
  };
}
