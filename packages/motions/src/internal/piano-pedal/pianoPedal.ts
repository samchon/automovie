import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPianoPedal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseStill } from "../stance-preparation/humanBaseStill";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { readPianoPedal } from "./readPianoPedal";
import { admit as pianoPedalStrokeAdmit } from "./piano-pedal-stroke/admit";
import { SWING_CLEARANCE as PIANO_PEDAL_DATA_SWING_CLEARANCE } from "./piano-pedal-data/SWING_CLEARANCE";
import { prepareTravel as pianoPedalStrokePrepareTravel } from "./piano-pedal-stroke/prepareTravel";

/**
 * Stage the right forefoot on an upright piano's damper pedal, depress and
 * release it on its own clock, and return to the original floor plant. Hannah
 * Creviston describes keeping the heel grounded and playing the damper with the
 * ball of the foot in Yamaha's piano pedaling guide
 * (https://hub.yamaha.com/music-educators/instruments/piano/piano-pedagogy-pedaling/).
 * MIDI Control Change 64 provides separate damper timing from note events. See
 * https://midi.org/midi-1-0-control-change-messages.
 */
export const pianoPedal: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPianoPedal> =
  {
    name: "pianoPedal",
    interrupts: {},
    plan,
  };

/**
 * Resolve a seated right-foot path and independent pedal travel.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPianoPedal>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params } = context;
  const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(
      (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        s.part === "rightFoot" && s.kind === "plant",
    );
  if (
    entry.base.kind !== "seated" ||
    !entry.feet.left.planted ||
    !entry.feet.right.planted ||
    support === undefined ||
    support.support.kind !== "ground" ||
    entry.posture.rotation !== undefined ||
    context.carrier !== undefined
  )
    refuse(
      "base",
      entry.base.kind,
      "enter seated with both feet planted and the right foot on the ground",
    );

  const duration: number = params.duration;
  const presses: IAutoMovieMotionHumanPianoPedal.IPress[] = params.presses.map(
    (
      press: IAutoMovieMotionHumanPianoPedal.IPress,
    ): IAutoMovieMotionHumanPianoPedal.IPress => ({ ...press }),
  );
  pianoPedalStrokeAdmit(presses, duration);
  const first: number = presses[0]!.start;
  const last: number = presses[presses.length - 1]!.end;
  const pedal: ReturnType<typeof readPianoPedal> = readPianoPedal(context);
  const placeBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const socketsOf: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "right");
  const bones: IAutoMovieResolvedBones = placeBones(entry.pose);
  const foot: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex.rightFoot]!;
  const bend: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition;
  const sockets: IAutoMovieMotionHumanFoot.ISocket[] = socketsOf(bones);
  const floor: number = sockets[0]!.point.y;
  if (
    sockets.some(
      (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
        Math.abs(socket.point.y - floor) > HUMAN_FOOT_BEARING,
    )
  )
    refuse(
      "base",
      entry.base.kind,
      "start with the right sole flat on the floor",
    );
  const heelOffset: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "right",
    "heel",
  )();
  const ballOffset: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "right",
    "ball",
  )();
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ballOffset,
    heelOffset,
  );
  const radius: number = Math.hypot(span.y, span.z);
  const lift: number = pedal.point.y - floor;
  if (0 >= lift || lift >= radius || span.z <= 0)
    refuse(
      "prop",
      params.prop,
      "align the pedal above the heel and within the forefoot's rocking range",
    );

  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    pedal.rotation,
    {
      x: 0,
      y: 0,
      z: -1,
    },
  );
  const heading: number = (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
  const phase: number = Math.atan2(span.y, span.z);

  const restRotation: IAutoMovieQuaternion = HumanFootRotation(
    heading,
    ((Math.asin(lift / radius) - phase) * 180) / Math.PI,
  );
  // Put the ball near the player-facing edge so the rear portion of the
  // tilted sole clears the plate. A press moves the ball inward as it drops.
  const rim: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    pedal.point,
    AutoMovieEngineVector3.scale(
      forward,
      pedal.depth / 2 - Math.min(HUMAN_FOOT_BEARING, pedal.depth / 4),
    ),
  );
  const heel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    rim,
    AutoMovieEngineQuaternion.rotateVector(restRotation, span),
  );
  const heelToPivot: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    pedal.pivot,
    heel,
  );

  const tilted: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(pedal.axis);
  const pivoted: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, "right", {
      type: "socket",
      socket: "heel",
    });
  /**
   * Intersect the ball's arc around the fixed heel with the rotated plate.
   */
  function placed(degrees: number): IAutoMovieMotionHumanFoot.IPlacement {
    const angle: IAutoMovieQuaternion = tilted(degrees);
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      angle,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    const height: number = AutoMovieEngineVector3.dot(heelToPivot, normal);
    if (Math.abs(height) >= radius)
      refuse(
        "prop",
        params.prop,
        "place the piano so the foot can follow the full pedal arc",
      );
    const pitch: number =
      degrees + ((Math.asin(height / radius) - phase) * 180) / Math.PI;
    return pivoted(heel, heading, pitch);
  }
  const staged: IAutoMovieMotionHumanFoot.IPlacement = placed(0);
  const base: IAutoMovieMotionHumanActionPlan = humanBaseStill(
    duration,
    entry.posture,
    entry.supports
      .filter(
        (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          s.part !== "rightFoot",
      )
      .map(
        (
          s: IAutoMovieMotionHumanEntryState.ISupport,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...s,
          start: 0,
          end: 1,
        }),
      ),
  );

  /**
   * Raise the shoe over the floor and plate during approach and recovery.
   */
  const swing: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(foot.worldPosition, staged.ankle);
  const turned: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(foot.worldRotation, staged.rotation);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function move(ratio: number): IAutoMovieMotionHumanFoot.IPlacement {
    const blend: number = share(ratio);
    const ankle: IAutoMovieVector3 = swing(blend);
    return {
      ankle: {
        ...ankle,
        y: ankle.y + PIANO_PEDAL_DATA_SWING_CLEARANCE * 4 * blend * (1 - blend),
      },
      rotation: turned(blend),
    };
  }

  /**
   * Replace just the right leg on the existing seated posture.
   */
  function prepareWithFoot(
    grounded: boolean,
  ): (
    held: IAutoMovieMotionHumanPosture,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieMotionHumanPosture {
    return (
      held: IAutoMovieMotionHumanPosture,
      placement: IAutoMovieMotionHumanFoot.IPlacement,
    ): IAutoMovieMotionHumanPosture => {
      const leg: IAutoMovieHumanLimbGoal = {
        point: placement.ankle,
        rotation: placement.rotation,
        bend,
        ...(grounded ? { planted: true, contact: heelOffset } : {}),
      };
      return {
        ...held,
        joints: { ...held.joints, rightToes: [0, 0, 0] },
        limbs: { ...held.limbs, rightLeg: leg },
      };
    };
  }
  const grounded: ReturnType<typeof prepareWithFoot> = prepareWithFoot(true);
  const swinging: ReturnType<typeof prepareWithFoot> = prepareWithFoot(false);

  // Check the realised fit at three angles of the shared rocker.
  for (const degrees of [0, pedal.travel / 2, pedal.travel]) {
    const resolved: IAutoMovieResolvedBones = placeBones(
      resolve(grounded(entry.posture, placed(degrees))).pose,
    );
    const actual: IAutoMovieMotionHumanFoot.ISocket[] = socketsOf(resolved);
    const untilted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      tilted(-degrees),
      AutoMovieEngineVector3.subtract(actual[1]!.point, pedal.pivot),
    );
    const onPlate: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(pedal.rotation),
      AutoMovieEngineVector3.subtract(
        untilted,
        AutoMovieEngineVector3.subtract(pedal.point, pedal.pivot),
      ),
    );
    if (
      Math.abs(onPlate.x) > pedal.width / 2 ||
      Math.abs(onPlate.z) > pedal.depth / 2 ||
      Math.abs(onPlate.y) > HUMAN_FOOT_BEARING ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(actual[0]!.point, heel),
      ) > HUMAN_FOOT_BEARING
    )
      refuse(
        "prop",
        params.prop,
        "move the bench so the right forefoot can meet the pedal with its heel grounded",
      );
  }

  // The approach and recovery share the same raised path in reverse.
  for (const ratio of [0.25, 0.5, 0.75]) {
    const target: IAutoMovieMotionHumanFoot.IPlacement = move(ratio);
    const resolved: IAutoMovieResolvedBones = placeBones(
      resolve(swinging(entry.posture, target)).pose,
    );
    const actual: IAutoMovieVector3 =
      resolved[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(actual, target.ankle),
      ) > HUMAN_FOOT_BEARING ||
      socketsOf(resolved).some(
        (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
          socket.point.y < floor - HUMAN_FOOT_BEARING,
      )
    )
      refuse(
        "prop",
        params.prop,
        "move the bench so the right foot can reach the pedal above the floor",
      );
  }

  const stroke: ReturnType<typeof pianoPedalStrokePrepareTravel> =
    pianoPedalStrokePrepareTravel(presses);
  return {
    end: duration,
    base: entry.base,
    channels: ["rightLeg"],
    contacts: [
      ...base.contacts,
      { ...support, start: 0, end: 0 },
      {
        ...support,
        kind: "pivot",
        region: "heelRight",
        start: first / duration,
        end: last / duration,
      },
      { ...support, start: 1, end: 1 },
    ],
    events: presses.flatMap(
      (
        press: IAutoMovieMotionHumanPianoPedal.IPress,
        i: number,
      ): IAutoMovieMotionEvent[] => [
        { name: `pedalDown${i + 1}`, time: press.time },
        { name: `pedalUp${i + 1}`, time: press.end },
      ],
    ),
    drives: [
      {
        prop: params.prop,
        articulation: "damperPedalHinge",
        start: first / duration,
        end: last / duration,
        travel: (t: number): number => stroke(t) * pedal.travel,
      },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: IAutoMovieMotionHumanPosture = base.posture(t);
      if (t <= 0 || t >= duration) return held;
      if (t < first) return swinging(held, move(t / first));
      if (t > last) return swinging(held, move((duration - t) / (duration - last)));
      return grounded(held, placed(stroke(t) * pedal.travel));
    },
  };
}

/**
 * Report a placement or clock the author can correct.
 */
function refuse(axis: string, value: RefuseValue, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: axis === "prop" ? "reach" : "parameter",
    axis,
    value,
    reason: "the right-foot damper action cannot be placed",
    fix,
  });
}

/**
 * The alternatives of `RefuseValue`'s site.
 */
type RefuseValue = string | number;
