import type { IAutoMovieInstantReference, IAutoMovieStagingDuration, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * What a course declares for one body: its beats in order, and the parts that are borne at each.
 *
 * It reads the statements alone and plays nothing. A stated end is not applied, because it cuts
 * the way at a second that only a played staging knows.
 *
 * @param group The act, or the group within it that holds the beats and the inner group `way`.
 * @param around Label of the act around the group, where a contact may last to the `end` of that act.
 */
export function readSupports(group: IAutoMovieStagingGroup, body: string, around?: string): readSupports.ISupports {
  const moments = group.statements.filter((one) => one.type === "instant");
  const beats = moments.map(({ id }) => id);
  const way = group.statements.find((one) => one.type === "group");
  assert.ok(way && way.id === "way");
  const index = (ref: IAutoMovieInstantReference): number => {
    assert.ok(ref.type === "instant");
    const i = beats.findIndex((beat) => ref.id === `@${group.label}/${beat}`);
    assert.ok(i >= 0, ref.id);
    return i;
  };
  const lasts = (to: IAutoMovieInstantReference): boolean =>
    around !== undefined && to.type === "instant" && to.offset === undefined && to.id === `@${around}/end`;
  const spans = way.statements.flatMap((one) => {
    if (one.type !== "relation") return [];
    const { b, during } = one;
    if (!(b.type === "offset" && b.from.type === "body" && b.from.body === body && b.from.frame)) return [];
    const from = index(during.from);
    const to = during.to === null || lasts(during.to) ? beats.length : index(during.to);
    assert.ok(from < to, one.id);
    return [{ part: b.from.frame, from, to }];
  });
  return {
    beats, way,
    sites: (beat) => {
      const i = beats.indexOf(beat);
      assert.ok(i >= 0, beat);
      return spans.filter(({ from, to }) => from <= i && i < to).map(({ part }) => part).sort((a, b) => a === b ? 0 : a < b ? -1 : 1);
    },
    delay: (beat) => moments[beats.indexOf(beat)]?.bounds?.[0]?.prefers,
  };
}
export namespace readSupports {
  /** The beats and supports of a course. */
  export interface ISupports {
    readonly beats: readonly string[];

    /** The group that holds what the act states beside its beats. */
    readonly way: IAutoMovieStagingGroup;

    /** The parts that are borne from this beat on, in the order of their names. */
    readonly sites: (beat: string) => readonly string[];

    /** Seconds that a beat wants after the one before it. */
    readonly delay: (beat: string) => IAutoMovieStagingDuration | undefined;
  }
}
