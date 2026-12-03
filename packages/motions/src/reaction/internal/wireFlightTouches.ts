import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWireFlight,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * A wire flight's touches (`IAutoMovieMotionHumanWireFlight.ITouch`): each hand
 * or foot meets its surface around its share of the flight, coming in and going
 * out over `TOUCH` on either side, from the flight's own limb.
 */
export namespace wireFlightTouches {
  /*
   * How long a touch comes in before its share and goes out after, seconds:
   * authored.
   */
  export const TOUCH: number = 0.3;

  /*
   * The shoulder's height on a standing body, in statures (Drillis and Contini
   * 1966: 0.818).
   */
  export const SHOULDER: number = 0.818;

  /*
   * The ankle's height above the sole, in statures (Drillis and Contini 1966:
   * 0.039).
   */
  export const ANKLE: number = 0.039;

  /*
   * How far the wrist stands off a surface the palm lies on, metres: a palm's
   * half thickness.
   */
  export const PALM: number = 0.015;

  /*
   * The flight's plan with its touches.
   * Parameter context: The action's context.
   * Parameter held: The flight's plan.
   * Parameter duration: The flight's time, seconds.
   * Parameter root: The root's point at a second of the flight.
   * Parameter touches: The touches.
   * Returns: The plan with the touches.
   * On a touch's `at` outside the flight, and on its
   * `target` beyond the limb's reach from the path.
   */
  export function apply(
    context: Pick<IAutoMovieMotionHumanActionContext, TouchContext>,
    held: IAutoMovieMotionHumanActionPlan,
    duration: number,
    root: (t: number) => IAutoMovieVector3,
    touches: readonly IAutoMovieMotionHumanWireFlight.ITouch[],
  ): IAutoMovieMotionHumanActionPlan {
    const window: number = Math.min(TOUCH, duration / 4);
    const plateau: number = window / 4;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    const admitted: readonly IAdmitted[] = touches.map(
      (touch: IAutoMovieMotionHumanWireFlight.ITouch, k: number): IAdmitted => {
        if (touch.ratio < 0 || touch.ratio > 1)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `touches.${k}.at`,
            value: touch.ratio,
            feasible: { kind: "range", unit: "share", minimum: 0, maximum: 1 },
            reason: "a touch happens at a share of the flight",
            fix: "give a share between 0 and 1",
          });
        const time: number = touch.ratio * duration;
        const part: ITouching = touching(touch.part);
        const { leg }: ITouching = part;
        const aim: ReturnType<ReturnType<typeof context.prepareAim>> =
          context.prepareAim(touch.target)(context.offset + time);
        // The hip or the shoulder, from the root along the body's axis.
        const base: IAutoMovieVector3 = AutoMovieEngineVector3.add(root(time), {
          x: 0,
          y: leg
            ? context.body.measure.hipHeight
            : SHOULDER * context.body.measure.stature,
          z: 0,
        });
        const reach: number = leg
          ? context.body.measure.hipHeight
          : context.body.measure.upperArm + context.body.measure.forearm;
        const gap: number = AutoMovieEngineVector3.distance(base, aim.point);
        if (gap > reach)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: `touches.${k}.target`,
            value: gap,
            feasible: { kind: "range", unit: "m", minimum: 0, maximum: reach },
            reason: `the ${touch.part} would meet its surface ${gap.toFixed(2)} m from its joint on the path; it reaches ${reach.toFixed(2)} m`,
            fix: "bring the path closer to the surface at that share",
          });
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          aim.point,
          AutoMovieEngineVector3.scale(
            aim.normal,
            leg ? ANKLE * context.body.measure.stature : PALM,
          ),
        );
        return {
          touch,
          time,
          part,
          point,
          bend: AutoMovieEngineVector3.add(point, {
            x: 0,
            y: leg ? 0.3 : -0.2,
            z: 0,
          }),
        };
      },
    );
    const placed: readonly IPlaced[] = admitted.map((p: IAdmitted): IPlaced => {
      const key: (t: number) => IRampKey = prepareKey(
        context,
        held,
        duration,
        p.part,
        resolve,
      );
      const start: IRampKey = key(p.time - plateau - window);
      const reached: IRampKey = key(p.time - plateau);
      const left: IRampKey = key(p.time + plateau);
      const end: IRampKey = key(p.time + plateau + window);
      return {
        ...p,
        coming: prepareRamped(start, reached),
        going: prepareRamped(left, end),
      };
    });

    const contacts: IAutoMovieMotionHumanContactWindow[] =
      placed.flatMap((p: IPlaced): IAutoMovieMotionHumanContactWindow[] =>
        p.touch.target.kind === "prop"
          ? [
              {
                part: p.touch.part,
                kind: "plant",
                start: Math.max(0, p.time - plateau) / duration,
                end: Math.min(duration, p.time + plateau) / duration,
                support: { kind: "prop", subject: p.touch.target.subject },
              },
            ]
          : [],
      );
    function prepareRead(
      read: IAutoMovieMotionHumanActionPlan.Read,
      touches: readonly IPlaced[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      if (touches.length === 0) return read;
      return (
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanPosture => {
        let posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        for (const { part, time, point, bend, coming, going } of touches) {
          // Full on its surface for the plateau the contact spans, ramping in
          // and out over `window` on either side of it.
          const w: number = Math.min(
            1,
            Math.max(0, 1 - (Math.abs(t - time) - plateau) / window),
          );
          if (w <= 0) continue;
          // The touch eases in from where the flight's own limb is: a goal
          // only the touch set would be taken whole by the mix, so the limb
          // would leap onto the surface as the ramp starts. Where the flight
          // writes no goal of its own for the limb, its shaped joints place
          // the joint and the knee or elbow the ramp leaves (`ramped`).
          const own: IAutoMovieHumanLimbGoal | undefined = part.read(posture);
          const from: IAutoMovieHumanLimbGoal | undefined = own ?? (w < 1
            ? (t < time ? coming(posture, w) : going(posture, 1 - w))
            : undefined);
          const weight: number = share(w);
          if (weight <= 0) {
            if (own === undefined && from !== undefined) posture = part.write(posture, from);
            continue;
          }
          posture = part.write(posture, weight >= 1 || from === undefined
            ? { point, bend, planted: w >= 1 }
            : {
                ...from,
                point: toward(from.point, point, weight),
                bend: toward(from.bend, bend, weight),
              });
        }
        return posture;
      };
    }
    function preparePlan(
      plan: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan {
      const { prepare, preparePosture, ...source } = plan;
      return {
        ...source,
        contacts: [...plan.contacts, ...contacts],
        physicalWindow: null,
        posture: prepareRead(plan.posture, placed),
        ...(preparePosture === undefined
          ? {}
          : {
              preparePosture: (
                channels: readonly AutoMovieMotionHumanChannel[],
              ): IAutoMovieMotionHumanActionPlan.Read => {
                const selected: readonly IPlaced[] = placed.filter(({ part }) =>
                  channels.includes(part.channel),
                );
                const demand: readonly AutoMovieMotionHumanChannel[] =
                  selected.length === 0
                    ? channels
                    : [...channels, "root", "trunk"];
                return prepareRead(preparePosture.call(plan, demand), selected);
              },
            }),
        ...(prepare === undefined
          ? {}
          : {
              prepare: (): IAutoMovieMotionHumanActionPlan =>
                preparePlan(prepare.call(plan)),
            }),
      };
    }
    return preparePlan(held);
  }

  function toward(a: IAutoMovieVector3, b: IAutoMovieVector3, share: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      a,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(b, a), share),
    );
  }

  /*
   * A reader of a ramp's end: the flight's own joint and bend at a second,
   * resolved during preparation and stored in the root's frame.
   */
  function prepareKey(
    context: Pick<IAutoMovieMotionHumanActionContext, TouchContext>,
    held: IAutoMovieMotionHumanActionPlan,
    duration: number,
    { read, end, middle }: ITouching,
    resolve: ReturnType<typeof prepareResolveHumanPosture>,
  ): (t: number) => IRampKey {
    const bones: readonly AutoMovieHumanoidBone[] = [end, middle];
    const poseOf: ReturnType<typeof preparePoseBones> =
      preparePoseBones(context.body, bones);
    const endIndex: number = AutoMovieEngineBoneIndex[end];
    const middleIndex: number = AutoMovieEngineBoneIndex[middle];
    return (t: number): IRampKey => {
      const posture: IAutoMovieMotionHumanPosture = held.posture(
        Math.min(duration, Math.max(0, t)),
      );
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        humanPostureHeading(posture),
      );
      const local = (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, posture.root),
        );
      const own: IAutoMovieHumanLimbGoal | undefined = read(posture);
      if (own !== undefined)
        return { point: local(own.point), bend: local(own.bend) };
      const shown: IAutoMovieResolvedBones = poseOf(resolve(posture).pose);
      return {
        point: local(shown[endIndex]!.worldPosition),
        bend: local(shown[middleIndex]!.worldPosition),
      };
    };
  }

  /*
   * A reader of a limb's goal at a ratio of the way from one end of a ramp to
   * the other, on the posture's root.
   */
  function prepareRamped(
    from: IRampKey,
    to: IRampKey,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieHumanLimbGoal {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      to.point,
      from.point,
    );
    const bend: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      to.bend,
      from.bend,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieHumanLimbGoal => {
      const turn: IAutoMovieQuaternion = humanPostureHeading(posture);
      const world = (
        start: IAutoMovieVector3,
        way: IAutoMovieVector3,
      ): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.add(
              start,
              AutoMovieEngineVector3.scale(way, ratio),
            ),
          ),
        );
      return { point: world(from.point, point), bend: world(from.bend, bend) };
    };
  }

  /*
   * The limb a hand or foot touches with.
   */
  interface ITouching {
    /* The channel the touch writes. */
    readonly channel: AutoMovieMotionHumanChannel;
    /*
     * Whether a foot touches.
     */
    readonly leg: boolean;
    /*
     * Its ankle or wrist and its knee or elbow.
     */
    readonly end: AutoMovieHumanoidBone;
    readonly middle: AutoMovieHumanoidBone;
    /*
     * A posture's goal for it.
     */
    readonly read: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieHumanLimbGoal | undefined;
    /*
     * The posture with that goal replaced.
     */
    readonly write: (
      posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
    ) => IAutoMovieMotionHumanPosture;
  }

  function touching(
    part: IAutoMovieMotionHumanWireFlight.ITouch["part"],
  ): ITouching {
    if (part === "leftFoot")
      return {
        channel: "leftLeg",
        leg: true,
        end: "leftFoot",
        middle: "leftLowerLeg",
        read: ({ limbs }) => limbs.leftLeg,
        write: (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, leftLeg: goal },
        }),
      };
    if (part === "rightFoot")
      return {
        channel: "rightLeg",
        leg: true,
        end: "rightFoot",
        middle: "rightLowerLeg",
        read: ({ limbs }) => limbs.rightLeg,
        write: (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, rightLeg: goal },
        }),
      };
    if (part === "leftHand")
      return {
        channel: "leftArm",
        leg: false,
        end: "leftHand",
        middle: "leftLowerArm",
        read: ({ limbs }) => limbs.leftArm,
        write: (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, leftArm: goal },
        }),
      };
    return {
      channel: "rightArm",
      leg: false,
      end: "rightHand",
      middle: "rightLowerArm",
      read: ({ limbs }) => limbs.rightArm,
      write: (posture, goal) => ({
        ...posture,
        limbs: { ...posture.limbs, rightArm: goal },
      }),
    };
  }

  /*
   * A ramp's end: the flight's own limb joint and its knee or elbow, in the
   * root's frame, metres.
   */
  interface IRampKey {
    /*
     * The wrist or ankle.
     */
    point: IAutoMovieVector3;
    /*
     * The elbow or knee.
     */
    bend: IAutoMovieVector3;
  }

  /*
   * One touch placed on the flight.
   */
  interface IPlaced {
    /*
     * The authored touch.
     */
    readonly touch: IAutoMovieMotionHumanWireFlight.ITouch;
    /*
     * Its second in the flight.
     */
    readonly time: number;
    /*
     * The limb that touches.
     */
    readonly part: ITouching;
    /*
     * The wrist's or the ankle's goal there, world metres.
     */
    readonly point: IAutoMovieVector3;
    /*
     * The elbow's or the knee's side there, world metres.
     */
    readonly bend: IAutoMovieVector3;
    /*
     * The limb's goal on its ramp in, from its start, and on its ramp out.
     */
    readonly coming: IRamped;
    readonly going: IRamped;
  }

  /*
   * A limb's goal on a ramp.
   */
  interface IRamped {
    (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieHumanLimbGoal;
  }

  /*
   * An admitted contact awaiting its fixed ramp endpoint reads.
   */
  type IAdmitted = Omit<IPlaced, "coming" | "going">;
}

/*
 * The flight stage and its typed target reader.
 */
type TouchContext = "body" | "prepareAim" | "offset";
