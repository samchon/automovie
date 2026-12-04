import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareExternalHumanFrame,
} from "../../internal/reference-frames/prepareExternalHumanFrame";
import { prepareLiveHumanFrame } from "../../authoring/internal/prepareLiveHumanFrame";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { humanChannelClaims } from "../../internal/action-channels/humanChannelClaims";
import { humanChannelCovers } from "../../internal/action-channels/humanChannelCovers";
import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import { findHumanContactLimb } from "../../internal/action-preparation/findHumanContactLimb";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { orderHumanTracks } from "../../internal/part-composition/orderHumanTracks";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { rankHumanTrack } from "../../internal/part-composition/rankHumanTrack";
import { retimeHumanPart } from "../../internal/prepared-motion-travel/retimeHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_POSTURE_LIMBS } from "../../internal/body-kinematics/HUMAN_POSTURE_LIMBS";
import { humanLimbChain } from "../../internal/limb-chain-placement/humanLimbChain";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import { prepareBlendHumanJoint } from "../../internal/joint-interpolation/prepareBlendHumanJoint";
import { prepareHumanLimbReference } from "../../internal/mobility-aids/crutches/prepareHumanLimbReference";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareRefitHumanPosture } from "../../posture/internal/prepareRefitHumanPosture";
import { AutoMovieMotionHumanEvaluator } from "../AutoMovieMotionHumanEvaluator";
import { HumanSegmentClock } from "./HumanSegmentClock";
import type { IPreparedPostureClosed } from "../../internal/prepared-track-sampling/IPreparedPostureClosed";
import { humanCarriedGoal } from "../../internal/assisted-transitions/humanCarriedGoal";
import { humanMotionDrives } from "../../internal/held-stroke/humanMotionDrives";
import { prepareBearPreparedToes } from "../../internal/stair-contact/prepareBearPreparedToes";
import { prepareBearingFootPlants } from "../../internal/group-contact/prepareBearingFootPlants";
import { prepareHumanCarry } from "./prepareHumanCarry";
import { prepareHumanLaunchBeneath } from "../../internal/prop-flight/prepareHumanLaunchBeneath";
import { prepareLayPreparedPosture } from "./prepareLayPreparedPosture";
import { preparePlantPreparedPosture } from "../../internal/prepared-track-sampling/preparePlantPreparedPosture";
import { preparePosedHumanFrame } from "../../internal/frame-composition/preparePosedHumanFrame";
import { prepareReadsPreparedTrack } from "../../internal/prepared-track-sampling/prepareReadsPreparedTrack";
import { prepareWritePreparedJoint } from "../../internal/prepared-track-sampling/prepareWritePreparedJoint";
import { readsOwnFrame } from "../../internal/human-performance-reading/readsOwnFrame";

/*
 * A placed action as its film span shows it. Its own tracks and the person's
 * layers are the one motion the evaluator reads; the overlays that run are
 * written over it and faded joint by joint, the hands that carry a prop keep
 * their place in its moving frame, a stopped limb holds its contact, the
 * difference of the cut into it decays, and the clamp and the planted limbs
 * come last, so no later step moves a plant.
 *
 * Ported from ozz-animation `744eb9d`,
 * `include/ozz/animation/runtime/blending_job.h`: layers in order, each with
 * its weight and its joint mask, additive layers over the others.
 */
export function composeHumanSegment(
  person: composeHumanSegment.IPerson,
  segment: composeHumanSegment.ISegment,
): IAutoMovieMotionHumanComposed {
  const end: number =
    person.segments.find(
      (other: composeHumanSegment.ISegment): boolean =>
        other.index === segment.index + 1,
    )?.entryTime ?? Infinity;
  const { body } = person.performer;
  const base: IAutoMovieMotionHumanPreparedPart = placed(segment);
  const layers: readonly IAutoMovieMotionHumanPreparedPart[] =
    person.layers.map(({ part }): IAutoMovieMotionHumanPreparedPart => part);
  const motion: IAutoMovieMotionHumanPrepared = joinedMotion(
    [base, ...layers],
    end,
  );
  const overlays: IPlacedOverlay[] = [];
  for (const overlay of person.overlays) {
    if (!(overlay.entryTime < end && overlay.end >= segment.entryTime))
      continue;
    overlays.push({
      overlay,
      part: placed(overlay),
      runs: prepareRunning(overlay),
      drives: sidedDrives(overlay),
      entered: overlay.motion.tracks.flatMap(
        (track: IAutoMovieMotionHumanPreparedTrack): readonly AutoMovieMotionHumanChannel[] =>
          track.type === "posture" ? (track.enteredChannels ?? []) : [],
      ),
    });
  }
  const source: IDisplaySource = {
    person,
    segment,
    base,
    layers,
    motion,
    overlays,
    borne: prepareHumanCarry(person.holds, segment),
    beneath: prepareHumanLaunchBeneath(segment),
  };
  const pieces: readonly IPiece[] = limited(body, segment).map(
    ({ time, body: narrowed }: ILimited): IPiece => ({
      time,
      ...prepareDisplay(source, narrowed),
    }),
  );
  const times: readonly number[] = pieces.map(
    ({ time }: IPiece): number => time,
  );
  const timeAt = (index: number): number => times[index]!;
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(times.length, timeAt);
  function piece(t: number): IPiece {
    return pieces[
      Math.max(
        0,
        after(Math.min(segment.motion.end, Math.max(0, t - segment.offset))) -
          1,
      )
    ]!;
  }
  return {
    motion,
    read: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      near?: IAutoMovieMotionHumanComposed.INear,
      entering?: number,
    ): IAutoMovieMotionHumanComposed.IShown =>
      piece(t).read(t, channels, near, entering),
    representative: prepareRepresentative(person, segment, motion),
    own: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture => piece(t).own(t, channels),
    leaf: (
      t: number,
      near?: IAutoMovieMotionHumanComposed.INear,
    ): IAutoMovieMotionHumanComposed.IShown => piece(t).leaf(t, near),
  };
}

export namespace composeHumanSegment {
  /* A placed action before it is composed. */
  export type ISegment = Omit<IAutoMovieMotionHumanSegment, "composed">;

  /* What a composition reads of a person. */
  export interface IPerson
    extends Pick<
      IAutoMovieMotionHumanSegment.IPerson,
      "performer" | "overlays" | "holds" | "layers"
    > {
    /* The placed actions. */
    segments: readonly ISegment[];
  }
}

/*
 * The action's and the layers' motion with the overlays used written over it.
 */
function joinedMotion(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  end: number,
): IAutoMovieMotionHumanPrepared {
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(parts);
  return {
    ...joined,
    end: end,
    interrupts: {},
    tracks: orderHumanTracks(joined.tracks, joined.inputs),
  };
}

/*
 * An action's tracks and inputs on film seconds, its inputs and postures named
 * apart from every other action's. Tracks that run to its end hold there.
 */
function placed(
  segment: composeHumanSegment.ISegment,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = segment.offset + segment.motion.end;
  function name(input: string): string {
    return `${segment.entry}:${input}`;
  }
  return prepareHumanPart({
    inputs: segment.motion.inputs.map(
      (
        input: IAutoMovieMotionHumanPreparedInput,
      ): IAutoMovieMotionHumanPreparedInput => ({
        ...input,
        name: name(input.name),
      }),
    ),
    tracks: retimeHumanPart(
      prepareHumanPart({ tracks: segment.motion.tracks }),
      {
        offset: segment.offset,
        scale: 1,
        sourceEnd: segment.motion.end,
        targetEnd: segment.motion.end,
      },
    ).tracks.map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack => ({
        ...track,
        ...("input" in track && track.input !== undefined
          ? { input: name(track.input) }
          : {}),
        ...(track.type === "posture" ? { name: name(track.name) } : {}),
        ...(track.type === "goals" ? { of: name(track.of) } : {}),
        end: track.end >= end - 1e-9 ? Infinity : track.end,
      }),
    ),
  });
}

