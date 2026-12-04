import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLungeGrab,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { touch } from "./touch";

/*
 * A lunge that closes both hands on a victim
 * (`IAutoMovieMotionHumanLungeGrab`), as a shambler breaks from its walk. The
 * grab is the stage-fight grab, both palms squeezing the victim's regions
 * (`touch`), planned from where the lunge leaves the body: the leading foot
 * steps long toward the victim over one step period (the default `step.period`) while the
 * rear foot stays planted, and the root travels the length the arms lack on one
 * minimum-jerk profile, ending between the feet, so the hands reach as the body
 * arrives. The lunge's length is what the arms lack to reach the regions from
 * where the body stands; a victim further than the longest lunge is refused
 * with the distance named.
 */
export namespace lungeGrab {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "lungeGrab";

  /*
   * Cancel table: the grab's own.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    touch.interrupts;

  /*
   * The longest lunge, the hips' travel in hip heights: authored, with the
   * leading foot stepping `STRIDE` times as far.
   */
  export const LONGEST: number = 0.45;

  /*
   * How far the leading foot steps for the hips' travel: the hips end between
   * the planted rear foot and the landed front foot (authored).
   */
  export const STRIDE: number = 1.5;

  /*
   * How long the weight takes to shift onto the rear foot before the leading
   * foot lifts, seconds: authored, a gait initiation's anticipatory shift.
   */
  export const SHIFT: number = 0.15;

  /*
   * How high the leading foot lifts as it steps, metres: authored.
   */
  export const LIFT: number = 0.05;

  /*
   * Plan a lunge and grab from the squeeze's composed posture and open goals.
   * The prepared touch entry closes goals in its evaluator. It cannot supply
   * this reader before the lunge's root and leg changes are applied.
   * Parameter context: The action's context.
   * Parameter planSqueeze: The squeeze planner on the entry the lunge gives it.
   * Returns: The plan.
   * On `partner` when the victim lies beyond the longest
   * lunge, and whatever the grab refuses.
   */
  export function prepareWithSqueeze(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLungeGrab.IParams>,
    planSqueeze: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
    ) => IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const params: IAutoMovieMotionHumanLungeGrab.IParams = context.params;
    const side: AutoMovieHumanSide = params.side ?? "right";
    const rear: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const region: AutoMovieHumanoidRegion =
      params.region ?? (side === "right" ? "shoulderLeft" : "shoulderRight");
    const other: AutoMovieHumanoidRegion | undefined =
      params.region === undefined
        ? side === "right"
          ? "shoulderRight"
          : "shoulderLeft"
        : undefined;

