import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { createStillMove } from "./createStillMove";
import { createUpright } from "./createUpright";
import { findLooseMover } from "./findLooseMover";
import { readBeginFrames } from "./readBeginFrames";

/**
 * Find what carries a link.
 *
 * A link whose movement nobody gives stands against the root of its body as at the begin, and goes
 * with that root. When its movement is not given either, it stands in the world.
 *
 * @param movers The list so far. What is new is added.
 * @param seatOf What finds the rigid body that carries a link.
 */
export function findCarrier(
  props: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies" | "led" | "interval">,
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
  body: number,
  link: number,
  beginFrames?: Map<number, readonly Float64Array[]>,
): ILooseCarrier {
  const seat: ILooseSeat | null = seatOf(body, link);
  if (seat)
    return { mover: -1, rigid: seat.rigid, shift: seat.shift, frame: seat.frame, known: true };
  const mover: number = findLooseMover(props, movers, {
    type: "link",
    body,
    link,
  });
  if (mover >= 0)
    return { mover, rigid: -1, shift: -1, frame: createUpright(), known: true };
  const { start } = props.interval;
  let cached: readonly Float64Array[] | undefined = beginFrames?.get(body);
  if (cached === undefined) {
    const own: AutoMoviePhysicsLooseSimulation.IBody | undefined = props.bodies.find(
      (one) => one.body === body,
    );
    if (own) {
      cached = readBeginFrames(own, start);
      beginFrames?.set(body, cached);
    }
  }
  const frame: Float64Array = cached?.[link] ?? createUpright();
  const root: ILooseSeat | null = seatOf(body, 0);
  if (root) {
    const out: Float64Array = new Float64Array(FRAME);
    carryFrame(root.frame, 0, frame, 0, out, 0);
    return {
      mover: -1,
      rigid: root.rigid,
      shift: root.shift,
      frame: out,
      known: false,
    };
  }
  const base: number = findLooseMover(props, movers, {
    type: "link",
    body,
    link: 0,
  });
  return {
    mover: base >= 0
      ? base
      : movers.push({ body: -1, link: -1, move: createStillMove(createUpright(), start) }) - 1,
    rigid: -1,
    shift: -1,
    frame,
    known: false,
  };
}
