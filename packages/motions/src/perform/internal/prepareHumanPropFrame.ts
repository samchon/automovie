import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareGuideHumanSharedCarry } from "./guideHumanSharedCarry";
import { HumanPropHold } from "./HumanPropHold";
import type { IHumanCustody } from "./IHumanCustody";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import { findHumanPerson } from "./findHumanPerson";
import { prepareMoveHumanHold } from "./moveHumanHold";
import { prepareHumanHoldCarrier } from "./prepareHumanHoldCarrier";
import { prepareRefuseHumanMountCycle } from "./refuseHumanMountCycle";
import { prepareSelectHumanCustody } from "./selectHumanCustody";
import { prepareSelectHumanFlight } from "./selectHumanFlight";

/*
 * A prop's world frame in stages, once every action is placed.
 *
 * The film fixes its grips with the offset each keeps and arrives at, its
 * flights and its shared carries (`prepareHumanPerformance`). Each grip fixes
 * its carrier and its offset, and each flight its reader. A film second selects
 * who has the prop and places it on its carrier, its flight or its shared path
 * there.
 * Parameter self: The performance, every action placed.
 * Parameter state: The prop, its grips solved.
 * Parameter grips: Its grips in film order.
 * Parameter flights: Its flights in film order.
 * Returns: The reader.
 */
export function prepareHumanPropFrame(
  self: IAutoMovieMotionHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
): IAutoMovieMotionHumanPerformanceState.IPropFrame {
  const { prop, sharedCarry } = state;
  const subject: string = prop.subject;
  if (prop.motion !== undefined) {
    const motion: (t: number) => IAutoMovieRigidTransform = prop.motion;
    return (t: number): IAutoMovieRigidTransform => motion(t);
  }
  const holds: readonly IHold[] = grips.map(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): IHold =>
      prepareHold(self, grip),
  );
  const custody: ReturnType<typeof prepareSelectHumanCustody> =
    prepareSelectHumanCustody(grips);
  const paired: readonly (readonly (Place | undefined)[])[] = grips.map(
    (first, i): readonly (Place | undefined)[] => {
      const candidates: (Place | undefined)[] = [];
      if (first.bone !== undefined || first.mount !== undefined)
        return candidates;
      for (let j: number = i + 1; j < grips.length; ++j) {
        const next: IAutoMovieMotionHumanPerformanceState.IGrip = grips[j]!;
        if (!(next.start - first.start <= 1e-6) || next.start > first.end)
          break;
        candidates.push(
          next.bone === undefined &&
            next.mount === undefined &&
            next.subject === first.subject &&
            next.side !== first.side
            ? preparePair(holds[i]!, holds[j]!)
            : undefined,
        );
      }
      return candidates;
    },
  );
  function pair({ places }: IHumanCustody): Place | undefined {
    return paired[places.active]?.[places.steady - places.active - 1];
  }

  // Where each grip leaves the prop once it releases it. The same fitted pose
  // is frozen when a simultaneous two-hand grip ends, rather than changing to
  // one hand's implied pose at the release.
  const releases: readonly IStage[] = grips.map(
    (
      released: IAutoMovieMotionHumanPerformanceState.IGrip,
      i: number,
    ): IStage => {
      const end: number = released.end;
      const ending: IHumanCustody | undefined =
        released.bone === undefined && released.mount === undefined
          ? custody(end, false)
          : undefined;
      const two: Place | undefined =
        ending?.active?.end === end && ending.steady?.end === end
          ? pair(ending)
          : undefined;
      return {
        place: two ?? holds[i]!.place,
        carried: false,
        end,
      };
    },
  );

  // The hands a custody places the prop on; none where it rests in its
  // declared frame. Taken in both of the performer's hands at once, it is one
  // rigid thing between the two fists; a hand closing on it later only
  // steadies it.
  function placed(has: IHumanCustody): IStage | undefined {
    const { active, places } = has;
    return active === undefined
      ? releases[places.released]
      : {
          place: pair(has) ?? holds[places.active]!.place,
          carried: true,
          end: Infinity,
        };
  }

  const refuse: ReturnType<typeof prepareRefuseHumanMountCycle> =
    prepareRefuseHumanMountCycle(subject);
  const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
    prepareGuideHumanSharedCarry(sharedCarry);
  // The seconds a flight ends at.
  const ends: readonly number[] = flights
    .flatMap(
      ({ supersededAt }: IAutoMovieMotionHumanPropFlight.IFlight): number[] =>
        supersededAt === undefined ? [] : [supersededAt],
    )
    .sort((a: number, b: number): number => a - b);
  const ending: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      ends.length,
      (i: number): number => ends[i]!,
    );
  const flying: ReturnType<typeof prepareSelectHumanFlight<IFlown>> =
    state.activeFlight ?? prepareSelectHumanFlight<IFlown>(flights);
  return (
    t: number,
    own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] = [],
  ): IAutoMovieRigidTransform => {
    refuse(t, path);
    // A socket closing exactly at the second takes the prop only for a supplied
    // pose used for aiming, a hand only from the flight it ends there.
    const has: IHumanCustody = custody(t, own !== undefined, ends[ending(t)] === t);

    // A launch after the latest grip's start sets the prop flying, and it
    // flies until a later grip takes it (a grip, then a worn bone,
    // then a flight or its rest).
    const flight: IFlown | undefined = flying(t, has.since);
    if (flight !== undefined) return flight.frame(t);
    const episode:
      | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
      | undefined = guided(t, has);
    if (episode !== undefined) return episode.frame(t);
    const at: IStage | undefined = placed(has);
    return at === undefined
      ? prop.frame
      : at.place(
          Math.min(t, at.end),
          own,
          [...path, { subject, time: t }],
          at.carried,
        );
  };
}

