import * as THREE from "three";
import type { IAssemblyPart } from "./IAssemblyPart";
import { ASSEMBLY } from "./ASSEMBLY";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import { readBoundAssemblyParts } from "./readBoundAssemblyParts";
import { assemblyPartsByUuid } from "./assemblyPartsByUuid";

/**
 * Read a built assembly's parts grouped by the rigid motion each has made,
 * relative to the root, since it was built. Parts moved by one transform (all
 * of them when none moved) keep their built relation to each other and are
 * one rigid group, as an articulated boat's hull, cockpit, mast and fittings
 * stay one while its boom and rudder turn. This is MuJoCo's weld: bodies no
 * joint separates are one body whose geoms never collide with each other
 * (`body_weldid` in `filterBodyPair`, mujoco `da8449a`,
 * `src/engine/engine_collision_driver.c:517-523`). A part that moved alone is
 * a group of its own.
 *
 * @param root A visible object, after the frame's world-matrix update.
 * @returns The groups in the order of their first part as built, or undefined
 *   when none was built or a part is no longer under the root (a clone's
 *   parts carry new uuids).
 */
export function readCollisionAssemblyGroups(
  root: THREE.Object3D,
): readonly ReadonlySet<THREE.Object3D>[] | undefined {
  const record: readonly IAssemblyPart[] | undefined =
    root.userData[ASSEMBLY];
  if (record === undefined) return undefined;
  const bound: readonly IBoundAssemblyPart[] | undefined =
    readBoundAssemblyParts(root, record);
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
          (value: number, i: number): boolean =>
            Math.abs(value - moved[i]!) <=
            2 ** -20 * Math.max(1, Math.abs(value), Math.abs(moved[i]!)),
        ),
    );
    if (group === undefined)
      groups.push((group = { motion: [...moved], parts: new Set() }));
    group.parts.add(part);
  }
  return groups.map(
    (g: IAssemblyGroup): ReadonlySet<THREE.Object3D> => g.parts,
  );
}

/*
 * The parts of an assembly that made one rigid motion since build, and that
 * motion, column-major.
 */
interface IAssemblyGroup {
  readonly motion: readonly number[];
  readonly parts: Set<THREE.Object3D>;
}
