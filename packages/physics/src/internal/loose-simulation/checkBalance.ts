import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { MOVES } from "./MOVES";
import { measureApart } from "./measureApart";
import { prepareSpan } from "./prepareSpan";
import { standStill } from "./standStill";
import { stepLoose } from "./stepLoose";

/**
 * Tell whether everything is where its forces balance.
 *
 * What stayed for a while may still begin to fall, creep or drift. So one long step is made
 * with everything that leads standing still. What swings about a place ends at that place, and
 * a strain that runs behind its stress has run out. What nothing holds goes away.
 *
 * Sheets and volumes have no such step, because each of their conditions is met once in a step. That they
 * stayed counts for them.
 *
 * @param second Second of the state.
 * @param budget Operations that are left. They are counted down.
 * @reference Baraff and Witkin, Large steps in cloth simulation, SIGGRAPH 1998, section 1: an
 *   implicit step that is long against the swings goes to the place of rest.
 */
export function checkBalance(
  one: ILooseCase,
  state: ILooseState,
  second: number,
  budget: { left: number },
): boolean {
  if (one.meshes) return true;
  const still: ILooseCase = standStill(one, second);
  const read: ILooseStep | number = stepLoose(
    still,
    prepareSpan(still, second, second + LONG, state),
    state,
    second,
    second + LONG,
    false,
    budget,
  );
  return typeof read !== "number" &&
    measureApart(one, read.state, state) <= MOVES * one.distance;
}

/** Seconds of a step in which a mass counts as nothing beside a stiffness, and a slow movement goes far. */
const LONG: number = 64;