/*
 * The bodies an action is fitted on, by the action second each starts at: its
 * own, and while joint limits cover a second the body whose rig carries those
 * ranges, so every fit and the clamp honour them while they fit. Limits that
 * overlap intersect.
 */
function limited(
  body: IAutoMovieMotionHumanBody,
  segment: composeHumanSegment.ISegment,
): readonly ILimited[] {
  const { limits }: IAutoMovieMotionHumanPrepared = segment.motion;
  return [
    0,
    ...limits.flatMap(
      (limit: IAutoMovieMotionHumanAuthoring.ILimit): number[] => [
        limit.start,
        // A limit that runs to the action's end holds there.
        limit.end >= segment.motion.end ? Infinity : limit.end,
      ],
    ),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        time !== Infinity && (i === 0 || time !== all[i - 1]),
    )
    .map((time: number): ILimited => {
      const joints: Partial<
        Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>
      > = {};
      for (const limit of limits) {
        if (
          time < limit.start ||
          (limit.end <= time && limit.end < segment.motion.end)
        )
          continue;
        for (const [bone, joint] of Object.entries(limit.joints) as [
          AutoMovieHumanoidBone,
          IAutoMovieMotionHumanLimits.IJoint,
        ][]) {
          const was: IAutoMovieMotionHumanLimits.IJoint | undefined =
            joints[bone];
          joints[bone] =
            was === undefined
              ? joint
              : {
                  flexion: both(was.flexion, joint.flexion),
                  abduction: both(was.abduction, joint.abduction),
                  twist: both(was.twist, joint.twist),
                };
        }
      }
      return { time, body: AutoMovieMotionHumanBody.narrow(body, joints) };
    });
}

/*
 * Two ranges of one axis at once: their intersection.
 */
function both(
  a: IAutoMovieMotionHumanLimits.IRange,
  b: IAutoMovieMotionHumanLimits.IRange,
): IAutoMovieMotionHumanLimits.IRange {
  return {
    minimum: Math.max(a.minimum, b.minimum),
    maximum: Math.min(a.maximum, b.maximum),
  };
}

/*
 * The display of an action on one body.
 */
function prepareDisplay(
  {
    person,
    segment,
    base,
    layers,
    motion,
    overlays: placedOverlays,
    borne,
    beneath,
  }: IDisplaySource,
  body: IAutoMovieMotionHumanBody,
): Pick<IAutoMovieMotionHumanComposed, "read" | "leaf" | "own"> {
  const overlays: readonly IDisplayOverlay[] = placedOverlays.map(
    (prior: IPlacedOverlay): IDisplayOverlay => ({
      ...prior,
      build: prepareOverlay(person, body, prior),
    }),
  );
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body, { ownedPairJoints: true });
  const { single }: ReturnType<typeof prepareRefitHumanPosture> = refit;
  const admitCarry: CarryAdmission = prepareCarryAdmission(body);
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  const evaluate: Evaluate = prepareEvaluation(
    person,
    segment,
    body,
    motion,
    beneath,
  );
  const display: IDisplay = {
    person,
    segment,
    body,
    base,
    layers,
    end: motion.end,
    overlays,
    single,
    admitCarry,
    evaluate,
    posed,
    beneath,
  };
  const build: Build =
    prepareIndependentBuild(display) ?? prepareBuild(display, 0, []);
  const slots: number = base.tracks.reduce(
    (count, track): number => count + Number(track.type === "posture"),
    0,
  );
  const bear: ReturnType<typeof prepareBearPreparedToes> =
    prepareBearPreparedToes(body);
  const plant: ReturnType<typeof preparePlantPreparedPosture> =
    preparePlantPreparedPosture(body, refit);
  const unladen: boolean =
    overlays.length === 0 &&
    person.holds.length === 0 &&
    segment.stops.length === 0;
  const write: ReturnType<typeof preparePlaced> = preparePlaced(segment, body);
  const { transition }: composeHumanSegment.ISegment = segment;
  const offset: IAutoMovieMotionHumanSegment.ITransition["offset"] =
    transition?.kind === "redirect" ? undefined : transition?.offset;
  const readFootPlant: ReturnType<typeof prepareBearingFootPlants> =
    offset === undefined
      ? undefined
      : prepareBearingFootPlants(body, segment.motion, segment.offset);

  // The pose under the overlays and the carried holds, its open contacts
  // placed.
  function laid(
    t: number,
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    entering: number | undefined,
  ): ILaid {
    const carried: readonly IAutoMovieMotionHumanSegment.IHeld[] = borne(t);
    const built: IBuilt = build(
      t,
      carried,
      near,
      entering,
      near === undefined ? segment.anchors?.(t) : undefined,
    );
    if (none(built.contacts)) return { ...built, carried, contact: undefined };
    const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = refit(
      posed(built.posture),
      built.contacts,
      near === undefined ? {} : continued(near.fits.contact, near.tolerance),
    );
    return {
      ...built,
      carried,
      posture: written(built.posture, fitted.pose),
      contact: fitted.seeds,
    };
  }
  return {
    own: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture => evaluate(t, channels, undefined).posture,
    leaf: (
      t: number,
      near?: IAutoMovieMotionHumanComposed.INear,
    ): IAutoMovieMotionHumanComposed.IShown => {
      const { posture, fits, contact }: ILaid = laid(t, near, undefined);
      return { posture, fits: { ...fits, contact } };
    },
    read: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      near?: IAutoMovieMotionHumanComposed.INear,
      entering?: number,
    ): IAutoMovieMotionHumanComposed.IShown => {
      const moved: boolean =
        offset !== undefined && t - transition!.cut < transition!.duration;
      // A read of the root alone, with nothing laid on the action, evaluates it
      // alone. A placed writer can replace the root on the completed pose.
      if (
        channels !== undefined &&
        channels.every(
          (channel: AutoMovieMotionHumanChannel): boolean => channel === "root",
        ) &&
        !moved &&
        unladen &&
        write === undefined
      ) {
        const { posture } = evaluate(t, channels, undefined);
        return { posture, fits: { leaf: [], carried: {} } };
      }
      const built: ILaid = laid(t, near, entering);
      const { carried, contacts } = built;
      let { posture } = built;

      // The fits of the goals displayed, which a later stage's limb is placed
      // at: never swept or refined afresh, so every reader of the second reads
      // one placement. A read that continues another second continues that.
      const own: readonly IPreparedPostureClosed[] = built.closed.filter(
        ({ slot }: IPreparedPostureClosed): boolean => slot < slots,
      );
      const shown: Partial<
        Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>
      > = {};
      for (const closed of built.closed) Object.assign(shown, closed.seeds);

      // A carried hand no overlay drives keeps its goal as a planted one, so
      // the transition's offset never moves what it holds.
      const extra: IAutoMovieMotionHumanPosture["limbs"] = { ...contacts };
      for (const held of carried) {
        if (
          held.carry === undefined ||
          overlays.some(
            ({ drives, runs }: IDisplayOverlay): boolean =>
              drives[held.side] && runs(t, entering),
          )
        )
          continue;
        extra[ARM[held.side]] = humanCarriedGoal(held.carry);
      }

      // A stopped weapon's limb holds its contact.
      const stops: Partial<
        Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>
      > = {};
      for (const stop of segment.stops) {
        if (t <= stop.time) continue;
        extra[stop.limb] = stop.goal;
        const fitted: IAutoMovieSeededChainFit = single[stop.limb](
          posed(posture),
          stop.goal,
          BOTH,
          undefined,
          near === undefined
            ? placedAt(shown, stop.limb)
            : continued(near.fits.stop, near.tolerance)[stop.limb],
        );
        stops[stop.limb] = fitted.seed;
        posture = written(posture, fitted.pose);
      }
      const plants: IAutoMovieMotionHumanPosture["limbs"] = {
        ...plantedOf(own),
        ...extra,
      };
      if (moved) {
        const before: IAutoMoviePose = posed(posture);
        if (readFootPlant !== undefined)
          for (const side of ["left", "right"] as const) {
            const limb = `${side}Leg` as const;
            if (
              plants[limb] !== undefined ||
              overlays.some(
                ({ overlay, runs }: IDisplayOverlay): boolean =>
                  overlay.channels.includes(limb) && runs(t, entering),
              )
            )
              continue;
            const goal: IAutoMovieHumanLimbGoal | undefined = readFootPlant(
              side,
              t,
              before,
              posture,
            );
            if (goal !== undefined) {
              extra[limb] = goal;
              plants[limb] = goal;
            }
          }
        // The offset pose is clamped first and the planted limbs placed last,
        // so no later step moves a plant.
        posture = plant(
          bear(
            plants,
            posture,
            written(
              posture,
              offset!(Math.max(0, t - transition!.cut), before),
            ),
          ),
          [],
          false,
        ).posture;
      }
      const from: Pick<IPreparedPostureClosed, "near"> =
        near === undefined
          ? {}
          : { near: continued(near.fits.planted, near.tolerance) };
      const whole: boolean = own.every(
        ({ weight }: IPreparedPostureClosed): boolean => weight === 1,
      );
      const added: boolean = !none(extra);
      const bare: boolean = own.every(
        (closed: IPreparedPostureClosed): boolean => closed.bare,
      );
      const last: ReturnType<typeof plant> = plant(
        posture,
        whole
          ? [
              {
                slot: 0,
                goals: {},
                plants,
                seeds: shown,
                bare,
                weight: 1,
                ...from,
              },
            ]
          : [
              ...own.map(
                (closed: IPreparedPostureClosed): IPreparedPostureClosed => ({
                  ...closed,
                  plants: omitted(closed.plants, extra),
                  ...from,
                }),
              ),
              {
                slot: 0,
                goals: {},
                plants: extra,
                seeds: shown,
                bare,
                weight: 1,
                ...from,
              },
            ],
        person.overlays.length === 0 &&
          carried.length === 0 &&
          !added &&
          !moved,
      );
      return {
        posture: write?.(t, last.posture) ?? last.posture,
        fits: {
          ...built.fits,
          contact: built.contact,
          stop: stops,
          planted: last.seeds,
        },
      };
    },
  };
}

