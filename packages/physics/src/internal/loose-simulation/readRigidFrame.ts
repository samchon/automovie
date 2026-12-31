import { AutoMovieGeometryMath } from "@automovie/geometry";

import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { readMoveFrame } from "../influence/readMoveFrame";
import { writeRootFrame } from "../influence/writeRootFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseRigid } from "./ILooseRigid";

/**
 * Read the frame of the link of a rigid body, or of one that moves inside it, in motion.
 *
 * @param states Thirteen numbers for each rigid body, about its centre of mass.
 * @param number Number of the rigid body.
 * @param shift Number of the movement inside it, or -1 for its own link.
 * @param side Whose rates count where such a movement jumps.
 * @param root Its root there, from {@link writeRoots}. Absent, it is written here.
 */
export function readRigidFrame(
  { rigids, shifts }: Pick<ILooseCase, "shifts"> & { readonly rigids: readonly Pick<ILooseRigid, "shape">[] },
  states: Float64Array,
  number: number,
  second: number,
  shift: number = -1,
  side: "left" | "right" = "right",
  root?: Float64Array,
): Float64Array {
  const { shape } = rigids[number];
  const at: number = side === "left" && !shape.firm
    ? AutoMovieGeometryMath.adjacentFloat64(second, false)
    : second;
  const out: Float64Array = new Float64Array(FRAME);
  writeRootFrame(
    root ?? writeRoot(
      shape,
      at,
      states.subarray(STATE * number, STATE * (number + 1)),
      1,
    ),
    out,
    0,
  );
  if (shift < 0) return out;
  const own: Float64Array = new Float64Array(FRAME);
  readMoveFrame(shifts[shift].move, second, own, 0, side);
  const moved: Float64Array = new Float64Array(FRAME);
  carryFrame(out, 0, own, 0, moved, 0);
  return moved;
}
