import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMover } from "./ILooseMover";
import { findLooseMover } from "./findLooseMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Read the root of a body in the world, as a frame in motion.
 *
 * @param index Place of the body in the list of bodies.
 * @param states Thirteen numbers for each rigid body, in which a free root is found.
 * @returns `null` when nobody tells where it is.
 */
export function readRootFrame({ props, groups, rigids }: ILooseCase, index: number, states: Float64Array, second: number): Float64Array | null {
  const free = groups.find((group) => group.index === index && group.joints === 0);
  if (free) return readRigidFrame(rigids, states, free.first, second);
  const { body }: AutoMoviePhysicsLooseSimulation.IBody = props.bodies[index];
  const movers: ILooseMover[] = [];
  if (findLooseMover(props, movers, { type: "link", body, link: 0 }) < 0) return null;
  const out: Float64Array = new Float64Array(FRAME);
  readMoveFrame(movers[0].move, second, out, 0);
  return out;
}
