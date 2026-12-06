import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import {
  collectHumanObjectWriters,
} from "../../../../../packages/motions/src/internal/object-articulation/collectHumanObjectWriters";
import {
  readProvisionalHumanObjectTravel,
} from "../../../../../packages/motions/src/internal/object-articulation/readProvisionalHumanObjectTravel";
import {
  beginHumanTether,
} from "../../../../../packages/motions/src/internal/tethered-props/beginHumanTether";
import { composeHumanPerson } from "../../../../../packages/motions/src/internal/frame-composition/composeHumanPerson";
import {
  prepareFindSettledHumanSegment,
} from "../../../../../packages/motions/src/internal/action-placement/prepareFindSettledHumanSegment";
import { standingPerformanceState } from "./standingPerformanceState";
import type { IHumanPerformanceState } from "../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * A performance state among the given props whose person's actions are
 * replaced by the given ones, for unit tests of the readers of placed actions:
 * each is a copy of the first stand at its own placement, with no inherited
 * contacts. Props read the replacement actions' writers without admitting them,
 * so a caller can exercise admission separately.
 *
 * @param props The props.
 * @param actions The actions' placements and prepared motion fields.
 * @returns The state.
 */
export async function actingPerformanceState(
  props: IAutoMovieMotionHumanProp[],
  actions: readonly actingPerformanceState.IAction[],
): Promise<IHumanPerformanceState> {
  const { state } = await standingPerformanceState(props);
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
  person.segments = actions.map(
    (
      action: actingPerformanceState.IAction,
      index: number,
    ): IAutoMovieMotionHumanSegment => {
      const segment: IAutoMovieMotionHumanSegment = {
        ...template,
        index,
        entry: index,
        offset: action.start,
        entryTime: action.entryTime ?? action.start,
        end: action.end,
        motion: {
          ...template.motion,
          end: action.duration,
          contacts: [],
          ...action.motion,
        },
      };
      delete segment.prepare;
      return segment;
    },
  );
  const intent = person.intended[0]!;
  person.intended = actions.map(() => intent);
  person.entered = prepareFindSettledHumanSegment(person.segments);
  composeHumanPerson(person);

  for (const prop of state.props) {
    delete prop.grips;
    const writers: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
      collectHumanObjectWriters(state, prop.prop);
    prop.writers = () => writers;
    prop.travel = (t) => readProvisionalHumanObjectTravel(writers, t);
    for (const tied of prop.tethered)
      tied.start = beginHumanTether(state, tied.tether);
  }
  return state;
}

/** Companion types of {@link actingPerformanceState}. */
export namespace actingPerformanceState {
  /** One action's placement and prepared motion fields. */
  export interface IAction {
    /** Its motion's zero, film seconds. */
    start: number;

    /** When it entered, film seconds; its start by default. */
    entryTime?: number;

    /** Its end, film seconds. */
    end: number;

    /** Its motion's duration, seconds. */
    duration: number;

    /** Prepared metadata laid over the stand's. */
    motion?: Partial<
      Pick<IAutoMovieMotionHumanPrepared, "contacts" | "drives" | "launches">
    >;
  }
}
