import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareGuideHumanSharedCarry } from "./guideHumanSharedCarry";
import { HumanPropFlightFrame } from "./HumanPropFlightFrame";
import { HumanPropHold } from "./HumanPropHold";
import type { IHumanCustody } from "./IHumanCustody";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import { prepareMoveHumanHold } from "./moveHumanHold";
import { prepareHumanCustody } from "./prepareHumanCustody";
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

  // What a custody hands a reader.
  function stage(has: IHumanCustody): IStage {
    const { active, steady, released, places }: IHumanCustody = has;
    if (active !== undefined) {
      const held: IHold = holds[places.active]!;
      // Taken in both of the performer's hands at once, it is one rigid thing
      // between the two fists; a hand closing on it later only steadies it.
      return {
        custody: has,
        first: held,
        second:
          steady !== undefined && Math.abs(steady.from - active.from) <= 1e-6
            ? holds[places.steady]!
            : undefined,
        carried: true,
        end: Infinity,
      };
    }
    if (released === undefined)
      return {
        custody: has,
        first: undefined,
        second: undefined,
        carried: false,
        end: Infinity,
      };

    // Freeze the same fitted pose when a simultaneous two-hand grip ends,
    // rather than changing to one hand's implied pose at the release.
    const end: number = released.to;
    const ending: IHumanCustody | undefined =
      released.bone === undefined && released.mount === undefined
        ? custody(end, false)
        : undefined;
    const both: boolean =
      ending?.active?.to === end &&
      ending.steady?.to === end &&
      Math.abs(ending.active.from - ending.steady.from) <= 1e-6;
    return {
      custody: has,
      first: holds[both ? ending!.places.active : places.released]!,
      second: both ? holds[ending!.places.steady]! : undefined,
      carried: false,
      end,
    };
  }

  // The prop on a custody's hands at a second.
  function place(
    { first, second, carried, end }: IStage,
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): IAutoMovieRigidTransform {
    if (first === undefined) return prop.frame;
    const time: number = Math.min(t, end);
    const visited: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] =
      [...path, { subject, seconds: t }];
    const a: HumanPropHold.IHand = first.hand(time, own, visited, carried);
    if (second !== undefined)
      return HumanPropHold.fit(a, second.hand(time, own, visited, carried));
    return {
      position: AutoMovieEngineVector3.add(
        a.hand.position,
        AutoMovieEngineQuaternion.rotateVector(
          a.hand.rotation,
          a.offset.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(a.hand.rotation, a.offset.rotation),
      ),
    };
  }

  // A grip closing exactly at the second takes the prop only for a supplied
  // pose used for aiming.
  const displayed: (t: number) => IStage = prepareHumanCustody(
    grips,
    false,
    stage,
  );
  const aimed: (t: number) => IStage = prepareHumanCustody(grips, true, stage);
  const refuse: ReturnType<typeof prepareRefuseHumanMountCycle> =
    prepareRefuseHumanMountCycle(subject);
  const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
    prepareGuideHumanSharedCarry(sharedCarry);
  const flying: ReturnType<typeof prepareSelectHumanFlight<IFlown>> =
    prepareSelectHumanFlight<IFlown>(
      flights.map(
        (flight: IAutoMovieMotionHumanPropFlight.IFlight): IFlown => ({
          launch: flight.launch,
          ...(flight.supersededAt === undefined
            ? {}
            : { supersededAt: flight.supersededAt }),
          frame: HumanPropFlightFrame.prepareSample(self, flight),
        }),
      ),
    );
  return (
    t: number,
    own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] = [],
  ): IAutoMovieRigidTransform => {
    refuse(t, path);
    const at: IStage = (own === undefined ? displayed : aimed)(t);

    // A launch after the latest grip's start sets the prop flying, and it
    // flies until a later grip takes it (a grip, then a worn bone,
    // then a flight or its rest).
    const flight: IFlown | undefined = flying(t, at.custody.since);
    if (flight !== undefined) return flight.frame(t);
    const episode:
      | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
      | undefined = guided(t, at.custody);
    if (episode !== undefined) return episode.frame(t);
    return place(at, t, own, path);
  };
}

/*
 * One grip's hand and offset at a second of its span.
 */
function prepareHold(
  self: IAutoMovieMotionHumanPerformanceState,
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
): IHold {
  const body: IAutoMovieMotionHumanBody | undefined = self.people.find(
    ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
      performer.subject === grip.subject,
  )?.performer.body;
  const bone: AutoMovieHumanoidBone | undefined =
    grip.bone ??
    body?.surfaces.sockets[grip.side === "left" ? "gripLeft" : "gripRight"]
      .bone;
  const carrier: IHumanHoldCarrier = prepareHumanHoldCarrier(self, grip);
  const offset: (t: number) => IAutoMovieRigidTransform = prepareMoveHumanHold(
    grip,
    grip.offset!,
    grip.arrives,
  );
  const requested: readonly AutoMovieHumanoidBone[] | undefined =
    grip.mount !== undefined || bone === undefined ? undefined : [bone];
  const read: ReturnType<typeof HumanPropHold.prepareFrame> | undefined =
    body === undefined || requested === undefined
      ? undefined
      : HumanPropHold.prepareFrame(body, grip);
  return {
    hand: (
      t: number,
      own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
      path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
      carried: boolean,
    ): HumanPropHold.IHand => ({
      offset: offset(t),
      // Carried by the performer reading it: their own body as the read gives
      // it.
      hand:
        carried &&
        own !== undefined &&
        read !== undefined &&
        grip.subject === own.subject
          ? read(own.bones(requested))
          : carrier(t, own, path),
    }),
  };
}

/*
 * One grip, read at a second of its span.
 */
interface IHold {
  /*
   * Its hand and offset, for the performer reading it, inside the socket
   * samples read so far, and whether it still holds the prop.
   */
  hand: (
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
    carried: boolean,
  ) => HumanPropHold.IHand;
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
 * What a custody hands a reader.
 */
interface IStage {
  /*
   * Who has the prop.
   */
  custody: IHumanCustody;

  /*
   * The grip that places it; none where it rests in its declared frame.
   */
  first: IHold | undefined;

  /*
   * The grip that places it with the first as one thing, if one does.
   */
  second: IHold | undefined;

  /*
   * Whether a grip still holds it.
   */
  carried: boolean;

  /*
   * The last second its grip places it at.
   */
  end: number;
}