/*
 * The pose with the overlays from one on written over it, each coming in or
 * going out blended joint by joint against the body without it, so neither end
 * steps.
 *
 * An overlapping fade can read both sides of each overlay's branch at the
 * same second. Each leaf takes the chosen tracks in their placement order.
 */
function prepareBuild(
  props: IDisplay,
  k: number,
  used: IDisplayOverlay[],
): Build {
  const current: IDisplayOverlay | undefined = props.overlays[k];
  if (current === undefined) return prepareLeaf(props, used);
  const { overlay }: IDisplayOverlay = current;
  const without: Build = prepareBuild(props, k + 1, used);
  // Overlays that never run together are never written over one another.
  if (
    used.some(
      ({ overlay: prior }): boolean =>
        prior.end < overlay.entryTime - OVERLAP_SLACK ||
        overlay.end < prior.entryTime - OVERLAP_SLACK,
    )
  )
    return without;
  // Leaves bind the chosen tracks during preparation, then release the path.
  used.push(current);
  const over: Build = prepareBuild(props, k + 1, used);
  used.pop();
  return current.build(over, without);
}

/*
 * Append joint writers in the same order as the joined evaluator. Prepare
 * each writer once. A fade still reads its original branches, carrying the
 * selected writers, fits and anchors through each read independently.
 */
function prepareIndependentBuild(props: IDisplay): Build | undefined {
  const tracks: readonly (readonly OverlayTrack[])[] | undefined =
    independentTracks(props);
  if (tracks === undefined) return undefined;
  let build: Build = prepareLeaf(props, []);
  for (let i: number = tracks.length - 1; i >= 0; --i) {
    const current: IDisplayOverlay = props.overlays[i]!;
    const next: Build = build;
    const write: OverlayWrite = prepareOverlayWrite(props.body, tracks[i]!);
    const start: number = current.overlay.entryTime - OVERLAP_SLACK;
    const end: number = current.overlay.end;
    const over: Build = (t, carried, near, entering, anchors, path) =>
      next(t, carried, near, entering, anchors, {
        previous: path,
        write,
        start: Math.max(start, path?.start ?? -Infinity),
        end: Math.min(end, path?.end ?? Infinity),
      });
    const branch: Build = current.build(over, next);
    build = (t, carried, near, entering, anchors, path): IBuilt =>
      path !== undefined && (path.end < start || end < path.start)
        ? next(t, carried, near, entering, anchors, path)
        : branch(t, carried, near, entering, anchors, path);
  }
  return build;
}

/*
 * An appended writer can use the carrier's already prepared evaluator if it
 * has no fit, frame or hold of its own, writes only its disjoint claim, and
 * stays after every earlier track in the evaluator's ranked order. Live frame
 * readers and later layers can depend on the entire joined posture.
 */
function independentTracks({
  person,
  base,
  layers,
  overlays,
}: IDisplay): readonly (readonly OverlayTrack[])[] | undefined {
  if (
    overlays.length === 0 ||
    base.inputs.length !== 0 ||
    layers.length !== 0 ||
    person.holds.length !== 0
  )
    return undefined;
  let rank: number = base.tracks.reduce(
    (last: number, track: IAutoMovieMotionHumanPreparedTrack): number =>
      Math.max(last, rankHumanTrack(track)),
    0,
  );
  const independent: OverlayTrack[][] = [];
  const earlier: IAutoMovieMotionHumanSegment.IOverlay[] = [];
  for (const { part, overlay } of overlays) {
    if (
      part.inputs.length !== 0 ||
      overlay.motion.contacts.length !== 0 ||
      earlier.some((prior): boolean => shares(prior, overlay))
    )
      return undefined;
    const writers: OverlayTrack[] = [];
    for (const track of orderHumanTracks(part.tracks, [])) {
      if (track.type !== "joint" && track.type !== "posture") return undefined;
      if (
        track.type === "joint"
          ? !humanChannelCovers(overlay.channels, track.bone)
          : track.channels.some(
              (channel): boolean =>
                channel === "root" ||
                !humanChannelClaims(overlay.channels, channel),
            )
      )
        return undefined;
      const next: number = rankHumanTrack(track);
      if (next < rank) return undefined;
      rank = next;
      writers.push(track);
    }
    earlier.push(overlay);
    independent.push(writers);
  }
  return independent;
}

/* Prepare the same writers as the evaluator, with no intermediate goals. */
function prepareOverlayWrite(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly OverlayTrack[],
): OverlayWrite {
  const writes: readonly OverlayWrite[] = tracks.map((track): OverlayWrite => {
    const reads: ReturnType<typeof prepareReadsPreparedTrack> =
      prepareReadsPreparedTrack(track);
    if (track.type === "posture") {
      const lay: ReturnType<typeof prepareLayPreparedPosture> =
        prepareLayPreparedPosture(body, track);
      return (t, posture): IAutoMovieMotionHumanPosture =>
        reads(t, undefined) ? lay(t, posture).posture : posture;
    }
    const write: ReturnType<typeof prepareWritePreparedJoint> =
      prepareWritePreparedJoint(body, track);
    return (t, posture): IAutoMovieMotionHumanPosture => {
      if (reads(t, undefined)) write(t, posture.joints);
      return posture;
    };
  });
  return (t, posture): IAutoMovieMotionHumanPosture => {
    for (const write of writes) posture = write(t, posture);
    return posture;
  };
}

