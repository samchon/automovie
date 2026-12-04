import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareMixHumanPosture } from "../../../posture/internal/prepareMixHumanPosture";
import { prepareHumanMountRiderHold } from "../mount-transfers/HumanMountRider";
import {
  prepareHumanMountedAidsRein,
  type IHumanMountedAidsGiven,
  humanMountedAidsGiven,
  prepareHumanMountedAidsBody,
} from "./HumanMountedAids";
import { prepareHumanMountedBankRespond, prepareHumanMountedBankReins } from "./HumanMountedBank";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  humanMountedFrameHeld,
  prepareHumanMountedFrameSurge,
} from "./HumanMountedFrame";
import { HumanMountedHandoffs } from "./HumanMountedHandoffs";
import { HumanMountedKeys, type IHumanMountedKeysKeys } from "./HumanMountedKeys";
import {
  HumanMountedMembers,
  HUMAN_MOUNTED_MEMBERS_PARTS,
  type IHumanMountedMembersMembers,
} from "./HumanMountedMembers";
import {
  humanMountedPathsUnarmed,
  humanMountedPathsSlack,
  prepareHumanMountedPathsHips,
  prepareHumanMountedPathsHeels,
  prepareHumanMountedPathsGrips,
} from "./HumanMountedPaths";
import { humanMountedSeatsSits } from "./HumanMountedSeats";
import {
  prepareHumanMountedStirrupsBlend,
  type IHumanMountedStirrupsProfile,
} from "./HumanMountedStirrups";
import {
  prepareHumanMountedStrideLevel,
  prepareHumanMountedStridePush,
  HUMAN_MOUNTED_STRIDE_PUSH,
  humanMountedStrideAlong,
} from "./HumanMountedStride";
import { type HumanMountedTimeline } from "./HumanMountedTimeline";
import {
  type IHumanMountedWhipStroke,
  humanMountedWhipStrokes,
  humanMountedWhipSplit,
  prepareHumanMountedWhipStrike,
} from "./HumanMountedWhip";
import { HumanRideHands, type IHumanRideHandsMaterialGrip } from "../riding/HumanRideHands";
import type { IHumanRideHandsHands } from "../riding/IHumanRideHandsHands";
import { admitHumanMountedFigure } from "./admitHumanMountedFigure";
import { prepareHumanMountedTimeline } from "./prepareHumanMountedTimeline";
import { prepareHumanMountedTransfer } from "./prepareHumanMountedTransfer";

/*
 * Plan a mounted performance on a moving carrier
 * (`IAutoMovieMotionHumanMounted`): seat figures in a carrier contact's frame,
 * joined by transfers that keep a support held through them, with each named
 * support acquired, held and released on the figures' clock and the whole
 * carried by the carrier's moving contact. Register `HumanMounted` to use it.
 */
export const HumanMounted: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanMounted> =
  {
    name: "mounted",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    plan: planHumanMounted,
  };

/*
 * The mounted law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMounted>;

/*
 * A limb's joints by bone, clinical degrees `[flexion, abduction, twist]`.
 */
type Joints = IAutoMovieMotionHumanPosture["joints"];

/*
 * A holding hand's readers: how far it has taken its contact, how its rein is
 * moved by the aids, and how it holds.
 */
interface IFingers {
  left: boolean;
  taken: (t: number) => number;
  rein: ReturnType<typeof prepareHumanMountedAidsRein>;
  hold: ReturnType<typeof prepareHumanMountRiderHold>;
}

/*
 * Admit the figures, solve each seat once in the carrier contact's frame, then
 * sample the carried key postures and the hands' holds.
 */
