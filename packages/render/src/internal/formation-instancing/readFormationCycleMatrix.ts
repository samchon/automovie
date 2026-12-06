import * as THREE from "three";

import type { IFormationCycleMatrixRead } from "./IFormationCycleMatrixRead";

/** Read the common table layout in exact or adjacent-sample mode. */
export function readFormationCycleMatrix(
  props: IFormationCycleMatrixRead,
): THREE.Matrix4 {
  const { matrices, part, samples, sample, blend }: IFormationCycleMatrixRead =
    props;
  function entry(address: number, sampleIndex: number): number {
    return matrices[address + sampleIndex * 4]!;
  }
  function read(row: number, column: number): number {
    const address: number = (part * 3 + row) * samples * 4 + column;
    return blend === undefined
      ? entry(address, sample)
      : entry(address, sample) * (1 - blend.share) +
          entry(address, blend.second) * blend.share;
  }
  return new THREE.Matrix4().set(
    read(0, 0),
    read(0, 1),
    read(0, 2),
    read(0, 3),
    read(1, 0),
    read(1, 1),
    read(1, 2),
    read(1, 3),
    read(2, 0),
    read(2, 1),
    read(2, 2),
    read(2, 3),
    0,
    0,
    0,
    1,
  );
}
