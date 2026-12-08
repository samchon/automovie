import * as THREE from "three";

import { ASSEMBLY } from "./ASSEMBLY";
import type { IAssemblyGroup } from "./IAssemblyGroup";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import { assemblyPartsByUuid } from "./assemblyPartsByUuid";
import { readBoundAssemblyParts } from "./readBoundAssemblyParts";
import { sameMatrix16 } from "./sameMatrix16";

interface ICachedAssemblyGroups {
  readonly record: readonly IAssemblyPart[];
  readonly bound: readonly IBoundAssemblyPart[];
  readonly rootElements: readonly number[];
  readonly memberElements: Float64Array;
  readonly groups: readonly ReadonlySet<THREE.Object3D>[];
}

const ASSEMBLY_GROUP_CACHE: WeakMap<THREE.Object3D, ICachedAssemblyGroups> =
  new WeakMap();

function sameMemberMatrices(
  cached: Float64Array,
  bound: readonly IBoundAssemblyPart[],
): boolean {
  for (let i: number = 0; i < bound.length; ++i) {
    const elements: readonly number[] = bound[i]!.part.matrixWorld.elements;
    const base: number = i * 16;
    for (let j: number = 0; j < 16; ++j)
      if (cached[base + j] !== elements[j]) return false;
  }
  return true;
}

/**
 * Group built parts by root-relative rigid motion in original part order.
 *
 * Update world matrices before reading. Missing parts invalidate the assembly.
 * MuJoCo uses `body_weldid` in `filterBodyPair`, revision `da8449a`,
 * `src/engine/engine_collision_driver.c:517-523`.
 */
export function readCollisionAssemblyGroups(
  root: THREE.Object3D,
): readonly ReadonlySet<THREE.Object3D>[] | undefined {
  const record: readonly IAssemblyPart[] | undefined =
    root.userData[ASSEMBLY];
  if (record === undefined) return undefined;
  const bound: readonly IBoundAssemblyPart[] | undefined =
    readBoundAssemblyParts(root, record);
  if (bound !== undefined) {
    const cached: ICachedAssemblyGroups | undefined =
      ASSEMBLY_GROUP_CACHE.get(root);
    if (
      cached !== undefined &&
      cached.record === record &&
      cached.bound === bound &&
      sameMatrix16(cached.rootElements, root.matrixWorld.elements) &&
      sameMemberMatrices(cached.memberElements, bound)
    )
      return cached.groups;
  }
  const byUuid: ReadonlyMap<string, THREE.Object3D> | undefined =
    bound === undefined ? assemblyPartsByUuid(root) : undefined;
  const inverse: THREE.Matrix4 = root.matrixWorld.clone().invert();
  const current: THREE.Matrix4 = new THREE.Matrix4();
  const fallbackBuilt: THREE.Matrix4 | undefined =
    bound === undefined ? new THREE.Matrix4() : undefined;
  const motion: THREE.Matrix4 = new THREE.Matrix4();
  const groups: IAssemblyGroup[] = [];
  for (let i: number = 0; i < record.length; ++i) {
    const entry: IAssemblyPart = record[i]!;
    const member: IBoundAssemblyPart | undefined = bound?.[i];
    const part: THREE.Object3D | undefined =
      member?.part ?? byUuid?.get(entry.uuid);
    if (part === undefined) return undefined;
    current.multiplyMatrices(inverse, part.matrixWorld);
    motion.multiplyMatrices(
      current,
      member?.inverseBuilt ?? fallbackBuilt!.fromArray(entry.built).invert(),
    );
    const moved: readonly number[] = motion.elements;
    let group: IAssemblyGroup | undefined = groups.find(
      (g: IAssemblyGroup): boolean =>
        g.motion.every(
          (value: number, index: number): boolean =>
            Math.abs(value - moved[index]!) <=
            2 ** -20 * Math.max(1, Math.abs(value), Math.abs(moved[index]!)),
        ),
    );
    if (group === undefined)
      groups.push((group = { motion: [...moved], parts: new Set() }));
    group.parts.add(part);
  }
  const result: readonly ReadonlySet<THREE.Object3D>[] = groups.map(
    (g: IAssemblyGroup): ReadonlySet<THREE.Object3D> => g.parts,
  );
  if (bound !== undefined) {
    const memberElements: Float64Array = new Float64Array(bound.length * 16);
    for (let i: number = 0; i < bound.length; ++i)
      memberElements.set(bound[i]!.part.matrixWorld.elements, i * 16);
    ASSEMBLY_GROUP_CACHE.set(root, {
      record,
      bound,
      rootElements: [...root.matrixWorld.elements],
      memberElements,
      groups: result,
    });
  }
  return result;
}