function planHumanMounted(context: Context): IAutoMovieMotionHumanActionPlan {
  const { on, frame, figures }: IAutoMovieMotionHumanMounted = context.params;
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (entered.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: ["sit", "ride", "mounted"] },
      reason: `a mounted performance is entered seated on its carrier, and the performer is ${entered.kind}`,
      fix: "sit on the carrier's seat first",
    });
  if (
    figures.length === 0 ||
    !humanMountedSeatsSits(figures[figures.length - 1]!.seat)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "figures",
      value: figures.map(
        (f: IAutoMovieMotionHumanMounted.IFigure): string => f.seat,
      ),
      feasible: null,
      reason: "a mounted performance holds at least one figure and ends seated",
      fix: "end on an entered, aside, basic or descent figure",
    });
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  let hands: Partial<Record<AutoMovieHumanSide, string>> = {};
  const stride: number | undefined = context.params.stride;
  const planted: Record<AutoMovieHumanSide, boolean> = {
    left: context.entry.feet.left.planted,
    right: context.entry.feet.right.planted,
  };
  if (stride !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above("stride", stride, 0, "s");
  const respond: number = context.params.respond ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within("respond", respond, 0, 1);
  for (let i: number = 0; i < figures.length; ++i)
    hands = admitHumanMountedFigure(
      on,
      support,
      figures,
      i,
      HUMAN_MOUNTED_MEMBERS_PARTS,
      hands,
      planted,
      stride,
    );

  // The figures are solved in the carrier contact's frame as it stands at the start.
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    on,
    frame,
  );
  const origin: IAutoMovieRigidTransform = carrier(context.offset);
  const placed: IAutoMovieRigidTransform = support.frame(context.offset);
  const entry: IAutoMovieMotionHumanPosture = humanMountedPathsUnarmed(
    humanMountedFrameMove(
      context.entry.posture,
      origin,
      HUMAN_MOUNTED_FRAME_LOCAL,
    ),
  );
  const gripped: AutoMovieHumanSide[] = humanMountedFrameHeld(
    context.body,
    context.entry.posture,
    support,
    figures[0]!,
    context.offset,
  );

  // The clock, and how far the carrier strays from its stride-averaged path out of the saddle.
  const clock: HumanMountedTimeline = prepareHumanMountedTimeline(
    figures,
    gripped,
  );
  const slack: number = humanMountedPathsSlack(
    carrier,
    context.offset,
    clock,
    figures,
    stride,
  );
  const { keys, middles, arcs, pivots }: IHumanMountedKeysKeys =
    HumanMountedKeys(context, support, origin, placed, entry, slack, planted);
  const hipsOf: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanMountedPathsHips(context.body);
  const handoffs: Partial<Record<AutoMovieHumanLimb, Joints>>[] =
    HumanMountedHandoffs(context.body, entry, keys);

  const { held, members }: IHumanMountedMembersMembers = HumanMountedMembers(
    context,
    gripped,
  );
  const aids: IHumanMountedAidsGiven[] = humanMountedAidsGiven(
    context.cue,
    context.offset,
    clock.duration,
    context.params.aids ?? [],
    context.params.aided,
  );
  const strokes: IHumanMountedWhipStroke[] = humanMountedWhipStrokes(
    context.cue,
    context.offset,
    figures,
    clock,
  );
  const contacts: IAutoMovieMotionHumanContactWindow[] = humanMountedWhipSplit(
    clock.windows(members, held),
    strokes,
    clock.duration,
  );

  // Hands hold their contacts by the ride's own grip reader and closure.
  const holding: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => hands[side] !== undefined,
  );
  const grips: IHumanRideHandsHands | undefined =
    holding.length === 0
      ? undefined
      : HumanRideHands(
          { ...context, params: { on, duration: clock.duration, hands } },
          on,
          support,
          // The hands take and close on their holds in the first figure's key posture, where the transfer brings them, not in the entry's.
          humanMountedFrameMove(keys[0]!, HUMAN_MOUNTED_FRAME_LOCAL, origin),
          placed,
          figures[0]!.transfer,
          // A hand that enters holding keeps the crossing its rein is displayed with.
          {
            pose: context.entry.pose,
            holding: gripped,
            posture: context.entry.posture,
          },
        );

  // Everything the figures, the carrier and the body fix, prepared once.
  const forearm: number = context.body.measure.forearm;
  const bodyAids = prepareHumanMountedAidsBody(aids);
  const heels = prepareHumanMountedPathsHeels(context.body);
  const leaning = prepareHumanMountedBankRespond(
    context.body,
    figures,
    origin.rotation,
    respond,
  );
  // A carrier that no response follows is read as steady.
  const surge: (film: number) => number =
    respond === 0
      ? (): number => 0
      : prepareHumanMountedFrameSurge(carrier, stride);
  const reins = prepareHumanMountedBankReins(figures);
  const decoupled = prepareHumanMountedStirrupsBlend(
    figures,
    (p: IHumanMountedStirrupsProfile): number => p.decouple,
  );
  const levelled =
    stride === undefined
      ? undefined
      : prepareHumanMountedStrideLevel(carrier, stride);
  const pushing =
    stride === undefined ? undefined : prepareHumanMountedStridePush(stride);
  const strike = prepareHumanMountedWhipStrike(context.body, strokes);
  // Each transfer with the mix of the key before it into its own.
  const transfers = keys.map(
    (
      key: IAutoMovieMotionHumanPosture,
      i: number,
    ): {
      mix: ReturnType<typeof prepareMixHumanPosture>;
      transfer: ReturnType<typeof prepareHumanMountedTransfer>;
    } => {
      const from: IAutoMovieMotionHumanPosture = i === 0 ? entry : keys[i - 1]!;
      return {
        mix: prepareMixHumanPosture(from, key),
        transfer: prepareHumanMountedTransfer(
          from,
          key,
          pivots[i]!,
          handoffs[i]!,
          arcs[i]!,
          i === 0 ? hipsOf(entry) : middles[i - 1]!,
          middles[i]!,
          hipsOf,
        ),
      };
    },
  );
  const figureGrips = figures.map(
    (
      figure: IAutoMovieMotionHumanMounted.IFigure,
    ): ReturnType<typeof prepareHumanMountedPathsGrips> =>
      prepareHumanMountedPathsGrips(support, figure),
  );
  const handRides: boolean[] = figures.map(
    (figure: IAutoMovieMotionHumanMounted.IFigure): boolean =>
      figure.handRide === true,
  );
  const riding = (i: number): boolean => i >= 0 && handRides[i]!;
  const fingers: IFingers[] = holding.map(
    (side: AutoMovieHumanSide): IFingers => ({
      left: side === "left",
      taken: clock.prepareHand(side),
      rein: prepareHumanMountedAidsRein(aids, side, forearm),
      hold: prepareHumanMountRiderHold(context.body, side),
    }),
  );
  return {
    end: clock.duration,
    // Each figure's arrival, then each whip stroke's contact.
    events: [
      ...figures.map(
        (figure: IAutoMovieMotionHumanMounted.IFigure, i: number) => ({
          name: `${figure.seat}:${i}`,
          time: clock.arrivals[i]!,
        }),
      ),
      ...strokes.map((stroke: IHumanMountedWhipStroke, k: number) => ({
        name: `whip:${k}`,
        time: stroke.time,
      })),
      ...aids.map((aid: IHumanMountedAidsGiven, k: number) => ({
        name: `aid:${aid.kind}:${k}`,
        time: aid.onset,
      })),
    ],
    contacts,
    base: entered,
    posture: (t: number, _channels): IAutoMovieMotionHumanPosture => {
      // The performance's own clock, and the film clock it is placed on.
      const clamped: number = Math.max(0, Math.min(clock.duration, t));
      const film: number = context.offset + clamped;
      const { index, ratio }: IAutoMovieMotionHumanMounted.IPhase =
        clock.at(clamped);
      const local: IAutoMovieMotionHumanPosture = transfers[index]!.transfer(
        transfers[index]!.mix(ratio),
        ratio,
      );
      // The trunk leans against the carrier's own pitch and roll by the author's ratio, and in a bank seat keeps its inclination in space.
      const now: IAutoMovieRigidTransform = carrier(film);
      const moved: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
        leaning(
          heels(bodyAids(clamped, local)),
          { index, ratio: ratio },
          now.rotation,
          figureGrips[index]!(now, film),
          surge(film),
        ),
        HUMAN_MOUNTED_FRAME_LOCAL,
        now,
      );

      // Out of the saddle the pelvis rides the stride-averaged path, faded in and out over the transfers.
      const level: number =
        stride === undefined ? 0 : decoupled(index, ratio);
      const shown: IAutoMovieMotionHumanPosture =
        level === 0
          ? moved
          : {
              ...moved,
              root: AutoMovieEngineVector3.prepareLerp(
                moved.root,
                levelled!(film, local.root),
              )(level),
            };
      if (grips === undefined) return shown;
      const pushed: number =
        (riding(index)
          ? riding(index - 1)
            ? 1
            : ratio
          : riding(index - 1)
            ? 1 - ratio
            : 0) *
        HUMAN_MOUNTED_STRIDE_PUSH *
        forearm;
      const read: ReturnType<IHumanRideHandsHands["gripsAt"]> = grips.gripsAt(
        film,
        support.frame(film),
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...shown.limbs };
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...shown.joints,
      };
      for (const { left, taken, rein, hold } of fingers) {
        const took: number = taken(clamped);
        const reading: IHumanRideHandsMaterialGrip | undefined = left
          ? read.left
          : read.right;
        if (took <= 0 || reading === undefined) continue;
        // Out of the saddle the hands take the reins shorter, forward on the neck.
        const shortened: IHumanRideHandsMaterialGrip =
          humanMountedStrideAlong(
            rein(clamped, reading),
            reins({ index, ratio: ratio }) * forearm,
          );
        const grip: IHumanRideHandsMaterialGrip =
          pushed === 0 ? shortened : pushing!(shortened, clamped, pushed);
        const held: ReturnType<typeof hold> = hold(
          shown,
          grip,
          took,
          (left ? grips.closures.left : grips.closures.right) ?? {},
        );
        if (left) limbs.leftArm = held.arm;
        else limbs.rightArm = held.arm;
        Object.assign(joints, held.fingers);
      }
      // A striking hand leaves its rein for the stroke and returns to it.
      return { ...shown, limbs: strike(shown, limbs, clamped), joints };
    },
  };
}
