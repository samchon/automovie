import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../IHumanPerformanceState";
import type { IGiven } from "./IGiven";
import { answer } from "./answer";
import { dirtyAhead } from "./dirtyAhead";
import { given } from "./given";
import { leading } from "./leading";
import { ordered } from "./ordered";
import { pending } from "./pending";
import { performers } from "./performers";
import { plan } from "./plan";
import { replan } from "./replan";
import { track } from "./track";

/*
 * Plans a performance's entities beside its people, the people leading.
 *
 * The entities that read no performer are planned first, each after the
 * entities it reads (topological order; a cycle is refused), on empty cue
 * tracks, and the people are placed reading them. The cues the placed
 * actions give an entity form its track, in film seconds, ordered by second
 * and then name; a cued entity is planned again on its track and the people
 * placed again against it. The aid must not depend on its own effect, so the
 * second placement's cues must equal the first's, or the performance is
 * refused. An entity that reads a performer (a cart a person leads), or an
 * entity that reads such an entity, is planned last, on the placed people,
 * which may therefore not read it.
 */

/**
 * The resolved performance, its entities planned and its people placed
 * against them.
 * Parameter input: The performance's input.
 * Parameter place: Places the people against the entities' readers.
 * Returns: The resolved state, whose entity readers include the led ones.
 * On a repeated or taken id, a read of an unknown id, a cycle of reads, a
 * person reading an entity a performer leads, a cue to an unplaced id, or
 * cues that change when their entity is re-planned.
 */
export function resolve(
  input: IAutoMovieMotionHumanPerformance.IInput,
  place: (
    entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  ) => IHumanPerformanceState,
): IHumanPerformanceState {
  const entities: readonly IAutoMovieMotionHumanPerformance.IEntity[] =
    input.entities ?? [];
  if (entities.length === 0) return place([]);
  const order: readonly number[] = ordered(input, entities);
  const led: readonly boolean[] = leading(input, entities, order);
  const ahead: readonly number[] = order.filter(
    (index: number): boolean => !led[index]!,
  );
  const after: readonly number[] = order.filter(
    (index: number): boolean => led[index]!,
  );
  const first: IAutoMovieMotionHumanPerformanceState.IPlannedEntity[] =
    pending(entities, led);
  plan(first, ahead, track([]), []);
  const state: IHumanPerformanceState = place(first);
  const cues: readonly IGiven[] = given(input, state, entities);
  const tracks: ReturnType<typeof track> = track(cues);
  const dirty: Set<number> = dirtyAhead(entities, ahead, tracks);
  const answered: IHumanPerformanceState =
    dirty.size !== 0
      ? answer(
          input,
          place,
          replan(first, entities, led, ahead, dirty, tracks),
          [],
          cues,
          tracks,
        )
      : state;
  // The led entities are planned last, on the placed people; the state's
  // readers gain them, since no person reads them.
  if (after.length !== 0)
    plan(answered.entities, after, tracks, performers(answered));
  return answered;
}
