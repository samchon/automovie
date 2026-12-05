import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";

/**
 * A chain capsule's radius along its axis from its first end.
 * Parameter radii: The capsule's two end radii, equal for one radius.
 * Returns: The reader of metres, at a share of the axis, 0 at the first end and 1
 * at the other.
 */
export function prepareHumanWeaponGirth(
  radii: HumanWeaponGirthGirthRadii,
): (share: number) => number {
  const first: number = radii[0];
  const span: number = radii[1] - first;
  return (share: number): number => first + span * share;
}
