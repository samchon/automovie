import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMovieMotionHumanFlight } from "@automovie/interface";
import { AutoMovieMotionHumanFlight } from "../../../authoring/AutoMovieMotionHumanFlight";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../prepareLiveHumanLegGoal";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyStood } from "../../exercise-keys/exerciseKeyStood";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEntryFlight as IAquaticDiveEntryFlight } from "./IEntryFlight";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";

/**
 * Solve a ballistic entry at the actual leading hand height; dry legs retain
 * their entered ankle targets.
 */
export function departure(
  context: AquaticPostureContext,
  water: number,
  tuck: boolean,
): IAquaticDiveEntryFlight {
  const { body, entry } = context;
  const original: IAutoMovieMotionHumanPosture = entry.posture;
  const release: number = tuck ? 0.52 : 0.48;
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(original);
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
  const hipsAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["hips"]);
  function floating(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture {
    const hips: IAutoMovieVector3 =
      hipsAt(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    return aquaticPostureTranslate(
      posture,
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineVector3.subtract(flight.hipsAt(t), hips),
      ),
    );
  }
  const crouch: ReturnType<typeof aquaticPostureBlend> =
    aquaticPostureBlend(body, original, low);
  const jump: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    low,
    launch,
  );
  const gather: ReturnType<typeof aquaticPostureBlend> =
    aquaticPostureBlend(body, launch, folded);
  const open: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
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
