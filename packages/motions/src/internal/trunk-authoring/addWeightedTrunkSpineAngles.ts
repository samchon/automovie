/** A joint's angles with a weight of a turn added. */
export function addWeightedTrunkSpineAngles(
  was: readonly [number, number, number] | undefined,
  more: readonly [number, number, number],
  weight: number,
): readonly [number, number, number] {
  const [flexion, abduction, twist]: readonly [number, number, number] =
    was ?? [0, 0, 0];
  return [
    flexion + more[0] * weight,
    abduction + more[1] * weight,
    twist + more[2] * weight,
  ];
}
