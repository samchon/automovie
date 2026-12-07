import type { IAutoMovieInspectionUnderlayCorners } from "@automovie/interface";

import type { IFloorText } from "./IFloorText";
import { UNDERLAY_OPACITY } from "./UNDERLAY_OPACITY";
import { parseInspectionRequestFloor } from "./parseInspectionRequestFloor";

/**
 * The corner form `name:x0,z0,x1,z1` with optional `@y=` and `@opacity=`.
 */
export function cornerUnderlay(
  text: string,
  colon: number,
): IAutoMovieInspectionUnderlayCorners {
  const name: string = text.slice(0, colon).trim();
  const read: IFloorText | null = parseInspectionRequestFloor(
    text.slice(colon + 1),
    ["y", "opacity"],
  );
  const opacity: number = read?.options.get("opacity") ?? UNDERLAY_OPACITY;
  if (
    name === "" ||
    read === null ||
    read.min.x >= read.max.x ||
    read.min.z >= read.max.z ||
    opacity <= 0 ||
    opacity > 1
  )
    throw new Error(
      `Inspection underlay "${text}" is neither name:x0,z0,x1,z1 in metres with x0 < x1 and z0 < z1 nor name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1, each with optional @y= the floor height and @opacity= in (0, 1]`,
    );
  return {
    kind: "corners",
    name,
    min: read.min,
    max: read.max,
    y: read.options.get("y") ?? 0,
    opacity,
  };
}
