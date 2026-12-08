import type {
  IAutoMovieSectionPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readInspectionNumber } from "./readInspectionNumber";
import { readInspectionVector } from "./readInspectionVector";

/**
 * The cut a text spells, in either of its two forms.
 */
export function parseInspectionRequestSection(
  text: string | null | undefined,
): IAutoMovieSectionPlane | null {
  if (text === null || text === undefined) return null;
  function refuse(): never {
    throw new Error(
      `Inspection section "${text}" is neither an axis cut such as y:1.2 or -x:0 nor px,py,pz:nx,ny,nz with a direction that is not zero`,
    );
  }
  const halves: string[] = text.split(":");
  if (halves.length !== 2) return refuse();

  // Axis form: the sign names the side that is cut away.
  const axis: RegExpExecArray | null = /^([+-]?)([xyz])$/.exec(
    halves[0]!.trim(),
  );
  if (axis !== null) {
    const offset: number | null = readInspectionNumber(halves[1]!);
    if (offset === null) return refuse();
    const sign: number = axis[1] === "-" ? -1 : 1;
    return {
      point: {
        x: axis[2] === "x" ? offset : 0,
        y: axis[2] === "y" ? offset : 0,
        z: axis[2] === "z" ? offset : 0,
      },
      normal: {
        x: axis[2] === "x" ? sign : 0,
        y: axis[2] === "y" ? sign : 0,
        z: axis[2] === "z" ? sign : 0,
      },
    };
  }

  // General form: a point and the direction cut away.
  const point: IAutoMovieVector3 | null = readInspectionVector(halves[0]!);
  const normal: IAutoMovieVector3 | null = readInspectionVector(halves[1]!);
  if (
    point === null ||
    normal === null ||
    (normal.x === 0 && normal.y === 0 && normal.z === 0)
  )
    return refuse();
  return { point, normal };
}