/* Apply a read's selected, already bound writers in their placement order. */
function writeOverlays(
  path: IOverlayPath | undefined,
  t: number,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  return path === undefined
    ? posture
    : path.write(t, writeOverlays(path.previous, t, posture));
}

/* Bind the same overlay controls for every branch that includes it. */
function prepareOverlay(
  person: composeHumanSegment.IPerson,
  body: IAutoMovieMotionHumanBody,
  { overlay, runs, drives, entered }: IPlacedOverlay,
): IDisplayOverlay["build"] {
  const contactsAt: ReturnType<typeof prepareContacts> = prepareContacts(
    body,
    overlay,
  );
  const releaseAt: ReturnType<typeof prepareRelease> = prepareRelease(
    person.overlays,
    overlay,
  );
  const handed: readonly (readonly [number, number, number] | undefined)[] =
    handedIn(person.overlays, overlay);
  const holding: ISided<boolean> = {
    left: drives.left && holdsOn(person.holds, overlay.end, "left"),
    right: drives.right && holdsOn(person.holds, overlay.end, "right"),
  };
  const mixJoint: ReturnType<typeof prepareBlendHumanJoint> =
    prepareBlendHumanJoint(body);
  const bones: readonly IOwned[] = body.skeleton.bones
    .filter(({ bone }: IAutoMovieBone): boolean =>
      humanChannelCovers(overlay.channels, bone),
    )
    .map(({ bone }: IAutoMovieBone): IOwned => {
      const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
      const side: AutoMovieHumanSide | undefined = bone.startsWith("left")
        ? "left"
        : bone.startsWith("right")
          ? "right"
          : undefined;
      const ownsEntry: boolean = entered.includes(channel);
      return {
        bone,
        arm:
          side !== undefined && channel === `${side}Hand`
            ? `${side}Arm`
            : undefined,
        held:
          side !== undefined &&
          (channel === `${side}Arm` || channel === `${side}Hand`) &&
          holding[side],
        ownsEntry,
        handed: ownsEntry ? undefined : handed[AutoMovieEngineBoneIndex[bone]],
        retained: releaseAt.retains(bone),
        mix: mixJoint(bone),
      };
    });
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (over, without) => (
    t: number,
    carried: readonly IAutoMovieMotionHumanSegment.IHeld[],
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    entering: number | undefined,
    anchors: IAutoMovieMotionHumanComposed.IAnchors | undefined,
    path?: IOverlayPath,
  ): IBuilt => {
    if (!runs(t, entering))
      return without(t, carried, near, entering, anchors, path);
    const coming: number = share(
      Math.min(1, Math.max(0, (t - overlay.entryTime) / HumanSegmentClock.FADE)),
    );
    const release: IRelease = releaseAt.weight(t, entering);
    const weight: number = Math.min(coming, release.weight);
    const shown: IBuilt = over(
      t,
      carried,
      inner(near, "over"),
      entering,
      anchors?.over,
      path,
    );
    const contacts: IAutoMovieMotionHumanPosture["limbs"] = {
      ...contactsAt(t, shown, weight),
      ...shown.contacts,
    };
    if (weight >= 1)
      return {
        ...shown,
        contacts,
        fits: { leaf: [], carried: {}, over: shown.fits },
      };
    const beneath: IBuilt = without(
      t,
      carried,
      inner(near, "without"),
      entering,
      anchors?.without,
      path,
    );
    const joined: number =
      coming < 1 && handed.length !== 0
        ? releaseAt.handoff(t, release.weight)
        : release.weight;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...beneath.posture.joints,
    };
    for (const bone of bones) {
      const from: readonly [number, number, number] =
        beneath.posture.joints[bone.bone] ?? ZERO;
      const to: readonly [number, number, number] =
        shown.posture.joints[bone.bone] ?? ZERO;
      const contact: boolean =
        bone.arm !== undefined && contacts[bone.arm] !== undefined;
      const given: readonly [number, number, number] | undefined =
        contact || coming >= 1 ? undefined : bone.handed;
      const retained: boolean = bone.retained && release.retains;
      const leaving: number = retained ? 1 : release.weight;
      const own: number = contact
        ? 1
        : bone.held
          ? coming
          : bone.ownsEntry
            ? leaving
            : Math.min(coming, leaving);
      joints[bone.bone] =
        given === undefined
          ? bone.mix(from, to)(own)
          : bone.mix(from, bone.mix(given, to)(coming))(
              bone.held || retained ? 1 : joined,
            );
    }
    return {
      posture: { ...beneath.posture, joints },
      closed: shown.closed,
      contacts,
      fits: {
        leaf: [],
        carried: {},
        over: shown.fits,
        without: beneath.fits,
      },
    };
  };
}

/*
 * The pose under every overlay: the motion with the overlays used written over
 * it, and the hands none of them drives on what they carry.
 *
 * The goals of a carrying hand are its pose in a moving link's frame, as MoveIt
 * states a pose constraint in a robot link's frame (moveit/moveit@fdb79acafb24,
 * BSD-3-Clause, moveit_core/kinematic_constraints/src/kinematic_constraint.cpp).
 */
function prepareLeaf(props: IDisplay, used: readonly IDisplayOverlay[]): Build {
  const {
    person,
    segment,
    body,
    base,
    layers,
    end,
    single,
    admitCarry,
    posed,
    beneath,
  }: IDisplay = props;
  let evaluate: Evaluate = props.evaluate;
  const free: Record<AutoMovieHumanSide, boolean> = { left: true, right: true };
  if (used.length !== 0) {
    const parts: IAutoMovieMotionHumanPreparedPart[] = [base];
    for (const { part, drives } of used) {
      parts.push(part);
      free.left &&= !drives.left;
      free.right &&= !drives.right;
    }
    for (const layer of layers) parts.push(layer);
    evaluate = prepareEvaluation(
      person,
      segment,
      body,
      joinedMotion(parts, end),
      beneath,
    );
  }
  return (
    t: number,
    carried: readonly IAutoMovieMotionHumanSegment.IHeld[],
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    _entering: number | undefined,
    anchors: IAutoMovieMotionHumanComposed.IAnchors | undefined,
    path?: IOverlayPath,
  ): IBuilt => {
    const evaluated: ReturnType<Evaluate> = evaluate(t, undefined, near);
    const laid: IAutoMovieMotionHumanPosture = writeOverlays(
      path,
      t,
      evaluated.posture,
    );
    const own: readonly IAutoMovieMotionHumanSegment.IHeld[] = carried.filter(
      ({ side }: IAutoMovieMotionHumanSegment.IHeld): boolean => free[side],
    );
    let posture: IAutoMovieMotionHumanPosture = {
      ...laid,
      // A carrying hand keeps the grasp it took hold with.
      joints: Object.assign(
        { ...laid.joints },
        ...own.map(
          ({
            fingers,
            carry,
          }: IAutoMovieMotionHumanSegment.IHeld): IAutoMovieMotionHumanPosture["joints"] => ({
            ...fingers,
            ...carry?.digits,
          }),
        ),
      ),
    };
    const seeds: Partial<
      Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>
    > = {};
    for (const { side, carry } of own) {
      if (carry === undefined) continue;
      const limb: AutoMovieHumanLimb = ARM[side];
      const fitted: IAutoMovieSeededChainFit = single[limb](
        posed(posture),
        humanCarriedGoal(carry),
        BOTH,
        undefined,
        near === undefined
          ? anchors?.carried[limb]
          : near.placed === limb
            ? placedAt(near.fits.carried, limb)
            : continued(near.fits.carried, near.tolerance)[limb],
      );
      seeds[limb] = fitted.seed;
      admitCarry(side, carry, fitted.pose);
      posture = written(posture, fitted.pose);
    }
    return {
      posture,
      closed: evaluated.closed,
      contacts: {},
      fits: {
        leaf: evaluated.closed.reduce<(Seeds | undefined)[]>(
          (
            list: (Seeds | undefined)[],
            closed: IPreparedPostureClosed,
          ): (Seeds | undefined)[] =>
            Object.assign([...list], { [closed.slot]: closed.seeds }),
          [],
        ),
        carried: seeds,
      },
    };
  };
}

