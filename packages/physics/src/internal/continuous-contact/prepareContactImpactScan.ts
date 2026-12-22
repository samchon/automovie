import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerUndecided,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import { CONTACT_IMPACT_SCAN_CONTINUOUS } from "./CONTACT_IMPACT_SCAN_CONTINUOUS";
import { CONTACT_IMPACT_SCAN_RESOLUTION } from "./CONTACT_IMPACT_SCAN_RESOLUTION";
import type { ContactImpactBodyBounds } from "./ContactImpactBodyBounds";
import type { ContactImpactBodyFrames } from "./ContactImpactBodyFrames";
import type { ContactImpactScanReader } from "./ContactImpactScanReader";
import type { ContactWeaponReader } from "./ContactWeaponReader";
import type { IContactImpactScan } from "./IContactImpactScan";
import type { IContactImpactScanEligible } from "./IContactImpactScanEligible";
import type { IContactImpactScanGapResult } from "./IContactImpactScanGapResult";
import type { IContactImpactScanOther } from "./IContactImpactScanOther";
import type { IContactImpactScanState } from "./IContactImpactScanState";
import type { IContactImpactScanStep } from "./IContactImpactScanStep";
import { certifiedContactImpactScan } from "./certifiedContactImpactScan";
import { contactBoundsDistance } from "./contactBoundsDistance";
import { contactWeaponFrameBounds } from "./contactWeaponFrameBounds";
import { prepareContactImpactScanDistance } from "./prepareContactImpactScanDistance";
import { prepareSampleContactWeapon } from "./prepareSampleContactWeapon";

const bracketedRoot = AutoMovieGeometryMath.bracketedRoot;

/**
 * Prepare one weapon's scans on the resolver's grid.
 *
 * The first grid step whose signed gap is not positive brackets the crossing
 * with the clear sample before it, and the crossing is found in that bracket by
 * `bracketedRoot` to `RESOLUTION` seconds. The reported time is the bracket's
 * touching end, never a clear one. While the clear end measures no gap (a
 * weapon not yet live there) the bracket is halved instead, down to the
 * resolution or two adjacent doubles, whichever is wider.
 *
 * An initial contact is reported unless its body supplies a departure
 * certificate, which either rules out another entry in this search or supplies
 * an actually clear instant with no new entry before it; only that initial
 * pair is inactive before that witness.
 *
 * Where the weapon and a body both state a speed bound, a gap read clears that
 * body for the seconds within the gap over the two bounds together
 * (conservative advancement, Mirtich 1996): the scan reads it again only as
 * the gap could close, skips grid seconds where every body is cleared, and
 * reads between grid seconds where the gap could close within a step. A body
 * without a bound is read at every grid step, with the blind spot of a contact
 * shorter than one.
 *
 * @throws {RangeError} When the step is not positive or the grid's step count
 *   exceeds the safe-integer range.
 */
