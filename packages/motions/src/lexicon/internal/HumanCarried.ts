import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCarryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { HumanCarriedAct } from "./HumanCarriedAct";
import { HumanCarriedData } from "./HumanCarriedData";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Being carried by another person: on the back, in the arms or over a shoulder.
 * The carried person keeps the posture they are in and goes rigidly with one
 * bone of the carrier (the upper chest when none is named), so whatever the
 * carrier does (walk, turn, stoop) takes them along. The carrier performs their
 * own action, such as a carry of the load in both hands. Register
 * `HumanCarried.carried` to use it.
 *
 * The named carries (`CARRIES`: piggyback, cradle, over the shoulder,
 * supported) are two laws for the two people: `borne` puts the carried body in
 * the carry's posture with its resting region on the carrier's, and `bearing`,
 * performed over the carrier's own action, puts the carrier's hands where the
 * carry holds.
 *
 * First pass: the lift into the carry and the set-down are not planned, the
 * carried body does not sag or cling, and its weight does not lean the
 * carrier.
 */
export namespace HumanCarried {
  /*
   * Be carried by another person. It lasts `seconds`, with no lift or set-down
   * (a rigid ride on one bone); a child on a back, a passenger carried through
   * a scene.
   */
  export const carried: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarried.IParams> =
    {
      name: "carried",
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IParams>,
      ): IAutoMovieMotionHumanActionPlan => {
        const { partner: by, hold: duration } = context.params;
        const bone: AutoMovieHumanoidBone = context.params.on ?? "upperChest";
        AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
        if (by === context.subject)
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: "partner",
            value: by,
            reason: "a person is carried by someone else",
            fix: "name the carrier",
          });
        const carrier: IAutoMovieMotionHumanPerformerReader =
          context.performer(by);
        const held: IAutoMovieMotionHumanPosture = context.entry.posture;
        const index: number = AutoMovieEngineBoneIndex[bone];
        function frame(t: number): IAutoMovieMotionHumanCarryHumanPosture.IFrame {
          const resolved: IAutoMovieResolvedBone | undefined = carrier.bones(
            context.offset + t,
          )[index];
          if (resolved === undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: "on",
              value: bone,
              reason: `the carrier has no bone ${bone}`,
              fix: "name a bone of the carrier's rig",
            });
          return {
            position: resolved.worldPosition,
            rotation: resolved.worldRotation,
          };
        }

        // The carrier's frame at the start, read once as the plan is made: the
        // read places the carrier first in the schedule's demand order.
        const origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame = frame(0);
        const carried: (
          now: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
        ) => IAutoMovieMotionHumanPosture =
          prepareCarryHumanPosture(origin)(held);
        return {
          end: duration,
          events: [],
          contacts: [
            {
              part: "seat",
              kind: "seat",
              start: 0,
              end: 1,
              support: { kind: "person", subject: by, region: "upperBack" },
            },
          ],
          posture: (t: number): IAutoMovieMotionHumanPosture =>
            carried(frame(Math.min(duration, Math.max(0, t)))),
        };
      },
    };

  /*
   * The carries, keyed by name: each row's resting regions, turn, tip, legs,
   * arms, clings and hold places (`HumanCarriedData.CARRIES`, whose sources
   * and provisional values it states).
   */
  export const CARRIES: typeof HumanCarriedData.CARRIES =
    HumanCarriedData.CARRIES;

  /*
   * Be carried in a named carry: the body takes the carry's key and rests on
   * its bearer by every contact the carry's solve gives it, each with its load
   * share (`AutoMovieMotionHumanBearing.couple`). The bearer performs `bearing`
   * with the same parameters. Over the first `lift` seconds (`TAKE` when
   * absent) the body is lifted from where it stands onto the bearer, going up
   * before it crosses; over the last `setDown` seconds (none when absent) it is
   * set down below where it rode, on its feet, or laid on the floor with
   * `down: { type: "lie" }` as an assisted lowering of a person who faints. A
   * second helper named by `with` takes the other side of a carry that has one
   * (`HumanCarriedCoupling.PAIRED`: a supported walk, a hand seat), and the
   * body rests on both.
   *
   * It lasts `hold` seconds, 2 when absent, the lift and the set-down inside
   * them. Refused: no bearer, or the person named as their own (`partner`); a
   * second helper on a carry with no other side (`with`); a lift and set-down
   * that leave nothing to hold (`lift`); and the couple's refusals, such as a
   * borne mass no lean of the bearer balances (`extra`).
   */
  export const borne: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarried.IBorne> =
    AutoMovieMotionHumanAuthoring.law({
      name: "borne",
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      yields: ["head"],
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBorne>,
      ): IAutoMovieMotionHumanAuthoring.IAct =>
        HumanCarriedAct.borne(context, CARRIES, TAKE),
    });

  /*
   * Hold a person in a named carry: the bearer's hands reach the carry's holds
   * on the person named by `of` over the lift, hold them, and let go over the
   * set-down, with the same parameters as that person's `borne`. Performed over
   * the bearer's own action (`carrier.walk(...).over((o) => o.registered(
   * "bearing", ...))`), it claims only the arms that hold; performed alone, a
   * lone bearer also takes the carry's stance and tips about its feet by the
   * pair's balance. With two helpers each names the other by `beside`, the one
   * whose carry is the other side's being the second.
   *
   * It lasts `hold` seconds, 2 when absent. Refused: no person carried named
   * (`of`), and as `borne` refuses.
   */
  export const bearing: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarried.IBearing> =
    AutoMovieMotionHumanAuthoring.law({
      name: "bearing",
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      overlay: true,
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBearing>,
      ): IAutoMovieMotionHumanAuthoring.IAct =>
        HumanCarriedAct.bearing(context, CARRIES, TAKE),
    });

  /*
   * Seconds the body takes to be lifted onto its bearer, and the bearer's hands
   * to reach their holds, when the carry states none (provisional, missing: the
   * duration of a carrier's pick-up into each named carry).
   */
  export const TAKE: number = 0.4;
}
