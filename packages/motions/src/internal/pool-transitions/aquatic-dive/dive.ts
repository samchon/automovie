import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPosture, IAutoMovieVector3, AutoMovieHumanoidBone, IAutoMovieResolvedBones, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEntryFlight as IAquaticDiveEntryFlight } from "./IEntryFlight";
import { departure as aquaticDiveDeparture } from "./departure";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";

/**
 * One forward tucked dive and its first underwater recovery.
 */
export function dive(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const flight: IAquaticDiveEntryFlight = aquaticDiveDeparture(context, water, true);
  const open: IAutoMovieMotionHumanPosture = aquaticPosturePrepareKey(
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
  const hipsAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(context.body, ["hips"]);
  const enteredHips: IAutoMovieVector3 = flight.entryHips;
  const extremities: readonly AutoMovieHumanoidBone[] = [
    "head",
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ];
  const markers: IAutoMovieResolvedBones = aquaticPostureMarkers(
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
  const recover: ReturnType<typeof aquaticPostureBlend> =
    aquaticPostureBlend(context.body, flight.immersed, open);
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
      return aquaticPostureTranslate(
        shape,
        AutoMovieEngineVector3.add(
          shape.root,
          AutoMovieEngineVector3.subtract(point, current),
        ),
      );
    },
  };
}