/*
 * One grip's hand and offset at a second of its span.
 */
function prepareHold(
  self: IAutoMovieMotionHumanPerformanceState,
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
): IHold {
  const carrier: IHumanHoldCarrier = prepareHumanHoldCarrier(self, grip);
  const subject: string = grip.subject;
  const body: IAutoMovieMotionHumanBody | undefined =
    grip.mount === undefined && grip.bone === undefined
      ? findHumanPerson(self, subject)?.performer.body
      : undefined;
  const read: ReturnType<typeof HumanPropHold.bindFrame> | undefined =
    grip.mount !== undefined
      ? undefined
      : grip.bone !== undefined
        ? HumanPropHold.bindWorn(grip.bone)
        : body === undefined
          ? undefined
          : HumanPropHold.bindFrame(body, grip);
  const kept: IAutoMovieRigidTransform = grip.offset!;
  const fixed: boolean = grip.inHand === undefined && grip.arrives === undefined;
  const moved: ReturnType<typeof prepareMoveHumanHold> = prepareMoveHumanHold(
    grip,
    kept,
    grip.arrives,
  );
  const hand: Place = (t, own, path, carried): IAutoMovieRigidTransform =>
    carried && read !== undefined && subject === own?.subject
      ? read.frame(own.bones(read.index))
      : carrier(t, own, path);
  return {
    hand,
    contact: HumanPropHold.prepareOffset<[t: number]>(
      fixed ? kept : (shown, t): IAutoMovieRigidTransform => moved(t, shown),
    ),
    place: (t, own, path, carried): IAutoMovieRigidTransform => {
      const shown: IAutoMovieRigidTransform = hand(t, own, path, carried);
      return HumanPropHold.place(shown, moved(t, shown));
    },
  };
}

/** Fit simultaneous grips using the offsets bound to their occurrences. */
function preparePair(a: IHold, b: IHold): Place {
  const fit: ReturnType<typeof HumanPropHold.prepareFit<[t: number]>> =
    HumanPropHold.prepareFit(a.contact, b.contact);
  return (t, own, path, carried): IAutoMovieRigidTransform =>
    fit(a.hand(t, own, path, carried), b.hand(t, own, path, carried), t);
}

type Place = (
  t: number,
  own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
  path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  carried: boolean,
) => IAutoMovieRigidTransform;

/** One prepared grip occurrence. */
interface IHold {
  hand: Place;
  contact: ReturnType<typeof HumanPropHold.prepareOffset<[t: number]>>;
  place: Place;
}

/*
 * One flight, read at a film second.
 */
interface IFlown extends Pick<
  IAutoMovieMotionHumanPropFlight.IFlight,
  "launch" | "supersededAt"
> {
  /*
   * The prop's frame.
   */
  frame: (t: number) => IAutoMovieRigidTransform;
}

/*
 * The hands a custody places the prop on.
 */
interface IStage {
  place: Place;

  /*
   * Whether a grip still holds it.
   */
  carried: boolean;

  /*
   * The last second its grip places it at.
   */
  end: number;
}
