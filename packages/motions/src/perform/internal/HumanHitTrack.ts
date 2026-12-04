import { AutoMovieEngineCompositionContact } from "@automovie/engine";
import {
  type IAutoMovieInteractionEvent,
  type IAutoMovieMotionHumanHitTrack,
  type IAutoMovieMotionHumanPerformanceState,
  type IAutoMovieMotionHumanPreparedWeapon,
  type IAutoMovieResolveContactEvents,
  type IAutoMovieScheduleCue,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistance } from "../../internal/collider-distance/prepareHumanCollidersDistance";
import { prepareHumanCollidersDistanceToSegment } from "../../internal/collider-distance/prepareHumanCollidersDistanceToSegment";
import { HumanPerformanceHits } from "./HumanPerformanceHits";
import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import { HumanSegmentClock } from "./HumanSegmentClock";
import type { IHumanSweptWeapon } from "../../internal/human-hit-resolution/IHumanSweptWeapon";
import {
  findHumanPerson,
} from "../../internal/action-placement";
import { prepareSweepHumanWeapon } from "../../internal/human-hit-resolution/prepareSweepHumanWeapon";

/*
 * A struck subject's hits as a track of named instants, so an action is synced
 * to a hit as to any instant (`sync({ hit })`).
 *
 * The track of `on` is named `hit:<on>`, or `hit:<on>:<by>` for the hits by one
 * striking prop or anchored striker; each hit is an instant named `hit`, in
 * time order. The schedule asks for it when an action is placed
 * (`resolveSchedule.ILaws.instants`), so the strikers must be composed
 * before the struck performer, as a pursuit is. While the schedule is being
 * placed the melee stops are not resolved yet, so each placed weapon of another
 * person is swept against the struck person alone, as their placed poses show
 * them (`resolveContactEvents`); the flights and the blasts are the
 * hit record's own. Once everything is placed the record's resolved hits are
 * read instead.
 */
export namespace HumanHitTrack {
  /*
   * The instant name of every hit on a track.
   */
  export const EVENT: string = "hit";

  /*
   * The prefix of a hit track's name.
   */
  export const PREFIX: string = "hit:";

  /*
   * The name of a hit's track.
   * Parameter hit: The hit.
   * Returns: `hit:<on>` or `hit:<on>:<by>`.
   */
  export function name(hit: IAutoMovieMotionHumanHitTrack.IHit): string {
    return hit.by === undefined
      ? `${PREFIX}${hit.on}`
      : `${PREFIX}${hit.on}:${hit.by}`;
  }

  /*
   * A hit track's instants, or undefined for a name that is no hit track.
   * Parameter self: The performance being placed.
   * Parameter of: The track's name.
   * Returns: The instants.
   */
  export function instants(
    self: IAutoMovieMotionHumanPerformanceState,
    of: string,
  ): readonly IAutoMovieScheduleCue[] | undefined {
    if (!of.startsWith(PREFIX)) return undefined;
    const [on, by] = of.slice(PREFIX.length).split(":") as [
      string,
      string | undefined,
    ];
    const hits: readonly IAutoMovieInteractionEvent[] = self.resolving
      ? [...provisional(self, on), ...HumanPerformanceHits.hits(self, on)]
      : HumanPerformanceHits.hits(self, on);
    return hits
      .filter(
        (h: IAutoMovieInteractionEvent): boolean =>
          h.target === on &&
          (by === undefined || h.actor === by || h.object === by),
      )
      .map(
        (h: IAutoMovieInteractionEvent): IAutoMovieScheduleCue => ({
          name: EVENT,
          time: h.time,
        }),
      )
      .sort(
        (a: IAutoMovieScheduleCue, b: IAutoMovieScheduleCue) =>
          a.time - b.time,
      );
  }

  /*
   * The melee hits on a person while placing: each placed weapon of another
   * person swept against them alone.
   */
  function provisional(
    self: IAutoMovieMotionHumanPerformanceState,
    on: string,
  ): IAutoMovieInteractionEvent[] {
    const struck = findHumanPerson(self, on);
    if (struck === undefined) return [];
    let target: IProvisionalTarget | undefined;
    const out: IAutoMovieInteractionEvent[] = [];
    for (const person of self.people) {
      if (person === struck) continue;
      for (const segment of person.segments) {
        const swept: readonly IHumanSweptWeapon[] =
          segment.motion.weapons
            .map(
              (
                weapon: IAutoMovieMotionHumanPreparedWeapon,
              ): IHumanSweptWeapon =>
                prepareSweepHumanWeapon(self, person, segment, weapon),
            )
            .filter(
              (weapon: IHumanSweptWeapon): boolean =>
                weapon.end > weapon.start,
            );
        if (swept.length !== 0) {
          const { bones, distanceOf }: IProvisionalTarget = (target ??= {
            bones: prepareHumanPerformanceBones(
              self,
              on,
              struck.performer.body.colliders.bones,
            ),
            distanceOf: prepareHumanCollidersDistance(struck.performer.body),
          });
          const events: IAutoMovieResolveContactEvents.IEvent[] =
            AutoMovieEngineCompositionContact.prepareResolveEvents({
              weapons: [...swept],
              bodies: [
                {
                  id: on,
                  distance: (p: IAutoMovieVector3, t: number): number =>
                    distanceOf(bones(t))(p).distance,
                  axis: (
                    a: IAutoMovieVector3,
                    b: IAutoMovieVector3,
                    t: number,
                    _: IAutoMovieResolveContactEvents.IStops,
                    taper?: readonly [number, number],
                  ): number =>
                    prepareHumanCollidersDistanceToSegment(
                      struck.performer.body,
                      taper,
                    )(bones(t))(a, b).distance,
                },
              ],
              step: HumanSegmentClock.CONTACT,
            })(
              Math.min(
                ...swept.map(
                  (w: IHumanSweptWeapon): number => w.start,
                ),
              ),
              Math.max(
                ...swept.map(
                  (w: IHumanSweptWeapon): number => w.end,
                ),
              ),
            );
          for (const e of events) {
            const w: IHumanSweptWeapon = swept.find(
              (weapon: IHumanSweptWeapon): boolean =>
                weapon.id === e.weapon,
            )!;
            out.push({
              id: `hit:${person.performer.subject}:${w.id}:${on}:${e.time.toFixed(6)}`,
              kind: "hit",
              source: "collisionSolver",
              time: e.time,
              actor: person.performer.subject,
              target: on,
              object: null,
              point: w.position(e.time),
              actionIndex: segment.entry,
              reaction: null,
            });
          }
        }
      }
    }
    return out;
  }

  interface IProvisionalTarget {
    readonly bones: ReturnType<typeof prepareHumanPerformanceBones>;
    readonly distanceOf: ReturnType<typeof prepareHumanCollidersDistance>;
  }
}
