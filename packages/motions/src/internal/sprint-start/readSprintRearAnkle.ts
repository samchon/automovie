import type { ISprintSetChainPoint } from "./ISprintSetChainPoint";

/** Read how far back the rear ankle reaches at its prescribed knee angle. */
export function readSprintRearAnkle(
  hip: ISprintSetChainPoint,
  ankle: ISprintSetChainPoint,
  thigh: number,
  shank: number,
  angle: number,
): number | undefined {
  const reach: number = Math.sqrt(
    thigh * thigh +
      shank * shank -
      2 * thigh * shank * Math.cos((angle * Math.PI) / 180),
  );
  const drop: number = hip.v - ankle.v;
  return Math.abs(drop) < reach
    ? hip.u - Math.sqrt(reach * reach - drop * drop)
    : undefined;
}
