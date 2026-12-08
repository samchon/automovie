import type {
  IAutoMovieInspectionUnderlay,
  IAutoMovieInspectionUnderlayPins,
} from "@automovie/interface";

import { UNDERLAY_OPACITY } from "./UNDERLAY_OPACITY";
import { readInspectionNumber } from "./readInspectionNumber";

/**
 * The pin form `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1` with optional `@y=` and
 * `@opacity=`: exactly two pins, each an image pixel and the floor point it
 * shows, differing in both image and floor.
 */
export function pinUnderlay(text: string): IAutoMovieInspectionUnderlayPins {
  function refuse(): never {
    throw new Error(
      `Inspection underlay "${text}" is neither name:x0,z0,x1,z1 nor name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1, two image pixels from the top-left corner with the floor points in metres they show, differing in both image and floor, each with optional @y= the floor height and @opacity= in (0, 1]`,
    );
  }
  const [head, ...items]: string[] = text.split("@");
  const name: string = head!.trim();
  const pins: IAutoMovieInspectionUnderlay.IPin[] = [];
  const options: Map<string, number> = new Map<string, number>();
  for (const item of items) {
    const pair: RegExpExecArray | null = /^\s*([a-z]+)\s*=(.*)$/u.exec(item);
    if (pair === null) return refuse();
    const key: string = pair[1]!;
    if (key === "pin") {
      const values: (number | null)[] = pair[2]!
        .split(",")
        .map((value: string): number | null => readInspectionNumber(value));
      if (
        values.length !== 4 ||
        values.some((value: number | null): boolean => value === null)
      )
        return refuse();
      const [u, v, x, z]: number[] = values as number[];
      pins.push({ pixel: { u: u!, v: v! }, floor: { x: x!, z: z! } });
      continue;
    }
    const value: number | null = readInspectionNumber(pair[2]!);
    if (
      (key !== "y" && key !== "opacity") ||
      value === null ||
      options.has(key)
    )
      return refuse();
    options.set(key, value);
  }
  const opacity: number = options.get("opacity") ?? UNDERLAY_OPACITY;
  if (name === "" || pins.length !== 2 || opacity <= 0 || opacity > 1)
    return refuse();
  const first: IAutoMovieInspectionUnderlay.IPin = pins[0]!;
  const second: IAutoMovieInspectionUnderlay.IPin = pins[1]!;
  if (
    (first.pixel.u === second.pixel.u && first.pixel.v === second.pixel.v) ||
    (first.floor.x === second.floor.x && first.floor.z === second.floor.z)
  )
    return refuse();
  return {
    kind: "pins",
    name,
    pins: [first, second],
    y: options.get("y") ?? 0,
    opacity,
  };
}
