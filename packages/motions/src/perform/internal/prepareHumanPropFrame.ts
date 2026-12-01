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
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { guideHumanSharedCarry } from "./guideHumanSharedCarry";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPropFlightFrame } from "./HumanPropFlightFrame";
import { HumanPropHold } from "./HumanPropHold";
import type { IHumanCustody } from "./IHumanCustody";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import { moveHumanHold } from "./moveHumanHold";
import { prepareHumanCustody } from "./prepareHumanCustody";
import { prepareHumanHoldCarrier } from "./prepareHumanHoldCarrier";
import { refuseHumanMountCycle } from "./refuseHumanMountCycle";
import { selectHumanCustody } from "./selectHumanCustody";
import { selectHumanFlight } from "./selectHumanFlight";

/*
 * A prop's world frame in stages, once every action is placed.
 *
 * The film fixes its grips with the offset each keeps and arrives at, its
 * flights and its shared carries (`prepareHumanPerformance`). Each grip fixes
 * its carrier, once; each interval between the seconds its grips begin and end
 * fixes who holds it, whether two hands hold it as one, and, once it is let go,
 * where it was left, once. A film second finds its interval and places the prop
 * on its carrier, its flight or its shared path there.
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
    const motion: (seconds: number) => IAutoMovieRigidTransform = prop.motion;
    return (seconds: number): IAutoMovieRigidTransform => motion(seconds);
  }
  const holds: readonly IHold[] = grips.map(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): IHold => {
      const body: IAutoMovieMotionHumanBody | undefined = self.people.find(
        ({ performer }): boolean => performer.subject === grip.subject,
      )?.performer.body;
      const bone: AutoMovieHumanoidBone | undefined =
        grip.bone ??
        body?.surfaces.sockets[grip.side === "left" ? "gripLeft" : "gripRight"]
          .bone;
      return {
        grip,
        carrier: prepareHumanHoldCarrier(self, grip),
        own:
          grip.mount !== undefined || body === undefined || bone === undefined
            ? undefined
            : { body, bones: [bone] },
      };
    },
  );

  /*
   * One grip's hand and offset at a second of its span.
   */
  function hand(
    { grip, carrier, own: body }: IHold,
    at: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
    carried: boolean,
  ): HumanPropHold.IHand {
    return {
      offset: moveHumanHold(grip, grip.offset!, grip.arrives, at),
      // Carried by the performer reading it: their own body as the read gives
      // it.
      hand:
        carried &&
        own !== undefined &&
        body !== undefined &&
        grip.subject === own.subject
          ? HumanPropHold.frame(body.body, own.bones(body.bones), grip)
          : carrier(at, own, path),
    };
  }

  /*
   * What one interval's custody hands a reader.
   */
  function stage(custody: IHumanCustody): IStage {
    const { active, steady, released }: IHumanCustody = custody;
    if (active !== undefined) {
      const held: IHold = holds[grips.indexOf(active)]!;
      // Taken in both of the performer's hands at once, it is one rigid thing
      // between the two fists; a hand closing on it later only steadies it.
      return {
        custody,
        held:
          steady !== undefined && Math.abs(steady.from - active.from) <= 1e-6
            ? [held, holds[grips.indexOf(steady)]!]
            : [held],
        carried: true,
        until: Infinity,
      };
    }
    if (released === undefined)
      return { custody, held: [], carried: false, until: Infinity };

    // Freeze the same fitted pose when a simultaneous two-hand grip ends,
    // rather than changing to one hand's implied pose at the release.
    const until: number = released.to;
    const ending: IHumanCustody | undefined =
      released.bone === undefined && released.mount === undefined
        ? selectHumanCustody(grips, until, false)
        : undefined;
    return {
      custody,
      held:
        ending?.active?.to === until &&
        ending.steady?.to === until &&
        Math.abs(ending.active.from - ending.steady.from) <= 1e-6
          ? [
              holds[grips.indexOf(ending.active)]!,
              holds[grips.indexOf(ending.steady)]!,
            ]
          : [holds[grips.indexOf(released)]!],
      carried: false,
      until,
    };
  }

  /*
   * The prop on an interval's hands at a second.
   */
  function place(
    { held: [first, second], carried, until }: IStage,
    seconds: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): IAutoMovieRigidTransform {
    if (first === undefined) return prop.frame;
    const at: number = Math.min(seconds, until);
    const visited: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] =
      [...path, { subject, seconds }];
    const a: HumanPropHold.IHand = hand(first, at, own, visited, carried);
    if (second !== undefined)
      return HumanPropHold.fit(a, hand(second, at, own, visited, carried));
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
  // pose used for aiming, so each has its own intervals.
  const displayed: (seconds: number) => IStage = prepareHumanCustody(
    grips,
    false,
    stage,
  );
  const aimed: (seconds: number) => IStage = prepareHumanCustody(
    grips,
    true,
    stage,
  );
  return (
    seconds: number,
    own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] = [],
  ): IAutoMovieRigidTransform => {
    refuseHumanMountCycle(subject, seconds, path);
    const at: IStage = (own === undefined ? displayed : aimed)(seconds);

    // A launch after the latest grip's start sets the prop flying, and it
    // flies until a later grip takes it (a grip, then a worn bone,
    // then a flight or its rest).
    const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
      selectHumanFlight(flights, seconds, at.custody.since);
    if (flight !== undefined)
      return HumanPropFlightFrame.sample(self, flight, seconds);
    const episode:
      | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
      | undefined = guideHumanSharedCarry(sharedCarry, seconds, at.custody);
    if (episode !== undefined) return episode.frame(seconds);
    return place(at, seconds, own, path);
  };
}

/*
 * One grip with what it fixes.
 */
interface IHold {
  /*
   * The grip, its offsets solved.
   */
  grip: IAutoMovieMotionHumanPerformanceState.IGrip;

  /*
   * Its carrier.
   */
  carrier: IHumanHoldCarrier;

  /*
   * The holder's body and the bone their own reading supplies; none for a
   * mounted span.
   */
  own: IOwnHold | undefined;
}

/*
 * The holder's body and the bone that carries the prop on it.
 */
interface IOwnHold {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The bone, alone.
   */
  bones: readonly AutoMovieHumanoidBone[];
}

/*
 * What an interval between two changes of custody hands a reader.
 */
interface IStage {
  /*
   * Who has the prop.
   */
  custody: IHumanCustody;

  /*
   * The grip that places it, or the two that place it as one thing; none where
   * it rests in its declared frame.
   */
  held: readonly IHold[];

  /*
   * Whether a grip still holds it.
   */
  carried: boolean;

  /*
   * The last second its grip places it at.
   */
  until: number;
}
