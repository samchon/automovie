import { HumanArmConnect } from "./HumanArmConnect";

/*
 * The configuration of a path, without its share coordinate, where its share
 * (its last coordinate, rising along it) reaches a value.
 */
export function readHumanArmSeedPathAt(
  path: readonly (readonly number[])[],
  share: number,
): number[] {
  function s(q: readonly number[]): number {
    return q[q.length - 1]!;
  }
  for (let i: number = 1; i < path.length; ++i)
    if (share <= s(path[i]!) || i === path.length - 1) {
      const piece: number = s(path[i]!) - s(path[i - 1]!);
      return HumanArmConnect.lerp(
        path[i - 1]!,
        path[i]!,
        piece > 0
          ? Math.min(1, Math.max(0, (share - s(path[i - 1]!)) / piece))
          : 1,
      ).slice(0, -1);
    }
  return path[0]!.slice(0, -1);
}
