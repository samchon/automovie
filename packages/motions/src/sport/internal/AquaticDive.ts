import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyStood } from "../../internal/exercise-keys/exerciseKeyStood";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import { AquaticPosture } from "./AquaticPosture";

/*
 * Pool departure and springboard dive. Springboard flight phases follow PMID
 * 27762669, with provisional timings and take-off velocity.
 */
export namespace AquaticDive {
  /*
   * One forward tucked dive and its first underwater recovery.
   */
  export function dive(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const flight: IEntryFlight = departure(context, water, true);
    const open: IAutoMovieMotionHumanPosture = AquaticPosture.prepareKey(
      context.entry.posture,
    )(
      prepareExerciseKeyFrom(context.body)(
        { pitch: 116, neck: -7 },
        {
          shoulder: 165,
          raise: 12,
          elbow: 10,
          hip: 9,
          knee: 21,
          ankle: -25,
        },
      ),
      flight.immersed.root,
    );
    const hipsAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(context.body, ["hips"]);
    const enteredHips: IAutoMovieVector3 = flight.entryHips;
    const extremities: readonly AutoMovieHumanoidBone[] = [
      "head",
      "leftHand",
      "rightHand",
      "leftFoot",
      "rightFoot",
    ];
    const markers: IAutoMovieResolvedBones = AquaticPosture.markers(
      context.body,
      ["hips", ...extremities],
    )(open);
    const highest: number = Math.max(
      ...extremities.map(
        (name: AutoMovieHumanoidBone): number =>
          markers[AutoMovieEngineBoneIndex[name]]!.worldPosition.y,
      ),
    );
    const size: number = context.body.measure.stature;
    const depth: number = Math.min(
      enteredHips.y - size * 0.55,
      water -
        size * 0.08 -
        (highest - markers[AutoMovieEngineBoneIndex.hips]!.worldPosition.y),
    );
    const drop: number = enteredHips.y - depth;
    const speed: number = -flight.velocity.y;
    const immersion: number = Math.max(0.6, (2 * drop) / speed);
    const fall: number = (speed * immersion) / drop;
    const recover: ReturnType<typeof AquaticPosture.blend> =
      AquaticPosture.blend(context.body, flight.immersed, open);
    const end: number = flight.entry + immersion;
    return {
      end,
      events: [
        { name: "takeOff", time: flight.release },
        {
          name: "tuck",
          time: (flight.release + 0.43 * (flight.entry - flight.release)),
        },
        {
          name: "open",
          time: (flight.release + 0.68 * (flight.entry - flight.release)),
        },
        flight.event,
        { name: "relax", time: end },
      ],
      contacts: flight.contacts.map(
        (
          contact: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...contact,
          end: flight.release / end,
        }),
      ),
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        if (t < flight.entry) return flight.posture(t);
        const u: number = Math.min(1, (t - flight.entry) / immersion);
        const shape: IAutoMovieMotionHumanPosture = recover(u);
        const travel: number = immersion * (u - (u * u) / 2);
        // Shape changes about the hips as the water arrests the entry
        // velocity. Determine recovery depth from its highest turned marker.
        const point: IAutoMovieVector3 = {
          x: enteredHips.x + flight.velocity.x * travel,
          y: enteredHips.y - drop * (1 - (1 - u) ** fall),
          z: enteredHips.z + flight.velocity.z * travel,
        };
        const current: IAutoMovieVector3 =
          hipsAt(shape)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
        return AquaticPosture.translate(
          shape,
          AutoMovieEngineVector3.add(
            shape.root,
            AutoMovieEngineVector3.subtract(point, current),
          ),
        );
      },
    };
  }

  /*
   * Solve a ballistic entry at the actual leading hand height; dry legs retain
   * their entered ankle targets.
   */
  export function departure(
    context: AquaticPosture.Context,
    water: number,
    tuck: boolean,
  ): IEntryFlight {
    const { body, entry } = context;
    const original: IAutoMovieMotionHumanPosture = entry.posture;
    const release: number = tuck ? 0.52 : 0.48;
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(original);
    const exercise = prepareExerciseKeyFrom(body);
    const low: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        {
          pitch: 26,
          spine: [18, 0, 0],
        },
        { ...exerciseKeyStood(26, 65, 25), shoulder: -18, elbow: 15 },
      ),
      {
        ...original.root,
        y: original.root.y - body.measure.stature * 0.15,
      },
    );
    const launch: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        {
          pitch: tuck ? 22 : 43,
        },
        { shoulder: 145, raise: 8, elbow: 15, ankle: -10, knee: 10 },
      ),
    );
    const folded: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        {
          pitch: tuck ? 99 : 61,
          spine: [24, 0, 0],
        },
        {
          hip: tuck ? 88 : 14,
          knee: tuck ? 108 : 22,
          shoulder: tuck ? 42 : 165,
          raise: 10,
          elbow: tuck ? 106 : 10,
          ankle: -32,
        },
      ),
    );
    const final: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        {
          pitch: tuck ? 176 : 112,
          neck: -5,
        },
        { shoulder: 173, raise: 7, elbow: 5, ankle: -35, knee: 7 },
      ),
    );
    const speed: number = tuck ? 1.25 : 2.7;
    const forward: IAutoMovieVector3 = humanFrameForward(original.yaw);
    const floor: number =
      (entry.feet.left.ankle.y + entry.feet.right.ankle.y) / 2 -
      body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
    const flight: IAutoMovieMotionHumanFlight.IWaterEntryPrepared =
      AutoMovieMotionHumanFlight.prepareWaterEntry(context, {
        support: { kind: "ground", height: floor },
        water,
        release,
        takeoff: launch,
        shape: final,
        velocity: {
          x: forward.x * speed,
          y: tuck ? 2.15 : 1.45,
          z: forward.z * speed,
        },
        gravity: 9.81,
      });
    const airtime: number = flight.time - release;
    const hipsAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, ["hips"]);
    function floating(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture {
      const hips: IAutoMovieVector3 =
        hipsAt(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
      return AquaticPosture.translate(
        posture,
        AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineVector3.subtract(flight.hipsAt(t), hips),
        ),
      );
    }
    const crouch: ReturnType<typeof AquaticPosture.blend> =
      AquaticPosture.blend(body, original, low);
    const jump: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      low,
      launch,
    );
    const gather: ReturnType<typeof AquaticPosture.blend> =
      AquaticPosture.blend(body, launch, folded);
    const open: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      folded,
      final,
    );
    const leftGoal = prepareHumanLegGoal(body, "left");
    const rightGoal = prepareHumanLegGoal(body, "right");
    return {
      release,
      entry: flight.time,
      entryHips: flight.hips,
      event: flight.event,
      immersed: flight.posture,
      velocity: flight.velocity,
      contacts: flight.contacts,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        t = Math.max(0, t);
        if (t < release) {
          const u: number = t / release;
          const dry: IAutoMovieMotionHumanPosture =
            u < 0.65 ? crouch(u / 0.65) : jump((u - 0.65) / 0.35);
          return {
            ...dry,
            limbs: {
              leftLeg: leftGoal(dry, entry.feet.left, true),
              rightLeg: rightGoal(dry, entry.feet.right, true),
            },
          };
        }
        if (t >= flight.time) return flight.posture;
        const u: number = (t - release) / airtime;
        const airborne: IAutoMovieMotionHumanPosture =
          u < 0.43 ? gather(u / 0.43) : open((u - 0.43) / 0.57);
        return floating(airborne, t);
      },
    };
  }

  /*
   * A block or board departure with a resolved first surface crossing.
   */
  interface IEntryFlight {
    /*
     * Seconds spent on the board before release.
     */
    release: number;
    /*
     * Local second at which the leading hands reach the water.
     */
    entry: number;
    /* The hips at the entry event, world metres. */
    entryHips: IAutoMovieVector3;
    /* The entry event on the flight's own clock. */
    event: IAutoMovieMotionEvent;
    /*
     * Pose at the entry event.
     */
    immersed: IAutoMovieMotionHumanPosture;
    /*
     * World velocity of the hips at entry, metres per second.
     */
    velocity: IAutoMovieVector3;
    /*
     * Foot windows on the entered support.
     */
    contacts: readonly IAutoMovieMotionHumanContactWindow[];
    /*
     * Dry and airborne trajectory up to the entry event.
     */
    posture(t: number): IAutoMovieMotionHumanPosture;
  }
}
