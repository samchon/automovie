import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareEvaluation } from "../evaluator/prepareEvaluation";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import { preparePlantPreparedPosture } from "../prepared-track-sampling/preparePlantPreparedPosture";
import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";
import { prepareWritePreparedLimb } from "../prepared-track-sampling/prepareWritePreparedLimb";
import { humanBeneathPosed } from "../reference-frames/humanBeneathPosed";

/**
 * Bind the fixed steps around a single world-space arm. Only root, joint
 * and independent limb tracks reach this path. They carry no posture slots,
 * closed goals or pending limb targets across the two evaluation slices.
 * A repair changes curves only, so its window retains the terminal rule.
 */
export function preparePickUpTrials(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanPreparedPart,
  part: IAutoMovieMotionHumanPreparedPart,
  track: IAutoMovieMotionHumanPreparedLimb,
  end: number,
): { bind: Bind; probe: Bind } | undefined {
  const { body, entry } = context;
  const ordered: IAutoMovieMotionHumanPreparedTrack[] =
    orderHumanTracks([...base.tracks, ...part.tracks], []);
  const slot: number = ordered.indexOf(track);
  if (slot < 0 || slot !== ordered.lastIndexOf(track)) return undefined;
  const beneath: IAutoMovieMotionHumanPosture = humanBeneathPosed(
    entry.pose,
    entry.posture,
  );
  const terminal: number | undefined = end === Infinity ? undefined : end;
  function slice(
    tracks: IAutoMovieMotionHumanPreparedTrack[],
  ): ReturnType<typeof prepareEvaluation> {
    return prepareEvaluation(
      body,
      { ...part, tracks, end, interrupts: {} },
      false,
      terminal,
    );
  }
  const before: ReturnType<typeof slice> = slice(ordered.slice(0, slot));
  const after: ReturnType<typeof slice> | undefined =
    slot + 1 === ordered.length ? undefined : slice(ordered.slice(slot + 1));
  const active: ReturnType<typeof prepareReadsPreparedTrack> = prepareReadsPreparedTrack(
    track,
    terminal,
  );
  const plant: ReturnType<typeof preparePlantPreparedPosture> = preparePlantPreparedPosture(
    body,
  );
  const { chain, parent } = body.chains[track.limb]!;
  const joints: AutoMovieHumanoidBone[] = [
    chain.upper,
    chain.lower,
    chain.effector,
  ];
  const isolated: boolean = track.weight === undefined && track.mask === undefined &&
    body.projection.joints.values === body.projection.values &&
    ordered.slice(slot + 1).every((
      other: IAutoMovieMotionHumanPreparedTrack,
    ): boolean =>
      other.type === "joint" && !joints.includes(other.bone));
  const projected: AutoMovieHumanoidBone[] = joints.filter(
    (bone: AutoMovieHumanoidBone): boolean => !body.settled.includes(bone),
  );
  // The world arm replaces its three joints. Its only pose dependency is
  // the parent chain. Share that fixed prefix on this repair's finite grid.
  const ancestors: AutoMovieHumanoidBone[] = [];
  if (isolated)
    for (let bone: AutoMovieHumanoidBone | null | undefined = parent;
      bone !== null &&
        bone !== undefined; bone =
        body.bones[AutoMovieCoreBoneIndex[bone]]!.parent)
      ancestors.push(bone);
  const prefixes: Map<number | "-0", IAutoMovieMotionHumanPosture> = new Map();
  function prefix(time: number): IAutoMovieMotionHumanPosture {
    const key: number | "-0" = Object.is(time, -0) ? "-0" : time;
    const prior: IAutoMovieMotionHumanPosture | undefined = prefixes.get(key);
    if (prior !== undefined) return prior;
    const pose: IAutoMovieMotionHumanPosture = before(
      time,
      [],
      undefined,
      beneath,
    ).posture;
    const kept: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of ancestors) {
      const tuple: readonly [number, number, number] | undefined = pose.joints[bone];
      if (tuple !== undefined) kept[bone] = tuple;
    }
    const result: IAutoMovieMotionHumanPosture = { ...pose, joints: kept };
    prefixes.set(key, result);
    return result;
  }
  function bind(trial: IAutoMovieMotionHumanPreparedLimb): Read {
    const write: ReturnType<typeof prepareWritePreparedLimb> = prepareWritePreparedLimb(
      body,
      trial,
    );
    return (time: number, armOnly: boolean = false): ReturnType<Read> => {
      if (armOnly && isolated && active(time, undefined)) {
        const base: IAutoMovieMotionHumanPosture = prefix(time);
        const value: IAutoMovieMotionHumanPosture = {
          ...base,
          joints: { ...base.joints },
        };
        write(time, [], value);
        // The ordinary plain projection has no closed goals to replant.
        for (const bone of projected) {
          const [flexion, abduction, twist] = value.joints[bone]!;
          const kept: IAutoMovieJointPose = body.projection.joints({
            bone,
            flexion,
            abduction,
            twist,
          });
          value.joints[bone] =
            [kept.flexion ?? 0, kept.abduction ?? 0, kept.twist ?? 0];
        }
        return { success: true, value };
      }
      // The evaluator allocates a fresh joint table for every time read.
      const initial: IAutoMovieMotionHumanPosture = before(
        time,
        [],
        undefined,
        beneath,
      ).posture;
      if (active(time, undefined)) write(time, [], initial);
      const final: IAutoMovieMotionHumanPosture =
        after === undefined
          ? initial
          : after(time, [], undefined, initial).posture;
      return { success: true, value: plant(final, [], true).posture };
    };
  }
  // The derivative loop applies all active constraints to the very same
  // private probe. Their overlapping windows consume its poses read-only.
  let last: IAutoMovieMotionHumanPreparedLimb | undefined;
  let cached: Read | undefined;
  function probe(trial: IAutoMovieMotionHumanPreparedLimb): Read {
    if (last === trial && cached !== undefined) return cached;
    const read: Read = bind(trial);
    const samples: Map<number | "-0", ReturnType<Read>> = new Map();
    const arms: Map<number | "-0", ReturnType<Read>> = new Map();
    last = trial;
    cached = (time: number, armOnly: boolean = false): ReturnType<Read> => {
      const key: number | "-0" = Object.is(time, -0) ? "-0" : time;
      const previous: ReturnType<Read> | undefined = samples.get(key) ??
        (armOnly ? arms.get(key) : undefined);
      if (previous !== undefined) return previous;
      const sample: ReturnType<Read> = read(time, armOnly);
      (armOnly ? arms : samples).set(key, sample);
      return sample;
    };
    return cached;
  }
  return { bind, probe };
}
type Read = (
  time: number,
  armOnly?: boolean,
) => { success: true; value: IAutoMovieMotionHumanPosture };

type Bind = (trial: IAutoMovieMotionHumanPreparedLimb) => Read;
