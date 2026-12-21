import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { sampleFormationCycleMatrix } from "../formation-instancing/sampleFormationCycleMatrix";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * The vertex stage's law for one member: fract(phase + advance + radius *
 * turn), with the radius read from the instance translation in the unit's XZ
 * plane, then the part's mixed baked matrix and the member's placement.
 */
export function cyclePose(
  mesh: THREE.InstancedMesh,
  index: number,
  instance: THREE.Matrix4,
  placement: THREE.Matrix4,
  topology: ICollisionTopology,
  cycle: IAutoMovieRenderFormationCycle,
  take: IAutoMovieRenderFormationCycleTake,
): ((vertex: number, target: THREE.Vector3) => THREE.Vector3) | null {
  const phases:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("automoviePhase");
  const parts:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("automoviePart");
  if (phases === undefined || parts === undefined) return null;
  const e: number[] = instance.elements;
  const position: number = AutoMovieGeometryPopulationFormation.formationCyclePosition(
    {
      advance: cycle.uniforms.automovieCycleAdvance.value,
      turn: cycle.uniforms.automovieCycleTurn.value,
    },
    phases.getX(index),
    Math.hypot(e[12]!, e[14]!),
  );
  const matrices: Map<number, THREE.Matrix4> = new Map();
  return (vertex: number, target: THREE.Vector3): THREE.Vector3 => {
    const part: number = parts.getX(vertex);
    let matrix: THREE.Matrix4 | undefined = matrices.get(part);
    if (matrix === undefined) {
      matrix = sampleFormationCycleMatrix(cycle, part, position, take);
      matrices.set(part, matrix);
    }
    return target
      .fromBufferAttribute(topology.positions, vertex)
      .applyMatrix4(matrix)
      .applyMatrix4(placement);
  };
}
