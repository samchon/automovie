/**
 * Read which way a rigid body goes by a force and a moment, for each second squared.
 *
 * @param inerts Seven numbers for each body, as `ILooseSweep.inerts` states them.
 * @param push Three newtons, then three newton metres about its centre of mass.
 */
export function turnRigid(
  inerts: Float64Array,
  rigid: number,
  push: ArrayLike<number>,
): readonly [number, number, number, number, number, number] {
  const [light, xx, yy, zz, yz, zx, xy] = inerts.subarray(
    7 * rigid,
    7 * rigid + 7,
  );
  return [
    light * push[0],
    light * push[1],
    light * push[2],
    xx * push[3] + xy * push[4] + zx * push[5],
    xy * push[3] + yy * push[4] + yz * push[5],
    zx * push[3] + yz * push[4] + zz * push[5],
  ];
}
