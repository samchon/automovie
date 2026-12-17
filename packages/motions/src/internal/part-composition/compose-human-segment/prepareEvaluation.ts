import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IStep } from "../../evaluator/IStep";
import { prepareEvaluation as prepareTracks } from "../../evaluator/prepareEvaluation";
import { readsOwnFrame } from "../../human-performance-reading/readsOwnFrame";
import { prepareExternalHumanFrame } from "../../reference-frames/prepareExternalHumanFrame";
import { prepareFirstHumanBinding } from "../../reference-frames/prepareFirstHumanBinding";
import { prepareLiveHumanFrame } from "../../reference-frames/prepareLiveHumanFrame";
import type { Evaluate } from "./Evaluate";
import type { IEvaluationSource } from "./IEvaluationSource";
import type { IInput } from "./IInput";
import { NO_FRAMES } from "./NO_FRAMES";
import { continued } from "./continued";
import { poseInput } from "./poseInput";
import { prepareLiveInputs } from "./prepareLiveInputs";

/**
 * The evaluation of an action's motion with overlays written over it. A live
 * frame of the body itself is read on what the tracks that read no such frame
 * make of it, so it forms no cycle.
 *
 * These tracks use only the transform at their requested second. Sampling a
 * frame's rates reads neighboring seconds across a custody change: a hand
 * reaching a driven prop near its stop would also read the later frame that
 * depends on that very hand.
 */
export function prepareEvaluation(
  { subject, context, still }: IEvaluationSource,
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  beneath: IAutoMovieMotionHumanPosture | undefined,
): Evaluate {
  const used: Set<number> = new Set();
  for (const track of motion.tracks)
    if (
      track.type !== "prop" &&
      track.source !== undefined &&
      track.source >= 0
    )
      used.add(track.source);
  const whole: ReturnType<typeof prepareTracks> = prepareTracks(
    body,
    motion,
    still,
  );
  if (used.size === 0)
    return (t, channels, near): ReturnType<Evaluate> =>
      whole(t, NO_FRAMES, channels, beneath, fits(near));
  const inputs: IInput[] = [];
  for (const slot of used) {
    const { target, delay }: IAutoMovieMotionHumanPreparedInput = motion.inputs[slot]!;
    const own: boolean = readsOwnFrame(target, subject);
    if (!own) {
      const frame: ReturnType<typeof prepareExternalHumanFrame> =
        prepareExternalHumanFrame(context, target, delay);
      inputs[slot] = {
        own,
        sample: (t: number): IAutoMovieMotionFrameSample =>
          poseInput(frame.pose(t)),
      };
      continue;
    }
    const frame: ReturnType<typeof prepareLiveHumanFrame> =
      prepareLiveHumanFrame(context, target, delay);
    inputs[slot] = {
      own,
      sample: (
        t: number,
        before?: (time: number) => IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionFrameSample =>
        poseInput(frame.pose(before!, t)),
    };
  }
  const batch: ReturnType<typeof prepareLiveInputs> = prepareLiveInputs(
    context,
    motion.inputs,
    used,
  );
  const hasSelf: boolean = inputs.some(({ own }: IInput): boolean => own);
  const free: ReturnType<typeof prepareTracks> =
    hasSelf
      ? prepareTracks(
          body,
          {
            ...motion,
            tracks: motion.tracks.filter(
              (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
                track.source === undefined || inputs[track.source]?.own !== true,
            ),
          },
          still,
        )
      : whole;
  const { offset: start } = context;
  return (
    t: number,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    near: IAutoMovieMotionHumanComposed.INear | undefined,
  ): ReturnType<Evaluate> => {
    const actionTime: number = t - start;
    const frames: (IAutoMovieMotionFrameSample | undefined)[] = [];
    function resolve(selected: readonly IStep[]): typeof frames {
      const slots: Set<number> = new Set();
      for (const { source } of selected)
        if (source !== undefined && source >= 0 && frames[source] === undefined)
          slots.add(source);
      batch(start + actionTime, slots, frames);
      for (const slot of slots) {
        const input: IInput = inputs[slot]!;
        if (!input.own && frames[slot] === undefined)
          frames[slot] = input.sample(actionTime);
      }
      if (hasSelf)
        for (const slot of slots) {
          const input: IInput = inputs[slot]!;
          if (input.own) frames[slot] = input.sample(actionTime, before);
        }
      return frames;
    }
    // Live selectors all ask for the same displayed instant. Resolve their
    // common posture once, including the inputs of its own selected tracks.
    const localTime: number = start + actionTime - start;
    const shared: (() => IAutoMovieMotionHumanPosture) | undefined = hasSelf
      ? prepareFirstHumanBinding(
          (): IAutoMovieMotionHumanPosture => free(start + localTime, resolve, undefined, beneath).posture,
        )
      : undefined;
    function before(local: number): IAutoMovieMotionHumanPosture {
      return local === localTime
        ? shared!()
        : free(start + local, resolve, undefined, beneath).posture;
    }
    return whole(t, resolve, channels, beneath, fits(near));
  };
}

function fits(
  near: IAutoMovieMotionHumanComposed.INear | undefined,
): Parameters<ReturnType<typeof prepareTracks>>[4] {
  return near?.fits.leaf.map(
    (
      seeds: IAutoMovieMotionHumanComposed.Seeds | undefined,
    ): IAutoMovieMotionHumanResolveHumanPosture.INear =>
      continued(seeds, near.tolerance),
  );
}
