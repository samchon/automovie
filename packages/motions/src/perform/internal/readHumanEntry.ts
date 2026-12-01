import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMoviePoseRig,
  IAutoMoviePoseState,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBaseAfter } from "../../law/internal/readHumanBaseAfter";
import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { humanRig } from "../../posture/internal/humanRig";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanSegmentClock } from "./HumanSegmentClock";
import { composeHumanSegment } from "./composeHumanSegment";
import { continueHumanFrame } from "./prepareHumanInertialization";
import { preparePosedHumanFrame, prepareReadHumanFrame } from "./readHumanFrame";
import { prepareReadHumanSupports } from "./readHumanSupports";

/*
 * The state an action enters from at a film second: the pose its performer
 * shows there, with the one-sided rates of the motion it leaves, and the
 * posture a following action carries, its goals included, without the native
 * breath, which is evaluated on the film clock when the pose is shown.
 *
 * Its rates are read on the leaving action's fits continued from the entry's
 * (`continueHumanFrame`) to the tolerance the cut's inertialization asks over
 * `blend`, the reading the cut's offset takes too; a body with no previous
 * action, or one entered over it, reads its samples as shown.
 */
export function prepareReadHumanEntry(
  person: IAutoMovieMotionHumanSegment.IPerson,
  previous: IAutoMovieMotionHumanSegment | undefined,
): (
  t: number,
  blend?: number,
) => IAutoMovieMotionHumanEntryState {
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const step: number = HumanSegmentClock.STEP;
  const rig: IAutoMoviePoseRig = humanRig(body);
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  const supportsAt: ReturnType<typeof prepareReadHumanSupports> =
    prepareReadHumanSupports(previous);
  const holdsAt: ReturnType<typeof prepareHeld> = prepareHeld(person.holds);
  const left: ReturnType<typeof prepareFoot> = prepareFoot("left", step);
  const right: ReturnType<typeof prepareFoot> = prepareFoot("right", step);
  if (previous === undefined) {
    const pose: IAutoMoviePose = resolveHumanPosture(body, person.initial).pose;
    const feet: IAutoMovieResolvedBones = poseBones(
      body,
      pose,
      HUMAN_BONES_FEET,
    );
    const bones: readonly IAutoMovieResolvedBones[] = [feet, feet, feet];
    return (t: number): IAutoMovieMotionHumanEntryState => {
      const state: IAutoMoviePoseState =
        AutoMovieEngineMotionSampling.samplePoseVelocity(
          (): IAutoMoviePose => pose,
          t,
          step,
          "before",
          rig,
        );
      const supports: IAutoMovieMotionHumanEntryState.ISupport[] =
        supportsAt(t);
      return {
        seconds: t,
        pose: state.pose,
        velocity: state.velocity,
        acceleration: AutoMovieEngineVector3.create(),
        posture: person.initial,
        feet: {
          left: left(feet, bones, supports),
          right: right(feet, bones, supports),
        },
        supports,
        base: { kind: "standing" },
        ...holdsAt(t),
      };
    };
  }
  const frame: ReturnType<typeof prepareReadHumanFrame> = prepareReadHumanFrame(
    {
      performer: person.performer,
      initial: person.initial,
      ready: person.ready,
      // The action left is read past its own end, as it goes on there.
      segments: [{ ...previous, end: Infinity }],
    },
  );
  const postureAt: ReturnType<typeof prepareEntryPosture> =
    prepareEntryPosture(person, previous);
  const base: ReturnType<typeof prepareHumanBaseAfter> = prepareHumanBaseAfter({
    declared: previous.motion.ends,
  });
  const { start }: IAutoMovieMotionHumanSegment = previous;
  const { duration } = previous.motion;
  const from: Omit<
    NonNullable<IAutoMovieMotionHumanEntryState["from"]>,
    "share"
  > = {
    name: previous.name,
    family: previous.motion.family ?? previous.name,
    params: previous.params,
    motion: previous.motion,
    start,
  };
  const entered: IAutoMovieMotionHumanBase = previous.context.entry.base;
  return (t: number, blend?: number): IAutoMovieMotionHumanEntryState => {
    const read: continueHumanFrame.IContinued =
      blend === undefined
        ? shown(frame, t, step, rig)
        : continueHumanFrame(
            (
              time: number,
              near?: IAutoMovieMotionHumanComposed.INear,
            ): IAutoMovieMotionHumanComposed.IShown => {
              const { posture, fits } = frame(time, undefined, near);
              return { posture, fits: fits! };
            },
            posed,
            t,
            "before",
            rig,
            blend,
          );
    const { state, samples }: continueHumanFrame.IContinued = read;
    const instant: IAutoMovieResolvedBones = poseBones(
      body,
      state.pose,
      HUMAN_BONES_FEET,
    );
    const feet: readonly IAutoMovieResolvedBones[] = samples.map(
      (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
        pose === state.pose ? instant : poseBones(body, pose, HUMAN_BONES_FEET),
    );
    const supports: IAutoMovieMotionHumanEntryState.ISupport[] = supportsAt(t);
    const share: number = (t - start) / duration;
    return {
      seconds: t,
      pose: state.pose,
      velocity: state.velocity,
      acceleration: second(
        samples.map(
          (pose: IAutoMoviePose): IAutoMovieVector3 => pose.root!.translation,
        ),
        step,
      ),
      posture: postureAt(t) ?? read.posture,
      feet: {
        left: left(instant, feet, supports),
        right: right(instant, feet, supports),
      },
      supports,
      base: base({ entered, supports, share }),
      ...holdsAt(t),
      from: { ...from, share: Math.min(1, Math.max(0, share)) },
    };
  };
}

/*
 * The state a body leaves an action in, read from its poses as shown, each
 * sample read once, with the overlays that end at the second handing their
 * channels on there.
 */
function shown(
  frame: ReturnType<typeof prepareReadHumanFrame>,
  time: number,
  step: number,
  rig: IAutoMoviePoseRig,
): continueHumanFrame.IContinued {
  const instant: ReturnType<typeof frame> = frame(
    time,
    undefined,
    undefined,
    time,
  );
  const samples: continueHumanFrame.Samples = [
    instant.pose,
    frame(time - step, undefined, undefined, time).pose,
    frame(time - 2 * step, undefined, undefined, time).pose,
  ];
  return {
    state: AutoMovieEngineMotionSampling.samplePoseVelocity(
      (t: number): IAutoMoviePose =>
        t === time ? samples[0] : t === time - step ? samples[1] : samples[2],
      time,
      step,
      "before",
      rig,
    ),
    samples,
    posture: instant.posture,
  };
}

/*
 * The posture an action goes on with, its goals included, under the person's
 * layers but the breath; none for an action without a posture of its own.
 */
function prepareEntryPosture(
  person: IAutoMovieMotionHumanSegment.IPerson,
  previous: IAutoMovieMotionHumanSegment,
): (t: number) => IAutoMovieMotionHumanPosture | undefined {
  const track: IAutoMovieMotionHumanPreparedPosture | undefined =
    previous.motion.tracks.find(
      (
        each: IAutoMovieMotionHumanPreparedTrack,
      ): each is IAutoMovieMotionHumanPreparedPosture =>
        each.type === "posture",
    );
  if (track === undefined) return (): undefined => undefined;
  const { start }: IAutoMovieMotionHumanSegment = previous;
  const { duration } = previous.motion;
  const layers: readonly IAutoMovieMotionHumanSegment.ILayered[] =
    person.layers.filter(
      ({ layer }: IAutoMovieMotionHumanSegment.ILayered): boolean =>
        layer.name !== BREATH,
    );
  if (layers.length === 0)
    return (t: number): IAutoMovieMotionHumanPosture =>
      track.read(Math.min(duration, Math.max(0, t - start)));
  const bare: composeHumanSegment.ISegment = { ...previous, stops: [] };
  const layered: IAutoMovieMotionHumanComposed = composeHumanSegment(
    {
      performer: person.performer,
      segments: [bare],
      overlays: [],
      holds: [],
      layers: [...layers],
    },
    bare,
  );
  return (t: number): IAutoMovieMotionHumanPosture => {
    const { posture }: IAutoMovieMotionHumanComposed.IShown = layered.leaf(t);
    const read: IAutoMovieMotionHumanPosture = track.read(
      Math.min(duration, Math.max(0, t - start)),
    );
    return {
      ...posture,
      limbs: read.limbs,
      ...(read.digits === undefined ? {} : { digits: read.digits }),
    };
  };
}

/*
 * The props in each hand at a second, with the uses they were taken for.
 */
function prepareHeld(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
): (t: number) => Pick<IAutoMovieMotionHumanEntryState, "holds" | "uses"> {
  return (
    t: number,
  ): Pick<IAutoMovieMotionHumanEntryState, "holds" | "uses"> => {
    const taken: Partial<Record<AutoMovieHumanSide, string>> = {};
    const uses: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanGraspUse.IUse>
    > = {};
    for (const hold of holds) {
      if (t < hold.from || hold.until <= t) continue;
      taken[hold.side] = hold.prop;
      if (hold.use !== undefined) uses[hold.side] = hold.use;
    }
    return { holds: taken, uses };
  };
}

/*
 * One foot's place on the pose shown, and its one-sided rates over three
 * frames, newest first.
 */
function prepareFoot(
  side: AutoMovieHumanSide,
  step: number,
): (
  shown: IAutoMovieResolvedBones,
  frames: readonly IAutoMovieResolvedBones[],
  supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
) => IAutoMovieMotionHumanEntryState.IFoot {
  const part: "leftFoot" | "rightFoot" = `${side}Foot`;
  const index: number = AutoMovieEngineBoneIndex[part];
  return (
    shown: IAutoMovieResolvedBones,
    frames: readonly IAutoMovieResolvedBones[],
    supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
  ): IAutoMovieMotionHumanEntryState.IFoot => {
    const here: IAutoMovieResolvedBone = shown[index]!;
    const bones: readonly IAutoMovieResolvedBone[] = frames.map(
      (frame: IAutoMovieResolvedBones): IAutoMovieResolvedBone =>
        frame[index]!,
    );
    const places: readonly IAutoMovieVector3[] = bones.map(
      (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => bone.worldPosition,
    );
    const turns: readonly IAutoMovieVector3[] = bones.map(
      (bone: IAutoMovieResolvedBone): IAutoMovieVector3 =>
        AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            AutoMovieEngineQuaternion.inverse(bones[0]!.worldRotation),
          ),
        ),
    );
    return {
      ankle: here.worldPosition,
      rotation: here.worldRotation,
      planted: supports.some(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === part &&
          (support.kind === "plant" || support.kind === "pivot"),
      ),
      velocity: first(places, step),
      acceleration: second(places, step),
      spin: first(turns, step),
    };
  };
}

/*
 * The one-sided first difference of three samples, newest first.
 */
function first(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function rate(axis: "x" | "y" | "z"): number {
    return (
      (3 * samples[0]![axis] - 4 * samples[1]![axis] + samples[2]![axis]) /
      (2 * step)
    );
  }
  return { x: rate("x"), y: rate("y"), z: rate("z") };
}

/*
 * The one-sided second difference of three samples, newest first.
 */
function second(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function bend(axis: "x" | "y" | "z"): number {
    return (
      (samples[0]![axis] - 2 * samples[1]![axis] + samples[2]![axis]) /
      (step * step)
    );
  }
  return { x: bend("x"), y: bend("y"), z: bend("z") };
}

/*
 * The native breath's layer, which an entry's posture leaves out.
 */
const BREATH: string = "breath";