    // How far the arms fall short of the region from where the body stands.
    const entry: IAutoMovieMotionHumanEntryState = context.entry;
    const target: IAutoMovieVector3 = context.prepareAim({
      kind: "person",
      subject: params.partner,
      region,
    })(context.offset).point;
    const shoulderBone: AutoMovieHumanoidBone = `${side}UpperArm`;
    const shoulder: IAutoMovieVector3 = preparePoseBones(
      context.body,
      [shoulderBone],
    )(entry.pose)[AutoMovieEngineBoneIndex[shoulderBone]]!.worldPosition;
    const flat: IAutoMovieVector3 = {
      x: target.x - shoulder.x,
      y: 0,
      z: target.z - shoulder.z,
    };
    const apart: number = AutoMovieEngineVector3.length(flat);
    const arm: number =
      touch.REACH *
      (context.body.measure.upperArm + context.body.measure.forearm);
    const length: number = Math.max(0, apart - arm);
    const longest: number = LONGEST * context.body.measure.hipHeight;
    if (length > longest)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "partner",
        value: params.partner,
        feasible: { kind: "range", unit: "m", minimum: 0, maximum: longest },
        reason: `the victim's ${region} lies ${length.toFixed(2)} m beyond the arms; the longest lunge covers ${longest.toFixed(2)} m`,
        fix: "start the lunge closer to the victim",
      });
    const along: IAutoMovieVector3 =
      apart > 1e-9
        ? AutoMovieEngineVector3.scale(flat, 1 / apart)
        : { x: 0, y: 0, z: 1 };
    const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      along,
      length,
    );

    // The grab, planned from where the lunge leaves the body.
    const arrived: IAutoMovieMotionHumanPosture = {
      ...entry.posture,
      root: AutoMovieEngineVector3.add(entry.posture.root, travel),
    };
    // The leading foot steps from where it stands to where it lands; the
    // rear foot stays.
    const leading: IAutoMovieMotionHumanEntryState["feet"][AutoMovieHumanSide] =
      entry.feet[side];
    const trailing: IAutoMovieMotionHumanEntryState["feet"][AutoMovieHumanSide] =
      entry.feet[rear];
    const from: IAutoMovieVector3 = leading.ankle;
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      from,
      AutoMovieEngineVector3.scale(travel, STRIDE),
    );
    const lunged: IAutoMovieMotionHumanEntryState = {
      ...entry,
      posture: arrived,
      pose: prepareResolveHumanPosture(context.body)(arrived, { base: entry.pose }).pose,
      feet: {
        ...entry.feet,
        [side]: { ...leading, ankle: to },
      },
    };
    const grab: IAutoMovieMotionHumanTouch.IParams = {
      target: { kind: "person", subject: params.partner, region },
      ...(other === undefined
        ? {}
        : {
            other: { kind: "person", subject: params.partner, region: other },
          }),
      hand: side,
      effector: "palm",
      kind: "squeeze",
      count: 1,
    };
    const grabbed: IAutoMovieMotionHumanActionPlan = planSqueeze({
      ...context,
      params: grab,
      entry: lunged,
    });

    // The lunge: the leading foot steps the length, the rear foot stays.
    const duration: number = grabbed.end;
    const lunge: number = Math.min(
      AutoMovieMotionHumanDefaults.number(context, { key: "step.period" }).value,
      duration - SHIFT,
    );
    const stay: IAutoMovieVector3 = trailing.ankle;
    // How far the hips sink for the lunge's stance: the leg, hip to ankle,
    // spans half the feet's spread at the depth it leaves.
    const hip: number = context.body.measure.hipHeight;
    const half: number =
      AutoMovieEngineVector3.distance(
        { x: to.x, y: 0, z: to.z },
        { x: stay.x, y: 0, z: stay.z },
      ) / 2;
    const sink: number = hip - Math.sqrt(Math.max(0, hip * hip - half * half));
    // The knee stands a fixed offset off its ankle.
    const bent: IAutoMovieVector3 = {
      x: along.x * 0.3,
      y: 0.45 * context.body.measure.hipHeight,
      z: along.z * 0.3,
    };
    const knee = (ankle: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(ankle, bent);
    // The rear knee stays where the rear foot stands, and the legs' keys are
    // the lunge's own.
    const stayKnee: IAutoMovieVector3 = knee(stay);
    const foreLeg: `${AutoMovieHumanSide}Leg` = `${side}Leg`;
    const rearLeg: `${AutoMovieHumanSide}Leg` = `${rear}Leg`;
    const landing: number = SHIFT + lunge;
    // The two feet's contacts, and the rotations they plant at.
    const foreFoot: `${AutoMovieHumanSide}Foot` = `${side}Foot`;
    const rearFoot: `${AutoMovieHumanSide}Foot` = `${rear}Foot`;
    const foreRotation: IAutoMovieQuaternion = leading.rotation;
    const rearRotation: IAutoMovieQuaternion = trailing.rotation;
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const step = AutoMovieEngineVector3.prepareLerp(from, to);
    function preparePosture(
      grasp: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (
        ...[t, projection, evaluation]: Parameters<
          IAutoMovieMotionHumanActionPlan.Read
        >
      ): IAutoMovieMotionHumanPosture => {
        const time: number = Math.min(duration, Math.max(0, t));
        const shown: IAutoMovieMotionHumanPosture = grasp(
          time,
          projection,
          evaluation,
        );
        // The weight shifts onto the rear foot before the leading foot lifts.
        const s: number = share(
          Math.min(1, Math.max(0, (time - SHIFT) / lunge)),
        );
        const lead: IAutoMovieVector3 = AutoMovieEngineVector3.add(step(s), {
          x: 0,
          y: Math.sin(Math.PI * s) * LIFT,
          z: 0,
        });
        return {
          ...shown,
          // The hips sink as the feet part, so both legs reach the floor.
          root: AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.subtract(
              shown.root,
              AutoMovieEngineVector3.scale(travel, 1 - s),
            ),
            { x: 0, y: sink * s, z: 0 },
          ),
          limbs: {
            ...shown.limbs,
            [foreLeg]: {
              point: lead,
              rotation: foreRotation,
              bend: knee(lead),
              planted: s >= 1,
            },
            [rearLeg]: {
              point: stay,
              rotation: rearRotation,
              bend: stayKnee,
              planted: true,
            },
          },
        };
      };
    }
    const plants: readonly IAutoMovieMotionHumanContactWindow[] = [
      {
        part: rearFoot,
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      {
        part: foreFoot,
        kind: "plant",
        start: landing / duration,
        end: 1,
        support: { kind: "ground" },
      },
    ];
    function replaceFeet(
      grasp: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan {
      const {
        base: _base,
        prepare,
        preparePosture: prepareGrasp,
        ...grabbing
      }: IAutoMovieMotionHumanActionPlan = grasp;
      return {
        ...grabbing,
        events: [...grasp.events, { name: "lunged", time: landing }],
        contacts: [
          ...grasp.contacts.filter(
            (contact: IAutoMovieMotionHumanContactWindow): boolean =>
              contact.part !== foreFoot && contact.part !== rearFoot,
          ),
          ...plants,
        ],
        posture: preparePosture(grasp.posture.bind(grasp)),
        ...(prepareGrasp === undefined
          ? {}
          : {
              preparePosture: (
                channels: readonly AutoMovieMotionHumanChannel[],
              ): IAutoMovieMotionHumanActionPlan.Read =>
                preparePosture(prepareGrasp.call(grasp, channels)),
            }),
        ...(prepare === undefined
          ? {}
          : { prepare: () => replaceFeet(prepare.call(grasp)) }),
      };
    }
    return replaceFeet(grabbed);
  }
}
