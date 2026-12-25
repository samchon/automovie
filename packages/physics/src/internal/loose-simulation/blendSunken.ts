import type { ILooseSunken } from "./ILooseSunken";

/** The place between two others, a share of the way from the first to the second. */
export function blendSunken(
  from: ILooseSunken,
  to: ILooseSunken,
  share: number,
): ILooseSunken {
  function blend(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
  ): [number, number, number] {
    return [
      a[0] + share * (b[0] - a[0]),
      a[1] + share * (b[1] - a[1]),
      a[2] + share * (b[2] - a[2]),
    ];
  }
  const [x, y, z] = blend(from.normal, to.normal);
  const size: number = Math.sqrt(x * x + y * y + z * z);
  return {
    place: blend(from.place, to.place),
    depth: from.depth + share * (to.depth - from.depth),
    normal: size > 0 ? [x / size, y / size, z / size] : from.normal,
  };
}
