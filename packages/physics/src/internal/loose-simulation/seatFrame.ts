import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { createUpright } from "./createUpright";
import { findCarrier } from "./findCarrier";
import { findLooseMover } from "./findLooseMover";

/**
 * Find what carries the frame of a law: something that leads, a rigid body that is moved here, or a mean of such.
 *
 * @param movers What leads so far. What is new is added.
 * @param seatOf What finds the rigid body that carries a link.
 * @returns `null` when nobody tells how the frame moves.
 */
export function seatFrame(
  statement: number,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
): ILooseEnd | null {
  const none: ILooseEnd = {
    points: [],
    weights: [],
    mover: -1,
    rigid: -1,
    shift: -1,
    own: null,
    index: -1,
  };
  if (frame.type === "told") return null;
  if (frame.type === "moves")
    return {
      ...none,
      mover: findLooseMover(props, movers, frame),
      own: createUpright(),
    };
  const at: Float64Array = new Float64Array(FRAME);
  writeStillFrame(frame.at, at, 0);
  if (frame.type === "made") {
    const counted = frame.members.filter(({ weight }) => weight > 0);
    const whole: number = counted.reduce((sum, { weight }) => sum + weight, 0);
    const members = counted.map(({ frame: inner, weight }) => ({
      end: seatFrame(statement, props, movers, seatOf, inner),
      weight: weight / whole,
    }));
    const known = members.flatMap(({ end, weight }) => (end
      ? [{ end, weight }]
      : []));
    return known.length > 0 && known.length === members.length
      ? { ...none, own: at, made: { statement, members: known } }
      : null;
  }
  const { mover, rigid, shift, frame: carrier, known } = findCarrier(
    props,
    movers,
    seatOf,
    frame.body,
    frame.link,
  );
  if (!known) return null;
  const own: Float64Array = new Float64Array(FRAME);
  carryFrame(carrier, 0, at, 0, own, 0);
  return { ...none, mover, rigid, shift, own };
}