/*
 * The evaluation of an action's motion with overlays written over it. A live
 * frame of the body itself is read on what the tracks that read no such frame
 * make of it, so it forms no cycle.
 *
 * These tracks use only the transform at their requested second. Sampling a
 * frame's rates reads neighboring seconds across a custody change: a hand
 * reaching a driven prop near its stop would also read the later frame that
 * depends on that very hand.
 */
function prepareEvaluation(
  person: composeHumanSegment.IPerson,
  segment: composeHumanSegment.ISegment,
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  beneath: IAutoMovieMotionHumanPosture | undefined,
): Evaluate {
  // Legs keep one fit over a still window only where nothing is laid over the
  // action.
  const still: boolean =
    person.layers.length === 0 && person.overlays.length === 0;

  const inputs: readonly IInput[] = motion.inputs.map(
    (input: IAutoMovieMotionHumanPreparedInput, i: number): IInput => {
      const { target, delay }: IAutoMovieMotionHumanPreparedInput = input;
      const own: boolean = readsOwnFrame(target, person.performer.subject);
      const spans: AutoMovieEngineKeyframeSearch.IInterval[] = [];
      for (const track of motion.tracks)
        if (track.type !== "prop" && track.source === i)
          spans.push({ start: track.start, end: track.end });
      if (!own) {
        const frame: ReturnType<typeof prepareExternalHumanFrame> =
          prepareExternalHumanFrame(segment.context, target, delay);
        return {
          own,
          spans,
          sample: (t: number): IAutoMovieMotionFrameSample => poseInput(frame.at(t)),
        };
      }
      const frame: ReturnType<typeof prepareLiveHumanFrame> = prepareLiveHumanFrame(
        segment.context,
        target,
        delay,
      );
      return {
        own,
        spans,
        sample: (t, before): IAutoMovieMotionFrameSample =>
          poseInput(frame.at(before!, t)),
      };
    },
  );
  const whole: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample> =
    AutoMovieMotionHumanEvaluator.prepareSample(body, motion, still);
  const hasSelf: boolean = inputs.some(
    ({ own, spans }): boolean => own && spans.length !== 0,
  );
  const free: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample> =
    hasSelf
      ? AutoMovieMotionHumanEvaluator.prepareSample(
          body,
          {
            ...motion,
            tracks: motion.tracks.filter(
              (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
                track.source === undefined || !inputs[track.source]!.own,
            ),
          },
          still,
        )
      : whole;
  const { offset: start } = segment.context;
  return (
    t: number,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    near: IAutoMovieMotionHumanComposed.INear | undefined,
  ): ReturnType<Evaluate> => {
    const actionTime: number = t - start;
    const frames: (IAutoMovieMotionFrameSample | undefined)[] =
      inputs.length === 0
        ? NO_FRAMES
        : inputs.map((input: IInput): IAutoMovieMotionFrameSample | undefined =>
            input.own || !live(input, t) ? undefined : input.sample(actionTime),
          );
    function before(local: number): IAutoMovieMotionHumanPosture {
      return free(start + local, frames, undefined, beneath).posture;
    }
    // The preceding evaluator has no tracks that read these slots.
    if (hasSelf)
      for (let i: number = 0; i < inputs.length; ++i) {
        const input: IInput = inputs[i]!;
        if (input.own && live(input, t))
          frames[i] = input.sample(actionTime, before);
      }
    return whole(
      t,
      frames,
      channels,
      beneath,
      near?.fits.leaf.map(
        (
          seeds: Seeds | undefined,
        ): IAutoMovieMotionHumanResolveHumanPosture.INear =>
          continued(seeds, near.tolerance),
      ),
    );
  };
}

/* The evaluator's frame record for a track that reads a pose only. */
function poseInput(
  transform: IAutoMovieRigidTransform,
): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: FRAME_ZERO,
    angularVelocity: FRAME_ZERO,
    acceleration: FRAME_ZERO,
  };
}

const FRAME_ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const NO_FRAMES: [] = [];

/*
 * Whether a track reads an input at a film second.
 */
function live({ spans }: IInput, t: number): boolean {
  return spans.some(
    ({ start, end }: { start: number; end: number }): boolean =>
      start <= t && t < end,
  );
}

/*
 * The seeds of a nearby second's fits, continued to its tolerance.
 */
function continued(
  seeds: Seeds | undefined,
  tolerance: number,
): IAutoMovieMotionHumanResolveHumanPosture.INear {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const seed: IAutoMovieSwivelSeed | null | undefined = seeds?.[limb];
    if (seed !== undefined && seed !== null) out[limb] = { ...seed, tolerance };
  }
  return out;
}

/*
 * A limb's own shown fit, prescribed for an arm; none where it has none.
 */
function placedAt(
  seeds: Seeds,
  limb: AutoMovieHumanLimb,
): IAutoMovieSwivelNear | undefined {
  const seed: IAutoMovieSwivelSeed | null | undefined = seeds[limb];
  return seed === undefined || seed === null
    ? undefined
    : {
        ...seed,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        ...(limb === "leftLeg" || limb === "rightLeg"
          ? {}
          : { prescribed: true }),
      };
}

/*
 * A nearby second's fits under an overlay's branch; none to continue where that
 * second has no such branch.
 */
function inner(
  near: IAutoMovieMotionHumanComposed.INear | undefined,
  branch: "over" | "without",
): IAutoMovieMotionHumanComposed.INear | undefined {
  return near === undefined
    ? undefined
    : { ...near, fits: near.fits[branch] ?? { leaf: [], carried: {} } };
}

/*
 * A posture with a pose's root and joints written over it.
 */
