import type * as THREE from "three";

import type { IFlowFrame } from "./IFlowFrame";
import type { IFlowSurface } from "./IFlowSurface";

/**
 * Find for every copy of every mesh of one second the same one of the next.
 *
 * A mesh is the same by being the same object, whatever its name and place, as
 * long as its vertices are the same ones. A copy is the same by the member it
 * stands for, since a crowd that is sorted anew gives it another number.
 *
 * @returns For each surface of `now` its first row in `rows`, or -1 where the
 *   next second has nothing of it. A row holds four numbers: the texel of the
 *   copy's first vertex in the next second and its body there, or -1 and 0 for
 *   a copy that is gone, then two that are not used.
 */
export function matchFlowSurfaces(
  now: Pick<IFlowFrame, "surfaces">,
  next: Pick<IFlowFrame, "surfaces">,
): { readonly firsts: readonly number[]; readonly rows: readonly number[] } {
  const later: Map<THREE.Mesh, IFlowSurface> = new Map(
    next.surfaces.map((surface: IFlowSurface): [THREE.Mesh, IFlowSurface] => [
      surface.mesh,
      surface,
    ]),
  );
  const rows: number[] = [];
  const firsts: number[] = now.surfaces.map((surface: IFlowSurface): number => {
    const found: IFlowSurface | undefined = later.get(surface.mesh);
    if (
      found === undefined ||
      surface.offset < 0 ||
      found.offset < 0 ||
      found.topology !== surface.topology ||
      found.vertices !== surface.vertices ||
      (found.members === undefined) !== (surface.members === undefined)
    )
      return -1;
    const places: Map<number, number> | undefined =
      found.members === undefined || sameSlotOrder(surface, found)
        ? undefined
        : new Map(
            found.members.map((member: number, at: number): [number, number] => [
              member,
              at,
            ]),
          );
    const first: number = rows.length / 4;
    for (let copy: number = 0; copy < surface.copies; ++copy) {
      const at: number =
        places === undefined
          ? copy < found.copies
            ? copy
            : -1
          : (places.get(surface.members![copy]!) ?? -1);
      if (at < 0) rows.push(-1, 0, 0, 0);
      else rows.push(found.offset + at * found.vertices, found.body + at, 0, 0);
    }
    return first;
  });
  return { firsts, rows };
}

/**
 * Population batches keep their slots in increasing order, possibly with gaps.
 * Equal lists alone would miss duplicate slots, whose last copy wins in the map.
 */
function sameSlotOrder(now: IFlowSurface, next: IFlowSurface): boolean {
  const before = now.members;
  const after = next.members;
  if (
    before === undefined ||
    after === undefined ||
    before.length !== now.copies ||
    after.length !== next.copies ||
    before.length !== after.length
  )
    return false;
  let previous: number = -1;
  for (let i: number = 0; i < before.length; ++i) {
    const slot: number = before[i]!;
    if (
      !Number.isSafeInteger(slot) ||
      slot <= previous ||
      Object.is(slot, -0) ||
      !Object.is(slot, after[i])
    )
      return false;
    previous = slot;
  }
  return true;
}