export function prepareContactImpactScan(
  weapon: IAutoMovieResolveContactEvents.IWeapon,
  input: Pick<IAutoMovieResolveContactEvents.IInput, "step">,
): ContactImpactScanReader {
  const live: number = weapon.start ?? -Infinity;
  const gone: number = weapon.end ?? Infinity;
  const sample: ContactWeaponReader = prepareSampleContactWeapon(weapon);
  return (
    bodies: readonly IAutoMovieResolveContactEvents.IBody[],
    stops: IAutoMovieResolveContactEvents.IStops,
    start: number,
    end: number,
    candidates?: readonly number[],
  ): IContactImpactScan => {
    // The grid's steps are counted by a whole-number index `next`: a count past
    // 2^53, where `next + 1` stops moving, gives a scan that never reaches the
    // span's end.
    if (
      input.step <= 0 ||
      Math.ceil((end - start) / input.step) > Number.MAX_SAFE_INTEGER
    )
      throw new RangeError(
        `A contact scan needs a positive step with a safe-integer count, got ${start} to ${end} by ${input.step}`,
      );
    const until: number = Math.min(end, gone);
    const first: number = live > start
      ? Math.max(1, Math.floor((live - start) / input.step))
      : 1;
    const opening: IContactImpactScanState = {
      next: until < start || live > until ? Infinity : first,
      previous: first === 1 ? start : start + (first - 1) * input.step,
      cleared: undefined,
      continuing: 0,
      departures: [],
      ahead: [],
    };
    if (opening.next === Infinity)
      return {
        start: () => ({ state: opening, hit: undefined }),
        advance: (state) => ({ state, hit: undefined }),
      };
    const others: readonly IContactImpactScanOther[] =
      candidates === undefined
        ? bodies.flatMap((body, place): IContactImpactScanOther[] =>
            body.id === weapon.owner
              ? []
              : [
                  {
                    body,
                    place,
                    distance: prepareContactImpactScanDistance(weapon, body),
                  },
                ],
          )
        : candidates.flatMap((place: number): IContactImpactScanOther[] => {
            const body: IAutoMovieResolveContactEvents.IBody = bodies[place]!;
            return body.id === weapon.owner
              ? []
              : [
                  {
                    body,
                    place,
                    distance: prepareContactImpactScanDistance(weapon, body),
                  },
                ];
          });
    if (others.length === 0)
      return {
        start: () => ({ state: { ...opening, next: Infinity }, hit: undefined }),
        advance: (state) => ({
          state: { ...state, next: Infinity },
          hit: undefined,
        }),
      };

    // The bounds each side closes at on this search's grid: every body's that
    // states one, then the weapon's, where both sides of a pair do.
    const grid: IAutoMovieResolveContactEvents.IGrid = {
      start: start,
      end: until,
      step: input.step,
    };
    const bounds: readonly (
      | IAutoMovieResolveContactEvents.Speed
      | undefined
    )[] = others.map(
      (
        { body }: IContactImpactScanOther,
      ): IAutoMovieResolveContactEvents.Speed | undefined =>
        until <= start || weapon.speed === undefined
          ? undefined
          : body.speed?.(grid, stops),
    );
    const moving: IAutoMovieResolveContactEvents.Speed | undefined =
      bounds.some(
        (bound: IAutoMovieResolveContactEvents.Speed | undefined): boolean =>
          bound !== undefined,
      )
        ? weapon.speed!(grid, stops)
        : undefined;

    /**
     * How long after a clear gap read at grid step `k` no contact can be met
     * at a grid time: the gap over the rate it can close at (the weapon's and
     * the body's bounds together), 0 where a bound is not stated or the weapon
     * is not live.
     */
    function clear(
      at: number,
      t: number,
      d: number,
      k: number,
      limit: number,
    ): number {
      const reader: IAutoMovieResolveContactEvents.Speed | undefined =
        bounds[at];
      if (reader === undefined || moving === undefined || d <= 0) return 0;

      // Both bounds are asked over a window from this grid time `k` to a
      // later grid time, a number of steps that doubles from one: a bound
      // over the window certifies the grid times within the gap over the two
      // bounds together where that time lies inside the window, and every
      // time to the live end where the window reaches it. So neither side is
      // read farther than twice the stretch certified, nor past the end. A
      // window either side cannot bound keeps what the window before it
      // certified: the whole of it, since the time that window gave was no
      // shorter. The body is asked first: a body that cannot be bound costs
      // the weapon no read. The window ends on the grid's own time (the
      // scan's own expression of it), so a side bounding the grid times it
      // holds reads exactly those.
      let kept: number = 0;
      for (let m: number = 1;; m *= 2) {
        const to: number = Math.min(limit, start + (k + m) * input.step);
        const h: number = to - t;
        const other: number | undefined = certifiedContactImpactScan(
          reader(t, to),
          `body ${others[at]!.body.id}`,
        );
        if (other === undefined) return kept;
        const own: number | undefined = certifiedContactImpactScan(
          moving(t, to),
          `weapon ${weapon.id}`,
        );
        if (own === undefined) return kept;
        const spare: number = own + other > 0 ? d / (own + other) : Infinity;
        if (spare < h || to >= limit) return spare;
        kept = h;
      }
    }

    /**
     * The least gap at a time and the bodies' eligibility after it. `initial`
     * asks the departures, and `certify` is the grid step the bounds are asked
     * from.
     */
    function gap(
      state: IContactImpactScanEligible,
      t: number,
      initial: boolean = false,
      certify?: number,
      limit: number = until,
      posed?: ContactImpactBodyFrames,
      bodyBounds?: ContactImpactBodyBounds,
    ): IContactImpactScanGapResult {
      if (t < live || t > gone)
        return {
          ...state,
          distance: Infinity,
          against: -1,
          safe: 0,
          exact: true,
        };
      let free: number = Infinity;
      let exact: boolean = true;
      let departures: (number | null | undefined)[] = state.departures as (number | null | undefined)[];
      let departuresCopied: boolean = false;
      let ahead: (number | undefined)[] = state.ahead as (number | undefined)[];
      let aheadCopied: boolean = false;
      function setDeparture(at: number, value: number | null): void {
        if (!departuresCopied) {
          departures = departures.slice();
          departuresCopied = true;
        }
        departures[at] = value;
      }
      function setAhead(at: number, value: number): void {
        if (!aheadCopied) {
          ahead = ahead.slice();
          aheadCopied = true;
        }
        ahead[at] = value;
      }
      const frame: IAutoMovieResolveContactEvents.IWeaponFrame = sample(
        t,
        stops,
      );
      let weaponBox: IAutoMovieResolveContactEvents.IBounds | undefined;
      let least: number = Infinity;
      let against: number = -1;
      for (let at: number = 0; at < others.length; ++at) {
        const { body, place, distance }: IContactImpactScanOther = others[at]!;
        const release: number | null | undefined = departures[at];
        if (release === null) continue;
        if (release !== undefined && t < release) {
          free = Math.min(free, release - t);
          continue;
        }
        const advanced: number | undefined =
          certify === undefined ? undefined : ahead[at];
        if (advanced !== undefined && t < advanced) {
          free = Math.min(free, advanced - t);
          continue;
        }
        if (bodyBounds !== undefined) {
          const bodyBox: IAutoMovieResolveContactEvents.IBounds | undefined =
            bodyBounds(place, t);
          if (bodyBox !== undefined) {
            weaponBox ??= contactWeaponFrameBounds(weapon, frame);
            const boxGap: number = contactBoundsDistance(weaponBox, bodyBox);
            if (boxGap > 0) {
              if (
                certify === undefined ||
                t >= limit ||
                bounds[at] === undefined ||
                moving === undefined
              ) {
                free = 0;
                exact = false;
                continue;
              }
              const lower: number = boxGap * (1 - 4 * Number.EPSILON);
              const spared: number = clear(at, t, lower, certify, limit);
              const nextGrid: number = Math.min(
                limit,
                start + (certify + 1) * input.step,
              );
              if (t + spared >= nextGrid) {
                free = Math.min(free, spared);
                if (spared > 0) setAhead(at, t + spared);
                exact = false;
                continue;
              }
            }
          }
        }
        const d: number = distance(t, frame, stops, posed?.(place, t));

        // On the grid the gap closes no faster than the two bounds together.
        const spared: number =
          certify !== undefined && t < limit
            ? clear(at, t, d, certify, limit)
            : 0;
        free = Math.min(free, spared);
        if (spared > 0) setAhead(at, t + spared);
        if (initial && d <= 0 && body.departure !== undefined) {
          const proof: IAutoMovieResolveContactEvents.IDeparture | undefined =
            body.departure({
              weapon,
              start: start,
              end: until,
              stops,
              gap: d,
              at: (time: number): number =>
                distance(time, sample(time, stops), stops),
            });
          if (proof !== undefined) {
            if (proof.kind === "no-entry") {
              setDeparture(at, null);
              continue;
            }
            if (proof.time <= start || proof.time > until)
              throw new RangeError(
                "Contact departure clearance is outside its search",
              );
            const clearance: number = distance(
              proof.time,
              sample(proof.time, stops),
              stops,
            );
            if (clearance <= 0)
              throw new RangeError(
                "Contact departure has no positive clearance",
              );
            setDeparture(at, proof.time);
            continue;
          }
        }
        if (d < least) {
          least = d;
          against = place;
        }
      }
      return { distance: least, against, safe: free, exact, departures, ahead };
    }

    /**
     * The contact a read found at or inside the surface, bracketed with the
     * last clear time before it.
     */
    function hitAt(
      state: IContactImpactScanState,
      t: number,
      reached: IContactImpactScanGapResult,
    ): IContactImpactScanStep {
      // The crossing lies between the last clear sample and this one. The
      // contact is reported on the touching side: the latest time measured
      // at or inside the surface, which is the bracket's touching end.
      let inside: number = t;
      let within: number = reached.distance;
      let against: number = reached.against;
      function measure(time: number): number {
        const read: IContactImpactScanGapResult = gap(reached, time);
        if (read.distance <= 0) {
          inside = time;
          within = read.distance;
          against = read.against;
        }
        return read.distance;
      }

      // A weapon not yet live measures no gap. Halve toward the contact
      // until the clear end has one, as a bisection reads it: clear. The
      // clear end is the step before, whose gap the scan has read when
      // it read that step.
      let lo: number = state.previous;
      let clear: number = state.cleared ?? measure(lo);
      while (clear === Infinity && inside - lo > CONTACT_IMPACT_SCAN_RESOLUTION) {
        const mid: number = (lo + inside) / 2;

        // Past 2^23 s adjacent doubles lie farther apart than the
        // resolution; a midpoint rounding onto an end would repeat the
        // same bracket forever, so the bracket ends there unmeasured.
        if (mid <= lo || mid >= inside) break;
        const d: number = measure(mid);
        if (d > 0) {
          lo = mid;
          clear = d;
        }
      }
      if (clear !== Infinity && inside - lo > CONTACT_IMPACT_SCAN_RESOLUTION) {
        const ends: readonly [number, number, number, number] = [
          lo,
          clear,
          inside,
          within,
        ];
        bracketedRoot(
          (time: number): number =>
            time === ends[0]
              ? ends[1]
              : time === ends[2]
                ? ends[3]
                : measure(time),
          ends[0],
          ends[2],
          CONTACT_IMPACT_SCAN_RESOLUTION,
        );
      }
      return {
        state: { ...state, next: Infinity },
        hit: { against, time: inside },
      };
    }
    return {
      start: (bodyBounds?: ContactImpactBodyBounds): IContactImpactScanStep => {
        if (first !== 1) return { state: opening, hit: undefined };
        const read: IContactImpactScanGapResult = gap(
          opening,
          start,
          true,
          0,
          until,
          undefined,
          bodyBounds,
        );
        const state: IContactImpactScanState = {
          ...opening,
          next: start >= until ? Infinity : opening.next,
          departures: read.departures,
          ahead: read.ahead,
          continuing: read.safe,
        };
        return read.distance <= 0
          ? {
              state: { ...state, next: Infinity },
              hit: { against: read.against, time: start },
            }
          : {
              state: { ...state, cleared: read.exact ? read.distance : undefined },
              hit: undefined,
            };
      },
      advance: (
        given: IContactImpactScanState,
        limit: number = until,
        posed?: ContactImpactBodyFrames,
        bodyBounds?: ContactImpactBodyBounds,
      ): IContactImpactScanStep => {
        if (given.next === Infinity) return { state: given, hit: undefined };
        const stop: number = Math.min(until, limit);
        if (stop <= given.previous)
          return { state: { ...given, next: Infinity }, hit: undefined };
        let state: IContactImpactScanState = given;
        const next: number = given.next;
        const t: number = Math.min(stop, start + next * input.step);
        let undecided: IAutoMovieCompilerUndecided | undefined;

        // Conservative advancement between grid times (Mirtich 1996; FCL
        // ae86ecd `conservative_advancement_func_matrix-inl.h`): where every
        // body the last clear read measured was bounded, nothing is met
        // before that read plus `continuing`, so the scan reads there next,
        // and again, until the gap closes or the grid time is reached. When
        // the read cap exhausts before reaching `t`, or a party lacks a speed
        // bound over the active step, record an explicit `undecided` verdict
        // with its measured witness instead of accepting grid samples as proof.
        let continuousReads: number = 0;
        for (
          ;
          state.continuing > 0 &&
          continuousReads < CONTACT_IMPACT_SCAN_CONTINUOUS;
          ++continuousReads
        ) {
          const tt: number = state.previous + state.continuing;
          if (tt >= t) break;
          const between: IContactImpactScanGapResult = gap(state, tt, false, next - 1, stop);
          const eligible: IContactImpactScanState = {
            ...state,
            departures: between.departures,
            ahead: between.ahead,
          };
          if (between.distance <= 0) return hitAt(eligible, tt, between);
          state = {
            ...eligible,
            previous: tt,
            cleared: between.distance,
            continuing: between.safe,
          };
        }
        const activeStart: number = Math.max(state.previous, live);
        if (state.continuing > 0 && state.previous + state.continuing < t) {
          undecided = {
            type: "undecided",
            representation: "proxy",
            reason: `Conservative advancement exhausted ${CONTACT_IMPACT_SCAN_CONTINUOUS} reads before ${t} s.`,
            termination: "exhausted",
            witness: {
              filmSecond: state.previous,
              task: "contactImpactScan",
              measured: state.cleared,
              bound: t - state.previous,
              unit: "s",
              iterations: CONTACT_IMPACT_SCAN_CONTINUOUS,
            },
          };
        } else if (state.continuing <= 0 && activeStart < t) {
          undecided = {
            type: "undecided",
            representation: "proxy",
            reason: `Contact scan lacks a certifying speed bound over [${activeStart}, ${t}] s.`,
            termination: "missingEvidence",
            witness: {
              filmSecond: activeStart,
              task: "contactImpactScan",
              measured: t - activeStart,
              bound: 0,
              unit: "s",
            },
          };
        }
        const reached: IContactImpactScanGapResult = gap(
          state,
          t,
          false,
          next,
          stop,
          posed,
          bodyBounds,
        );
        const eligible: IContactImpactScanState = {
          ...state,
          continuing: 0,
          departures: reached.departures,
          ahead: reached.ahead,
        };
        if (reached.distance <= 0) {
          const found: IContactImpactScanStep = hitAt(eligible, t, reached);
          return undecided === undefined ? found : { ...found, undecided };
        }
        const safe: number = reached.safe;
        const read: IContactImpactScanState = {
          ...eligible,
          next: t >= stop ? Infinity : next + 1,
          previous: t,
          cleared: reached.exact ? reached.distance : undefined,
          continuing: safe,
        };

        // Conservative advancement (Mirtich 1996): nothing is met before
        // `t + safe`, so the grid steps short of it are clear unread. The
        // scan resumes at the first step not certified, retaining the remaining
        // certified span past `previous` so bounded leaps stay continuous.
        if (read.next === Infinity || safe <= 0)
          return undecided === undefined
            ? { state: read, hit: undefined }
            : { state: read, hit: undefined, undecided };
        if (t + safe > stop)
          return undecided === undefined
            ? { state: { ...read, next: Infinity }, hit: undefined }
            : { state: { ...read, next: Infinity }, hit: undefined, undecided };
        let clear: number = Math.floor((t + safe - start) / input.step);
        while (clear >= read.next && start + clear * input.step >= t + safe)
          --clear;
        const nextPrevious: number = start + clear * input.step;
        const nextState: IContactImpactScanState =
          clear >= read.next
            ? {
                ...read,
                previous: nextPrevious,
                cleared: undefined,
                continuing: Math.max(0, t + safe - nextPrevious),
                next: clear + 1,
              }
            : read;
        return undecided === undefined
          ? { state: nextState, hit: undefined }
          : { state: nextState, hit: undefined, undecided };
      },
    };
  };
}