function written(
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  for (const joint of pose.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return {
    ...posture,
    ...(pose.root === null
      ? {}
      : {
          root: pose.root.translation,
          ...humanPostureHeadingAngles(pose.root.rotation),
        }),
    joints,
  };
}

/*
 * Write the joints an action places in their displayed frame over the posture
 * displayed, last of all (`IAutoMovieMotionHumanPreparedPosture.placed`); they
 * stand for the body the action was prepared for, not for a narrowed one.
 */
function preparePlaced(
  segment: composeHumanSegment.ISegment,
  body: IAutoMovieMotionHumanBody,
):
  | ((
      t: number,
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionHumanPosture)
  | undefined {
  if (body !== segment.context.body) return undefined;
  const writers: readonly NonNullable<
    IAutoMovieMotionHumanPreparedPosture["placed"]
  >[] = segment.motion.tracks.flatMap(
    (
      track: IAutoMovieMotionHumanPreparedTrack,
    ): readonly NonNullable<IAutoMovieMotionHumanPreparedPosture["placed"]>[] =>
      track.type === "posture" && track.placed !== undefined
        ? [track.placed]
        : [],
  );
  if (writers.length === 0) return undefined;
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  const { offset: start }: composeHumanSegment.ISegment = segment;
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture =>
    writers.reduce(
      (
        shown: IAutoMovieMotionHumanPosture,
        place: NonNullable<IAutoMovieMotionHumanPreparedPosture["placed"]>,
      ): IAutoMovieMotionHumanPosture => {
        const pose: IAutoMoviePose | undefined = place(t - start, posed(shown));
        return pose === undefined ? shown : written(shown, pose);
      },
      posture,
    );
}

/*
 * The earliest film second before a given one whose shown pose is the given
 * one's, where the pose holds still between them: the end of the action when the
 * second lies past it, or the start of its still window when it lies inside
 * one; the second itself elsewhere. Nothing but the action may move the pose
 * there: no layer, overlay, hold or stop, and its transition has decayed.
 */
function prepareRepresentative(
  person: composeHumanSegment.IPerson,
  segment: composeHumanSegment.ISegment,
  motion: IAutoMovieMotionHumanPrepared,
): (t: number) => number {
  const { offset: start, transition }: composeHumanSegment.ISegment = segment;
  const { end: duration } = segment.motion;
  if (
    person.layers.length !== 0 ||
    person.overlays.length !== 0 ||
    person.holds.length !== 0 ||
    person.segments.some(
      ({ stops }: composeHumanSegment.ISegment): boolean => stops.length !== 0,
    )
  )
    return (t: number): number => t;
  const posture: IAutoMovieMotionHumanPreparedPosture | undefined =
    segment.motion.tracks.find(isPosture);
  const window: IAutoMovieMotionHumanPreparedPosture["still"] = posture?.still;
  // The least film second whose local second reaches the target.
  function least(target: number): number {
    let time: number = start + target;
    while (time - start < target)
      time += Number.EPSILON * Math.max(1, Math.abs(time));
    return time;
  }
  const opened: number =
    window === undefined ? Infinity : least(window.start);
  const ended: number = least(duration);
  const settled: number =
    transition === undefined || transition.kind === "redirect"
      ? -Infinity
      : transition.cut + transition.duration;
  const entered: number = segment.entryTime;
  const heldEnd: number =
    window === undefined ||
    opened < Math.max(entered, settled) ||
    segment.motion.limits.length !== 0 ||
    segment.anchors !== undefined
      ? opened
      : prepareStillTrackEnd(
          motion,
          opened,
          Math.min(ended, start + window.end),
        );
  return (t: number): number => {
    const local: number = t - start;
    const time: number =
      window !== undefined &&
      opened <= t &&
      t < heldEnd &&
      local < window.end
        ? opened
        : local > duration
          ? ended
          : t;
    return time < t && entered <= time && settled <= time ? time : t;
  };
}

/* A writer of a complete posture before its goals close. */
function isPosture(
  track: IAutoMovieMotionHumanPreparedTrack,
): track is IAutoMovieMotionHumanPreparedPosture {
  return track.type === "posture";
}

/*
 * A still declaration belongs to one posture, so it can represent the body
 * only while that posture and its goal closure own every write. Prop tracks
 * write no pose. The film tracks supply the half-open writer windows used by
 * the evaluator, including extension at the action's end.
 */
function prepareStillTrackEnd(
  motion: IAutoMovieMotionHumanPrepared,
  start: number,
  end: number,
): number {
  const posture: IAutoMovieMotionHumanPreparedPosture | undefined =
    motion.tracks.find(isPosture);
  if (
    posture === undefined ||
    motion.inputs.length !== 0 ||
    (posture.follows?.length ?? 0) !== 0 ||
    posture.placed !== undefined ||
    posture.preparePlaced !== undefined
  )
    return start;
  for (const track of motion.tracks) {
    if (track.type === "prop") continue;
    if (
      (track !== posture &&
        !(track.type === "goals" && track.slot === posture.slot)) ||
      track.start > start ||
      track.weight !== undefined ||
      track.mask !== undefined
    )
      return start;
    end = Math.min(end, track.end);
  }
  return end;
}

/*
 * Whether a set of goals holds none.
 */
function none(goals: IAutoMovieMotionHumanPosture["limbs"]): boolean {
  return HUMAN_POSTURE_LIMBS.every(
    (limb: AutoMovieHumanLimb): boolean => goals[limb] === undefined,
  );
}

/*
 * The planted goals of every set closed, a later one's over an earlier one's.
 */
function plantedOf(
  closed: readonly IPreparedPostureClosed[],
): IAutoMovieMotionHumanPosture["limbs"] {
  return Object.assign(
    {},
    ...closed.map(
      ({
        plants,
      }: IPreparedPostureClosed): IAutoMovieMotionHumanPosture["limbs"] =>
        plants,
    ),
  );
}

/*
 * Goals without the limbs another set places.
 */
function omitted(
  goals: IAutoMovieMotionHumanPosture["limbs"],
  by: IAutoMovieMotionHumanPosture["limbs"],
): IAutoMovieMotionHumanPosture["limbs"] {
  const out: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of HUMAN_POSTURE_LIMBS)
    if (goals[limb] !== undefined && by[limb] === undefined)
      out[limb] = goals[limb];
  return out;
}

/*
 * Refuse a carried arm whose hand the fit leaves past the goal tolerance from
 * its place on its frame bone: MoveIt's `PositionConstraint::decide`
 * (moveit/moveit@fdb79acafb24, BSD-3-Clause,
 * moveit_core/kinematic_constraints/src/kinematic_constraint.cpp), with the
 * tolerance the arm's plan is solved to.
 */
type CarryAdmission = (
  side: AutoMovieHumanSide,
  carry: IAutoMovieMotionHumanSegment.ICarry,
  pose: IAutoMoviePose,
) => void;

function prepareCarryAdmission(
  body: IAutoMovieMotionHumanBody,
): CarryAdmission {
  const demands: ISided<Map<AutoMovieHumanoidBone, ReturnType<typeof preparePoseBones>>> = {
    left: new Map(),
    right: new Map(),
  };
  return (side, carry, pose): void => {
    const named = demands[side];
    let read = named.get(carry.frame);
    if (read === undefined) {
      read = preparePoseBones(body, [carry.frame, HAND[side]]);
      named.set(carry.frame, read);
    }
    admitCarry(side, carry, read(pose));
  };
}

function admitCarry(
  side: AutoMovieHumanSide,
  carry: IAutoMovieMotionHumanSegment.ICarry,
  bones: IAutoMovieResolvedBones,
): void {
  const anchor: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[carry.frame]]!;
  const miss: number =
    AutoMovieEngineVector3.distance(
      bones[AutoMovieEngineBoneIndex[HAND[side]]]!.worldPosition,
      AutoMovieEngineVector3.add(
        anchor.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          anchor.worldRotation,
          carry.position,
        ),
      ),
    ) * 1000;
  if (miss > HUMAN_ARM_TRAJECTORY_TOLERANCE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "carry",
      value: miss,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_ARM_TRAJECTORY_TOLERANCE,
        unit: "mm",
      },
      reason: `the ${side} hand carrying its prop lies ${miss.toFixed(1)} mm off its carried place on the ${carry.frame}, past the ${HUMAN_ARM_TRAJECTORY_TOLERANCE} mm the arm's plan is solved to (MoveIt's PositionConstraint::decide)`,
      fix: "carry the prop where the arm can hold it through the later action, or let a later action take the hand",
    });
}

/*
 * Whether an overlay runs at a film second.
 */
function prepareRunning({
  entryTime,
  end,
}: IAutoMovieMotionHumanSegment.IOverlay): Running {
  // The next action's entry reads an overlay at the second that ends it, where
  // it hands its channels on.
  return (t: number, entering: number | undefined): boolean =>
    entryTime <= t &&
    (t < end ||
      (entering === t && Math.abs(entering - end) <= HANDOFF));
}

