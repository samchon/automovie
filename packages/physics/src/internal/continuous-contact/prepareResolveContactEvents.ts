import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ContactImpactBodyBounds } from "./ContactImpactBodyBounds";
import type { ContactImpactBodyFrames } from "./ContactImpactBodyFrames";
import type { IContactFound } from "./IContactFound";
import type { IContactImpactScan } from "./IContactImpactScan";
import type { IContactImpactScanState } from "./IContactImpactScanState";
import type { IContactImpactScanStep } from "./IContactImpactScanStep";
import type { IContactStriking } from "./IContactStriking";
import { earlierContactFound } from "./earlierContactFound";
import { prepareContactImpactScan } from "./prepareContactImpactScan";
import { prepareSampleContactWeapon } from "./prepareSampleContactWeapon";
import { stopContactImpactBody } from "./stopContactImpactBody";
import { sweepContactBoundsPairs } from "./sweepContactBoundsPairs";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/**
 * Prepare the mutual stops of several moving weapons against several bodies.
 *
 * Admission checks each weapon once in input order, then places the weapons
 * in the order they become live, ties by code-unit id, and indexes them by
 * id. Each round scans every moving weapon a grid step at a time against the
 * bodies as the stops so far leave them, stops only the earliest impact
 * (Mirtich 1996, ch. 3), and stops at the same second the still-moving weapon
 * the met body names as `carried`, which must be one of that body's own.
 *
 * A body's change under the stops (`IBody.stopped`) is prepared before the
 * first search and again only after a stop of one of its own weapons, so an
 * event prepares again only the bodies whose weapons it stops, as Box2D wakes
 * and rebuilds only the solver sets a contact touches (`b2WakeSolverSet` and
 * `b2TrySleepIsland`, `src/solver_set.c:35,181`, box2d 4f5245d, MIT).
 *
 * When weapons and bodies supply conservative swept bounds (`IWeapon.bounds`,
 * `IBody.bounds`), the resolver runs a sort-and-sweep spatial broadphase
 * (`sweepContactBoundsPairs`, citing FCL `broadphase_SSaP-inl.h`) once per
 * trajectory change to prune disjoint weapon–body pairs, and performs temporal
 * swept-box culling per step so weapons whose swept boxes over `[from, second]`
 * miss all candidate bodies pay zero scan, distance, or `IBody.at` work while
 * preserving the exact global grid clock and bit-exact event order of the
 * unculled solver.
 *
 * @param input The weapons, the bodies and the grid's step.
 * @returns The reader of the span's start and end: the stops, in time order.
 */
