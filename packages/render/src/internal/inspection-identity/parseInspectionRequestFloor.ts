import type { IFloorText } from "./IFloorText";
import { readInspectionNumber } from "./readInspectionNumber";

/**
 * The floor rectangle `x0,z0,x1,z1` and its `@key=value` options, or null when
 * the text is not that form or names an option outside `keys`.
 */
export function parseInspectionRequestFloor(
  text: string,
  keys: readonly string[],
): IFloorText | null {
  const [head, ...rest]: string[] = text.split("@");
  const corners: (number | null)[] = head!
    .split(",")
    .map((item: string): number | null => readInspectionNumber(item));
  if (
    corners.length !== 4 ||
    corners.some((value: number | null): boolean => value === null)
  )
    return null;
  const [x0, z0, x1, z1]: number[] = corners as number[];
  const options: Map<string, number> = new Map<string, number>();
  for (const item of rest) {
    const pair: RegExpExecArray | null = /^\s*([a-z]+)\s*=(.*)$/u.exec(item);
    const value: number | null =
      pair === null ? null : readInspectionNumber(pair[2]!);
    if (
      pair === null ||
      value === null ||
      !keys.includes(pair[1]!) ||
      options.has(pair[1]!)
    )
      return null;
    options.set(pair[1]!, value);
  }
  return { min: { x: x0!, z: z0! }, max: { x: x1!, z: z1! }, options };
}
