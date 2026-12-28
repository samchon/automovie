import type {
  IAutoMovieDirections,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseRow } from "./ILooseRow";
import type { ILooseSeat } from "./ILooseSeat";
import { findCarrier } from "./findCarrier";
import { readBreaks } from "./readBreaks";

/** The fields of a hold in the order of its six numbers. */
const NAMES: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];

/**
 * Close the loops of the rigs through what is moved here, each as a hold between its two links.
 *
 * A loop between two links that are led, or that one rigid body carries, is a matter of what leads.
 *
 * @param movers What leads so far. The carriers are added.
 */
export function prepareLoops(
  props: AutoMoviePhysicsLooseSimulation.IProps,
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): readonly ILooseHold[] {
  const beginFrames: Map<number, readonly Float64Array[]> = new Map();
  return props.bodies.flatMap(({ body, rig }, index) => rig.couplings.flatMap((
    coupling,
    number,
  ): readonly ILooseHold[] => {
    if (coupling.type !== "loop") return [];
    // Both lists have one order, and what a loop bears stands in the declared one alone.
    const declared = rig.rig.couplings?.[number];
    if (
      seatOf(body, coupling.a.link)?.rigid === seatOf(body, coupling.b.link)?.rigid
    )
      return [];
    function readEnd(
      { link, transform }: IAutoMovieResolvedRig.IFixed,
    ): ILooseEnd {
      const { mover, rigid, shift, frame }: ILooseCarrier = findCarrier(props, movers, seatOf, body, link, beginFrames);
      const [at, own]: readonly Float64Array[] = [new Float64Array(FRAME), new Float64Array(FRAME)];
      writeStillFrame(transform, at, 0);
      carryFrame(frame, 0, at, 0, own, 0);
      return { points: [], weights: [], mover, rigid, shift, own, index: -1 };
    }
    const rows: readonly ILooseRow[] = NAMES.flatMap((
      name,
      axis,
    ): readonly ILooseRow[] => {
      const direction = coupling.hold[name] ?? { type: "held", value: 0 };
      if (direction.type !== "held" && direction.type !== "bounded") return [];
      const { least, most } = direction.type === "held" ? { least: direction.value, most: direction.value } : direction;
      return [{ axis: axis as ILooseRow["axis"], least: stand(least), most: stand(most) }];
    });
    return [{
      statement: -1, during: { start: -Infinity, end: Infinity }, a: readEnd(coupling.b), b: readEnd(coupling.a), directions: new Float64Array(0), turns: false, rows,
      breaks: readBreaks(declared?.type === "loop" ? declared.breaks : undefined), loop: { index, coupling: number },
    }];
  }));
}

/** A number of a rig as a curve that stands. A rig has no clock, so its reading admits nothing else. */
function stand(value: unknown): IAutoMovieStagedCurve | null {
  return typeof value === "number"
    ? {
        kind: "scalar",
        width: 1,
        times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(value, 0, 0, 0),
      }
    : null;
}