export function prepareResolveContactEvents(
  input: Omit<IAutoMovieResolveContactEvents.IInput, "start" | "end">,
): (start: number, end: number) => IAutoMovieResolveContactEvents.IEvent[] {
  if (input.step <= 0) throw new Error("A contact scan step is positive");
  const ids: Set<string> = new Set();
  for (const w of input.weapons) {
    if (ids.has(w.id)) throw new Error(`Repeated contact weapon ${w.id}`);
    ids.add(w.id);
    if (w.start !== undefined && w.end !== undefined && w.end < w.start)
      throw new Error(
        `Contact weapon ${w.id} has a live span that ends before it begins`,
      );
    if (
      w.tailRadius !== undefined &&
      (w.tail === undefined || w.tailRadius < 0)
    )
      throw new Error(
        `Contact weapon ${w.id} has a tail radius without a tail, or a negative one`,
      );
  }
  // In the order the weapons become live, so the earliest impact is found
  // early and bounds the scans after it; ties in time go to the lesser id.
  // Each group's place, in the order its first weapon is placed. The weapons
  // by id let a met body name the weapon it carries in one lookup.
  const groups: Map<string, number> = new Map();
  const byId: Map<string, IContactStriking> = new Map();
  const bodyPlaces: Map<string, number> = new Map(
    input.bodies.map(
      (
        body: IAutoMovieResolveContactEvents.IBody,
        place: number,
      ): [string, number] => [
        body.id,
        place,
      ],
    ),
  );
  const weapons: readonly IContactStriking[] = [...input.weapons]
    .sort(
      (
        a: IAutoMovieResolveContactEvents.IWeapon,
        b: IAutoMovieResolveContactEvents.IWeapon,
      ): number =>
        (a.start ?? -Infinity) - (b.start ?? -Infinity) ||
        compareCodeUnits(a.id, b.id),
    )
    .map(
      (
        weapon: IAutoMovieResolveContactEvents.IWeapon,
        place: number,
      ): IContactStriking => {
        const name: string | undefined = weapon.group;
        let group: number = -1;
        if (name !== undefined) {
          group = groups.get(name) ?? groups.size;
          groups.set(name, group);
        }
        const striking: IContactStriking = {
          weapon,
          place,
          group,
          start: weapon.start ?? -Infinity,
          sample:
            weapon.sample === undefined
              ? undefined
              : prepareSampleContactWeapon(weapon),
          scan: prepareContactImpactScan(weapon, input),
        };
        byId.set(weapon.id, striking);
        return striking;
      },
    );

  return (
    start: number,
    end: number,
  ): IAutoMovieResolveContactEvents.IEvent[] => {
    if (end <= start) throw new Error("A contact span ends after it begins");
    if (weapons.length === 0 || input.bodies.length === 0) return [];

    const events: IAutoMovieResolveContactEvents.IEvent[] = [];
    const met: boolean[] = [];
    const halted: boolean[] = [];

    // The bodies as the stops so far leave them: each prepared before the
    // first search, then again only once a stop of its own weapon is added.
    const bodies: IAutoMovieResolveContactEvents.IBody[] = input.bodies.map(
      (
        body: IAutoMovieResolveContactEvents.IBody,
      ): IAutoMovieResolveContactEvents.IBody =>
        stopContactImpactBody(body, []),
    );
    const hasAnyWeaponBounds: boolean = weapons.some(
      (striking: IContactStriking): boolean =>
        striking.weapon.bounds !== undefined,
    );
    let hasAnyBodyBounds: boolean = bodies.some(
      (body: IAutoMovieResolveContactEvents.IBody): boolean =>
        body.bounds !== undefined,
    );
    let anyAtBounds: boolean = bodies.some(
      (body: IAutoMovieResolveContactEvents.IBody): boolean =>
        body.bounds !== undefined && body.at !== undefined,
    );
    let cachedCandidates: (readonly number[] | undefined)[] | undefined;
    let boundsDirty: boolean = hasAnyWeaponBounds && hasAnyBodyBounds;

    function resting({ place, group }: IContactStriking): boolean {
      return met[place] === true || halted[group] === true;
    }

    function stop(
      { weapon, place, group }: IContactStriking,
      against: string,
      time: number,
    ): void {
      events.push({ weapon: weapon.id, against, time });
      met[place] = true;
      if (group >= 0) halted[group] = true;
      const owner: number | undefined = bodyPlaces.get(weapon.owner);
      if (owner !== undefined) {
        const original: IAutoMovieResolveContactEvents.IBody =
          input.bodies[owner]!;
        bodies[owner] = stopContactImpactBody(original, events.slice());
        if (original.stopped !== undefined) {
          hasAnyBodyBounds = bodies.some(
            (body: IAutoMovieResolveContactEvents.IBody): boolean =>
              body.bounds !== undefined,
          );
          anyAtBounds = bodies.some(
            (body: IAutoMovieResolveContactEvents.IBody): boolean =>
              body.bounds !== undefined && body.at !== undefined,
          );
          boundsDirty = hasAnyWeaponBounds && hasAnyBodyBounds;
          if (!boundsDirty) cachedCandidates = undefined;
        }
      }
    }

    function stepBoundsReader(targetSecond: number): ContactImpactBodyBounds {
      const boxes: (IAutoMovieResolveContactEvents.IBounds | null | undefined)[] =
        [];
      return (
        place: number,
        t: number,
      ): IAutoMovieResolveContactEvents.IBounds | undefined => {
        if (t !== targetSecond) return undefined;
        let box: IAutoMovieResolveContactEvents.IBounds | null | undefined =
          boxes[place];
        if (box === undefined) {
          const body: IAutoMovieResolveContactEvents.IBody = bodies[place]!;
          box =
            body.at !== undefined ? (body.bounds?.(t, t, events) ?? null) : null;
          boxes[place] = box;
        }
        return box === null ? undefined : box;
      };
    }

    function mayOverlap(
      striking: IContactStriking,
      candidates: readonly number[],
      t0: number,
      t1: number,
      cacheT0: number,
      cacheT1: number,
      bodyBoxCache: (IAutoMovieResolveContactEvents.IBounds | null | undefined)[],
    ): boolean {
      const wBounds = striking.weapon.bounds;
      if (wBounds === undefined) return true;
      const w0: number = Math.max(t0, striking.start);
      const w1: number = Math.min(t1, striking.weapon.end ?? Infinity);
      if (w1 < w0) return false;
      const wBox: IAutoMovieResolveContactEvents.IBounds | undefined = wBounds(
        w0,
        w1,
        events,
      );
      if (wBox === undefined) return true;
      const useCache: boolean = w0 === cacheT0 && w1 === cacheT1;
      for (let i: number = 0; i < candidates.length; ++i) {
        const place: number = candidates[i]!;
        let bBox: IAutoMovieResolveContactEvents.IBounds | null | undefined;
        if (useCache) {
          bBox = bodyBoxCache[place];
          if (bBox === undefined) {
            bBox = bodies[place]!.bounds?.(cacheT0, cacheT1, events) ?? null;
            bodyBoxCache[place] = bBox;
          }
        } else {
          bBox = bodies[place]!.bounds?.(w0, w1, events) ?? null;
        }
        if (bBox === null) return true;
        if (boundsOverlap(wBox, bBox)) return true;
      }
      return false;
    }

    for (;;) {
      let best: IContactFound | undefined;
      const after: number = events.at(-1)?.time ?? start;
      const from: number = Math.max(start, after);

      if (boundsDirty) {
        boundsDirty = false;
        const activePlaces: number[] = [];
        const activeWeapons: IAutoMovieResolveContactEvents.IWeapon[] = [];
        const weaponBoxes: (IAutoMovieResolveContactEvents.IBounds | undefined)[] =
          [];
        for (let wi: number = 0; wi < weapons.length; ++wi) {
          const striking: IContactStriking = weapons[wi]!;
          if (resting(striking)) continue;
          if (striking.start > end) break;
          const weaponEnd: number = striking.weapon.end ?? Infinity;
          if (weaponEnd < from) continue;
          activePlaces.push(striking.place);
          activeWeapons.push(striking.weapon);
          weaponBoxes.push(
            striking.weapon.bounds?.(
              Math.max(from, striking.start),
              Math.min(end, weaponEnd),
              events,
            ),
          );
        }
        if (activePlaces.length === 0) return events;
        const bodyBoxes: readonly (IAutoMovieResolveContactEvents.IBounds | undefined)[] =
          bodies.map(
            (
              body: IAutoMovieResolveContactEvents.IBody,
            ): IAutoMovieResolveContactEvents.IBounds | undefined =>
              body.bounds?.(from, end, events),
          );
        const swept: number[][] | undefined = sweepContactBoundsPairs(
          activeWeapons,
          weaponBoxes,
          bodies,
          bodyBoxes,
        );
        if (swept !== undefined) {
          const mapped: (readonly number[] | undefined)[] = new Array<
            readonly number[] | undefined
          >(weapons.length);
          for (let i: number = 0; i < activePlaces.length; ++i)
            mapped[activePlaces[i]!] = swept[i]!;
          cachedCandidates = mapped;
        } else {
          cachedCandidates = undefined;
        }
      }

      const startBounds: ContactImpactBodyBounds | undefined = anyAtBounds
        ? stepBoundsReader(from)
        : undefined;
      const startBoxCache: (IAutoMovieResolveContactEvents.IBounds | null | undefined)[] =
        [];
      const entries: IActiveRoundEntry[] = [];

      for (let wi: number = 0; wi < weapons.length; ++wi) {
        const striking: IContactStriking = weapons[wi]!;
        if (resting(striking)) continue;
        if (striking.start > (best?.time ?? end)) break;
        const weaponEnd: number = striking.weapon.end ?? Infinity;
        if (weaponEnd < from) continue;
        const weaponCandidates: readonly number[] | undefined =
          cachedCandidates?.[striking.place];
        if (weaponCandidates !== undefined && weaponCandidates.length === 0)
          continue;
        if (
          best !== undefined &&
          best.time === from &&
          compareCodeUnits(striking.weapon.id, best.striking.weapon.id) >= 0
        )
          continue;

        const until: number = Math.min(end, weaponEnd);
        const firstStep: number =
          striking.start > from
            ? Math.max(1, Math.floor((striking.start - from) / input.step))
            : 1;
        if (
          striking.weapon.bounds !== undefined &&
          weaponCandidates !== undefined &&
          (striking.start > from ||
            !mayOverlap(
              striking,
              weaponCandidates,
              from,
              from,
              from,
              from,
              startBoxCache,
            ))
        ) {
          if (best === undefined && until >= from && striking.start <= until) {
            // Check grid step-count safety invariant identically to scan init.
            if (Math.ceil((end - from) / input.step) > Number.MAX_SAFE_INTEGER)
              throw new RangeError(
                `A contact scan needs a positive step with a safe-integer count, got ${from} to ${end} by ${input.step}`,
              );
            entries.push({
              striking,
              candidates: weaponCandidates,
              firstStep,
              until,
              scan: undefined,
              state: undefined,
              nextStep: from >= until ? Infinity : firstStep,
            });
          }
          continue;
        }

        const scan: IContactImpactScan = striking.scan(
          bodies,
          events,
          from,
          best?.time ?? end,
          weaponCandidates,
        );
        const opened: IContactImpactScanStep = scan.start(startBounds);
        best = earlierContactFound(best, striking, opened.hit);
        if (best === undefined && opened.state.next !== Infinity)
          entries.push({
            striking,
            candidates: weaponCandidates,
            firstStep,
            until,
            scan,
            state: opened.state,
            nextStep: opened.state.next,
          });
      }

      while (best === undefined) {
        let step: number = Infinity;
        for (let i: number = 0; i < entries.length; ++i) {
          const entry: IActiveRoundEntry = entries[i]!;
          const next: number =
            entry.state === undefined ? entry.nextStep : entry.state.next;
          if (next < step) step = next;
        }
        if (step === Infinity) break;

        // Each body is composed once at this grid second, by the first scan
        // that reads it there, and that frame serves every scan reading the
        // same second (#4774); the frames and bounds are dropped with the step.
        const rawSecond: number = from + step * input.step;
        const second: number = Math.min(end, rawSecond);
        const frames: (IAutoMovieResolveContactEvents.IBodyFrame | undefined)[] =
          [];
        const posed: ContactImpactBodyFrames = (
          place: number,
          t: number,
        ): IAutoMovieResolveContactEvents.IBodyFrame | undefined =>
          t === rawSecond
            ? (frames[place] ??= bodies[place]!.at?.(t, events))
            : undefined;
        const bodyBounds: ContactImpactBodyBounds | undefined = anyAtBounds
          ? stepBoundsReader(rawSecond)
          : undefined;
        const stepBoxCache: (IAutoMovieResolveContactEvents.IBounds | null | undefined)[] =
          [];

        for (let i: number = 0; i < entries.length; ++i) {
          const entry: IActiveRoundEntry = entries[i]!;
          const striking: IContactStriking = entry.striking;
          if (best !== undefined && striking.start > best.time) break;
          if (entry.scan === undefined) {
            if (entry.nextStep !== step) continue;
            const upper: number = Math.min(best?.time ?? second, entry.until);
            if (
              !mayOverlap(
                striking,
                entry.candidates!,
                from,
                upper,
                from,
                second,
                stepBoxCache,
              )
            ) {
              entry.nextStep = second >= entry.until ? Infinity : step + 1;
              continue;
            }
            const scan: IContactImpactScan = striking.scan(
              bodies,
              events,
              from,
              best?.time ?? end,
              entry.candidates,
            );
            entry.scan = scan;
            if (step === entry.firstStep) {
              const opened: IContactImpactScanStep = scan.start(undefined);
              best = earlierContactFound(best, striking, opened.hit);
              if (opened.state.next === step) {
                const read: IContactImpactScanStep = scan.advance(
                  opened.state,
                  best?.time,
                  posed,
                  bodyBounds,
                );
                entry.state = read.state;
                best = earlierContactFound(best, striking, read.hit);
              } else {
                entry.state = opened.state;
              }
            } else if (striking.weapon.speed === undefined) {
              const seeded: IContactImpactScanState = {
                next: step,
                previous: from + (step - 1) * input.step,
                cleared: undefined,
                continuing: 0,
                departures: [],
                ahead: [],
              };
              const read: IContactImpactScanStep = scan.advance(
                seeded,
                best?.time,
                posed,
                bodyBounds,
              );
              entry.state = read.state;
              best = earlierContactFound(best, striking, read.hit);
            } else {
              // Replay conservative-advancement jumps up to `step` with exact
              // unculled bounds (`undefined` limit before `step`) so every
              // `cleared` / `continuing` / bracket matches the unculled scan
              // bit-for-bit.
              const opened: IContactImpactScanStep = scan.start(undefined);
              let current: IContactImpactScanState = opened.state;
              best = earlierContactFound(best, striking, opened.hit);
              while (current.next < step) {
                const stepped: IContactImpactScanStep = scan.advance(
                  current,
                  undefined,
                );
                current = stepped.state;
                best = earlierContactFound(best, striking, stepped.hit);
              }
              if (current.next === step) {
                const read: IContactImpactScanStep = scan.advance(
                  current,
                  best?.time,
                  posed,
                  bodyBounds,
                );
                entry.state = read.state;
                best = earlierContactFound(best, striking, read.hit);
              } else {
                entry.state = current;
              }
            }
            continue;
          }
          if (entry.state!.next !== step) continue;
          const read: IContactImpactScanStep = entry.scan.advance(
            entry.state!,
            best?.time,
            posed,
            bodyBounds,
          );
          entry.state = read.state;
          best = earlierContactFound(best, striking, read.hit);
        }
      }

      if (best === undefined) return events;

      // The contact is mutual: when the part met carries a weapon of its own
      // that is still moving, that weapon has met the striker in the same
      // touch and stops at the same second.
      const { weapon: striker, sample }: IContactStriking = best.striking;
      const body: IAutoMovieResolveContactEvents.IBody = bodies[best.against]!;
      const frame: IAutoMovieResolveContactEvents.IWeaponFrame | undefined =
        sample?.(best.time, events);
      const p: IAutoMovieVector3 =
        frame === undefined
          ? striker.position(best.time, events)
          : frame.position;
      const own: string | undefined = body.carried?.(
        p,
        frame === undefined
          ? (striker.tail?.(best.time, events) ?? p)
          : (frame.tail ?? p),
        best.time,
        events,
        striker.owner,
      );
      stop(best.striking, body.id, best.time);
      if (own !== undefined) {
        const carried: IContactStriking | undefined = byId.get(own);
        if (carried === undefined || carried.weapon.owner !== body.id)
          throw new Error(`Body ${body.id} carries no contact weapon ${own}`);
        if (!resting(carried)) stop(carried, striker.owner, best.time);
      }
    }
  };
}

interface IActiveRoundEntry {
  readonly striking: IContactStriking;
  readonly candidates: readonly number[] | undefined;
  readonly firstStep: number;
  readonly until: number;
  scan: IContactImpactScan | undefined;
  state: IContactImpactScanState | undefined;
  nextStep: number;
}

/** True when two axis-aligned boxes overlap or touch on every axis. */
function boundsOverlap(
  a: IAutoMovieResolveContactEvents.IBounds,
  b: IAutoMovieResolveContactEvents.IBounds,
): boolean {
  return (
    a.min.x <= b.max.x &&
    b.min.x <= a.max.x &&
    a.min.y <= b.max.y &&
    b.min.y <= a.max.y &&
    a.min.z <= b.max.z &&
    b.min.z <= a.max.z
  );
}