/*
 * Whether an action drives each hand.
 */
function sidedDrives({
  motion,
}: IAutoMovieMotionHumanSegment.IOverlay): ISided<boolean> {
  return {
    left: humanMotionDrives(motion, "left"),
    right: humanMotionDrives(motion, "right"),
  };
}

/*
 * The active limb contacts of one overlay before its fade moves them: a
 * joint-only path contributes its complete displayed limb frame while fading
 * and none at full weight.
 */
function prepareContacts(
  body: IAutoMovieMotionHumanBody,
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
): (
  t: number,
  over: IBuilt,
  weight: number,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  const reads = new Map<AutoMovieHumanLimb, IWindow["read"]>();
  function readLimb(limb: AutoMovieHumanLimb): IWindow["read"] {
    const known: IWindow["read"] | undefined = reads.get(limb);
    if (known !== undefined) return known;
    const { effector, lower } = humanLimbChain(limb);
    const posed = preparePoseBones(body, [effector, lower]);
    const tip: number = AutoMovieEngineBoneIndex[effector];
    const bend: number = AutoMovieEngineBoneIndex[lower];
    const reference = prepareHumanLimbReference(limb);
    const read: IWindow["read"] = (pose): IAutoMovieHumanLimbGoal => {
      const bones: IAutoMovieResolvedBones = posed(pose);
      const hand: IAutoMovieResolvedBone = bones[tip]!;
      return {
        point: hand.worldPosition,
        rotation: hand.worldRotation,
        bend: bones[bend]!.worldPosition,
        reference: reference(pose),
        planted: true,
      };
    };
    reads.set(limb, read);
    return read;
  }
  const windows: readonly IWindow[] = overlay.motion.contacts.flatMap(
    (contact: IAutoMovieMotionHumanPreparedContact): IWindow[] => {
      const limb: AutoMovieHumanLimb | undefined = findHumanContactLimb(
        contact.part,
      );
      return limb === undefined || !overlay.channels.includes(limb)
        ? []
        : [
            {
              limb,
              read: readLimb(limb),
              start: overlay.offset + contact.start * overlay.motion.end,
              end: overlay.offset + contact.end * overlay.motion.end,
            },
          ];
    },
  );
  return (
    t: number,
    over: IBuilt,
    weight: number,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const contacts: IAutoMovieMotionHumanPosture["limbs"] = {};
    let pose: IAutoMoviePose | undefined;
    for (const { limb, read, start, end } of windows) {
      if (t < start || end <= t) continue;
      const goal: IAutoMovieHumanLimbGoal | undefined = over.closed.reduce<
        IAutoMovieHumanLimbGoal | undefined
      >(
        (
          found: IAutoMovieHumanLimbGoal | undefined,
          closed: IPreparedPostureClosed,
        ): IAutoMovieHumanLimbGoal | undefined => closed.goals[limb] ?? found,
        undefined,
      );
      if (goal !== undefined) {
        contacts[limb] = { ...goal, planted: true };
        continue;
      }
      // A joint-only path at full weight is displayed on its own joints.
      if (weight >= 1) continue;
      contacts[limb] = read((pose ??= posed(over.posture)));
    }
    return contacts;
  };
}

/*
 * How an overlay gives its channels back as it ends: fading to the carrier over
 * the joints no next overlay of its chain claims.
 */
function prepareRelease(
  overlays: readonly IAutoMovieMotionHumanSegment.IOverlay[],
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
): {
  weight: (t: number, entering: number | undefined) => IRelease;
  handoff: (t: number, release: number) => number;
  retains: (bone: AutoMovieHumanoidBone) => boolean;
} {
  const fadeOut: ReturnType<typeof prepareFadeOut> = prepareFadeOut();
  const retained: readonly AutoMovieMotionHumanChannelClaim[] =
    overlays.flatMap(
      (
        candidate: IAutoMovieMotionHumanSegment.IOverlay,
      ): readonly AutoMovieMotionHumanChannelClaim[] =>
        candidate.index > overlay.index &&
        endsAt(overlay, candidate.entryTime) &&
        candidate.end > candidate.entryTime &&
        shares(overlay, candidate)
          ? candidate.channels
          : [],
    );
  const kept: boolean =
    retained.length > 0 &&
    overlay.channels.every((claim: AutoMovieMotionHumanChannelClaim): boolean =>
      humanChannelClaims(retained, claim),
    );
  const span: number = overlay.end - overlay.entryTime;
  return {
    weight: (t: number, entering: number | undefined): IRelease => {
      const remaining: number = overlay.end - t;
      return remaining >= HumanSegmentClock.FADE ||
        (entering !== undefined &&
          Math.abs(entering - overlay.end) <= HANDOFF) ||
        kept
        ? { weight: 1, retains: false }
        : {
            weight: fadeOut(remaining, HumanSegmentClock.FADE),
            retains: retained.length !== 0,
          };
    },
    // A short overlay must start its inherited channel at full weight.
    handoff: (t: number, release: number): number =>
      release >= 1 || span >= HumanSegmentClock.FADE
        ? release
        : fadeOut(overlay.end - t, span),
    retains: (bone: AutoMovieHumanoidBone): boolean =>
      humanChannelCovers(retained, bone),
  };
}

/*
 * The displayed entry joints owned by an earlier overlay at the handoff, by the
 * bone's index; none for an overlay nothing hands a channel to.
 */
function handedIn(
  overlays: readonly IAutoMovieMotionHumanSegment.IOverlay[],
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
): readonly (readonly [number, number, number] | undefined)[] {
  if (overlay.index === 0 || overlay.end <= overlay.entryTime) return [];
  const previous: readonly IAutoMovieMotionHumanSegment.IOverlay[] =
    overlays.filter(
      (candidate: IAutoMovieMotionHumanSegment.IOverlay): boolean =>
        candidate.index < overlay.index &&
        endsAt(candidate, overlay.entryTime) &&
        shares(candidate, overlay),
    );
  const joints: (readonly [number, number, number] | undefined)[] = [];
  if (previous.length === 0) return joints;
  for (const joint of overlay.context.entry.pose.joints)
    if (
      previous.some(
        (candidate: IAutoMovieMotionHumanSegment.IOverlay): boolean =>
          humanChannelCovers(candidate.channels, joint.bone),
      )
    )
      joints[AutoMovieEngineBoneIndex[joint.bone]] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return joints;
}

/*
 * Whether an overlay's hand on a side holds a prop on past the overlay's end:
 * the overlay drives that hand, and a hold of it began by the end and lasts
 * beyond it, so the prop stays in the hand after the overlay is gone.
 */
function holdsOn(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
  end: number,
  side: AutoMovieHumanSide,
): boolean {
  return holds.some(
    (held: IAutoMovieMotionHumanSegment.IHeld): boolean =>
      held.side === side &&
      held.start <= end + HANDOFF &&
      held.end > end + HANDOFF,
  );
}

/*
 * Whether two overlays claim a channel in common.
 */
function shares(
  a: IAutoMovieMotionHumanSegment.IOverlay,
  b: IAutoMovieMotionHumanSegment.IOverlay,
): boolean {
  return (
    a.channels.some((channel: AutoMovieMotionHumanChannelClaim): boolean =>
      humanChannelClaims(b.channels, channel),
    ) ||
    b.channels.some((channel: AutoMovieMotionHumanChannelClaim): boolean =>
      humanChannelClaims(a.channels, channel),
    )
  );
}

/*
 * Match only a played predecessor's realized ending second.
 */
function endsAt(
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
  time: number,
): boolean {
  return (
    overlay.end > overlay.entryTime && Math.abs(overlay.end - time) <= HANDOFF
  );
}

/*
 * Remaining release share for the given fade duration.
 */
function prepareFadeOut(): (remaining: number, duration: number) => number {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (remaining: number, duration: number): number =>
    share(Math.min(1, Math.max(0, remaining / duration)));
}

/*
 * Seconds two instants of one handoff may differ by.
 */
const HANDOFF: number = 1e-9;

/* Seconds of slack when checking whether overlays can be written together. */
const OVERLAP_SLACK: number = 1e-12;

/*
 * Both arms are placed beside a later stage's fit.
 */
const BOTH: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * A joint at clinical zero.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * Each hand's arm.
 */
const ARM: ISided<"leftArm" | "rightArm"> = {
  left: "leftArm",
  right: "rightArm",
};

/*
 * Each hand's bone.
 */
const HAND: ISided<AutoMovieHumanoidBone> = {
  left: "leftHand",
  right: "rightHand",
};

/*
 * Each limb's fit.
 */
type Seeds = IAutoMovieMotionHumanComposed.Seeds;

/*
 * A value for each hand.
 */
type ISided<T> = Readonly<Record<AutoMovieHumanSide, T>>;

/*
 * Whether an overlay runs at a film second.
 */
type Running = (t: number, entering: number | undefined) => boolean;

/*
 * A body from an action second on.
 */
interface ILimited {
  /* The action second. */
  time: number;

  /* The body. */
  body: IAutoMovieMotionHumanBody;
}

/*
 * The display from an action second on.
 */
interface IPiece extends Pick<
  IAutoMovieMotionHumanComposed,
  "read" | "leaf" | "own"
> {
  /* The action second. */
  time: number;
}

/* The segment inputs shared by all of its narrowed display bodies. */
interface IDisplaySource
  extends Pick<IDisplay, "person" | "segment" | "base" | "layers" | "beneath"> {
  /* The placed carrier and layer tracks. */
  motion: IAutoMovieMotionHumanPrepared;

  /* The placed overlays. */
  overlays: readonly IPlacedOverlay[];

  /* The holds riding the segment. */
  borne: ReturnType<typeof prepareHumanCarry>;
}

/*
 * What an action's display is built from.
 */
interface IDisplay {
  /* The person. */
  person: composeHumanSegment.IPerson;

  /* The action. */
  segment: composeHumanSegment.ISegment;

  /* The body it is fitted on. */
  body: IAutoMovieMotionHumanBody;

  /* The already placed source tracks and the layers that follow the overlays. */
  base: IAutoMovieMotionHumanPreparedPart;
  layers: readonly IAutoMovieMotionHumanPreparedPart[];

  /* The film second its span ends. */
  end: number;

  /* The overlays its span meets, in placement order. */
  overlays: readonly IDisplayOverlay[];

  /* The individual limb fits prepared for the body. */
  single: ReturnType<typeof prepareRefitHumanPosture>["single"];

  /* The carried hand and its anchor checked on the displayed pose. */
  admitCarry: CarryAdmission;

  /* The unoverlaid evaluation shared with the action's own display. */
  evaluate: Evaluate;

  /* A leaf's posture in this display body's frame. */
  posed: ReturnType<typeof preparePosedHumanFrame>;

  /* The launching hands' inherited joints before any track writes them. */
  beneath: IAutoMovieMotionHumanPosture | undefined;
}

/* An overlay's readers and entry channels from its placed action. */
interface IPlacedOverlay {
  /* The placed overlay. */
  overlay: IAutoMovieMotionHumanSegment.IOverlay;

  /* The overlay's already placed tracks and inputs. */
  part: IAutoMovieMotionHumanPreparedPart;

  /* Whether it runs at a film second. */
  runs: Running;

  /* The hands it drives. */
  drives: ISided<boolean>;

  /* The channels whose entry it authors. */
  entered: readonly AutoMovieMotionHumanChannel[];
}

/* The controls of an overlay bound to the current display body. */
interface IDisplayOverlay extends IPlacedOverlay {
  build(over: Build, without: Build): Build;
}

/*
 * A pose being built.
 */
interface IBuilt {
  /* The posture. */
  posture: IAutoMovieMotionHumanPosture;

  /* The goals solved on it. */
  closed: readonly IPreparedPostureClosed[];

  /* The overlays' open contacts. */
  contacts: IAutoMovieMotionHumanPosture["limbs"];

  /* Its fits. */
  fits: IAutoMovieMotionHumanComposed.IFits;
}

/*
 * A pose built, its open contacts placed.
 */
interface ILaid extends IBuilt {
  /* The holds carried. */
  carried: readonly IAutoMovieMotionHumanSegment.IHeld[];

  /* The contacts' fits; none where none is open. */
  contact: Seeds | undefined;
}

/*
 * Builds a pose at a film second.
 */
type Build = (
  t: number,
  carried: readonly IAutoMovieMotionHumanSegment.IHeld[],
  near: IAutoMovieMotionHumanComposed.INear | undefined,
  entering: number | undefined,
  anchors: IAutoMovieMotionHumanComposed.IAnchors | undefined,
  path?: IOverlayPath,
) => IBuilt;

/* A track that can write after the carrier without solving body goals. */
type OverlayTrack = Extract<
  IAutoMovieMotionHumanPreparedTrack,
  { type: "joint" | "posture" }
>;

/* Writes one overlay over the posture built so far. */
type OverlayWrite = (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture;

/* The independent overlays already selected in this branch of one read. */
interface IOverlayPath {
  /* The last included overlay's predecessor. */
  previous: IOverlayPath | undefined;

  /* The included overlay's writer. */
  write: OverlayWrite;

  /* The latest of the selected overlays' entries, with overlap slack. */
  start: number;

  /* The earliest of the selected overlays' ends. */
  end: number;
}

/*
 * Evaluates a motion at a film second.
 */
type Evaluate = (
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  near: IAutoMovieMotionHumanComposed.INear | undefined,
) => ReturnType<
  ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample>
>;

/*
 * A live input of a motion.
 */
interface IInput {
  /* Whether its frame lies on the body itself. */
  own: boolean;

  /* The film-second intervals its tracks read it in. */
  spans: readonly AutoMovieEngineKeyframeSearch.IInterval[];

  /*
   * Its frame, read at a second of its action on the body's posture so far when
   * it is its own.
   */
  sample: (
    t: number,
    before?: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionFrameSample;
}

/*
 * A joint an overlay takes.
 */
interface IOwned {
  /* Its bone. */
  bone: AutoMovieHumanoidBone;

  /* The arm whose open contact keeps a hand's bone; none for another bone. */
  arm: AutoMovieHumanLimb | undefined;

  /* Whether its hand holds a prop on past the overlay's end. */
  held: boolean;

  /* Whether the overlay authors its entry. */
  ownsEntry: boolean;

  /* The angles an earlier overlay hands in, if any. */
  handed: readonly [number, number, number] | undefined;

  /* Whether the next overlay of its chain claims it. */
  retained: boolean;

  /* The stage of its two endpoint angles, ready to be sampled by weight. */
  mix: ReturnType<ReturnType<typeof prepareBlendHumanJoint>>;
}

/*
 * The carrier fade of an overlay that ends.
 */
interface IRelease {
  /* Its weight. */
  weight: number;

  /* Whether the joints the next overlay claims keep theirs. */
  retains: boolean;
}

/*
 * A limb's contact window on film seconds.
 */
interface IWindow {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* Its displayed limb frame for a joint-only fade. */
  read: (pose: IAutoMoviePose) => IAutoMovieHumanLimbGoal;

  /* The window's first second. */
  start: number;

  /* Its last second. */
  end: number;
}
