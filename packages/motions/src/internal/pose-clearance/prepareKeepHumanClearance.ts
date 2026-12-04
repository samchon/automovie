import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineVector3,
  AutoMovieEngineFilmTolerance,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanoidBone,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieResolvedBones,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
  IAutoMovieMotionChain,
  IAutoMovieMotionHumanPreparedPart,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { humanChainBetween } from "../../compose/internal/humanChainBetween";
import type { IHumanChainPlaced } from "../../compose/internal/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../../compose/internal/IHumanChainPrepared";
import { prepareHumanChain } from "../../compose/internal/prepareHumanChain";
import { prepareHumanChainPlace } from "../../compose/internal/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../../compose/internal/prepareHumanChainWrite";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_ARMS } from "../../posture/internal/HUMAN_BONES_ARMS";
import { humanSampledKnotLimit } from "../../posture/internal/humanSampledKnotLimit";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IPrepareHumanAdaptiveKnotsKnots } from "../posture-curves/IPrepareHumanAdaptiveKnotsKnots";
import { prepareHumanAdaptiveKnots } from "../posture-curves/prepareHumanAdaptiveKnots";
import { findLeastHumanClearance } from "./findLeastHumanClearance";
import { HUMAN_CLEARANCE_ROUNDS } from "./HUMAN_CLEARANCE_ROUNDS";
import type { IExternalSubject } from "./IExternalSubject";
import type { IFramedSubjects } from "./IFramedSubjects";
import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";
import type { IMeasuredPart } from "./IMeasuredPart";
import type { IMeasuredPlacement } from "./IMeasuredPlacement";
import type { IReadExternalSubject } from "./IReadExternalSubject";
import { prepareFramedSubjects } from "./prepareFramedSubjects";
import { prepareMeasuredPart } from "./prepareMeasuredPart";
import { preparePartExternal } from "./preparePartExternal";
import { readFramedSubjects } from "./readFramedSubjects";

/**
 * A kept part: its chain of free joints and, for a leg, whether a posture's
 * goal holds it.
 */
interface IKeptChain extends IMeasuredPart {
  prepared: IHumanChainPrepared;
  place: ReturnType<typeof prepareHumanChainPlace>;
  reach: () => ReturnType<typeof AutoMovieEngineMotionChain.prepareReach>;
  write: ReturnType<typeof prepareHumanChainWrite>;
  held: (posture: IAutoMovieMotionHumanPosture) => boolean;
}

/**
 * The preferred and minimum distances to a subject, metres.
 */
interface IKeptMargin {
  preferred: number;
  minimum: number;
}

interface IRestored {
  success: true;
  posture: IAutoMovieMotionHumanPosture;
}

interface IStopped {
  success: false;
  part: AutoMovieHumanoidBone;
  short: number;
  reason: "held" | "gradient" | "budget";
}

/**
 * The angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/**
 * The FABRIK budget for fitting a clearance key: the engine's key-fit pass
 * count and reach tolerance.
 */
const KEEP_SOLVER: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieEngineMotionChain.REACH_TOLERANCE,
};

/**
 * The shift a distance's gradient is read over, metres: a tenth of a
 * millimetre, small beside any collider and far above rounding.
 */
const SHIFT: number = 1e-4;

/**
 * The parts of a posture kept clear at a second (`keep`).
 */
function prepareKept(
  context: IAutoMovieMotionHumanActionContext,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
  minimum: readonly number[],
  preferred: readonly number[] | undefined,
  chains: readonly IKeptChain[],
  requested: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const keepSafe: IRestore = prepareRestore(
    context.body,
    minimum,
    chains,
    requested,
    context.work,
  );
  const keepExtra: IRestore | undefined =
    preferred === undefined
      ? undefined
      : prepareRestore(context.body, preferred, chains, requested, context.work);
  const framed: readonly (IHumanClearanceFramedReader | undefined)[] =
    prepareFramedSubjects(context, subjects);
  const readExternal: (readonly (IReadExternalSubject | undefined)[])[] =
    chains.map((chain) => preparePartExternal(chain, framed));
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const film: number = context.offset + t;
    // Another entity's colliders do not move with this posture: read once.
    const others: IFramedSubjects = readFramedSubjects(framed, film);
    const external: readonly (readonly (IExternalSubject | undefined)[])[] =
      readExternal.map((row) => row.map((read, i) => read?.(others[i]!)));
    const safe: IRestored | IStopped = keepSafe(external, posture);
    if (!safe.success) {
      const short: string = (1000 * safe.short).toFixed(1);
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "parts",
        value: safe.part,
        reason: `at ${t.toFixed(3)} s the ${safe.part} is ${short} mm inside its minimum clearance. ${
          safe.reason === "held"
            ? "A goal holds the leg in place."
            : safe.reason === "gradient"
              ? "The part has no separating direction at that posture."
              : "The correction budget was spent within the joint ranges."
        }`,
        fix: "place the body or the subject farther apart in the act, or narrow the margin",
      });
    }
    if (keepExtra === undefined) return safe.posture;
    const extra: IRestored | IStopped = keepExtra(external, safe.posture);
    return extra.success ? extra.posture : safe.posture;
  };
}

/**
 * Restores every pair of a posture, against the other entities' shapes at its
 * second.
 */
type IRestore = (
  external: readonly (readonly (IExternalSubject | undefined)[])[],
  posture: IAutoMovieMotionHumanPosture,
) => IRestored | IStopped;

/**
 * Restore every pair to the given margin. An unresolved pair is returned to
 * the caller, which accepts an optional target only after every pair clears.
 */
function prepareRestore(
  body: IAutoMovieMotionHumanActionContext["body"],
  margins: readonly number[],
  chains: readonly IKeptChain[],
  requested: readonly AutoMovieHumanoidBone[],
  work: IAutoMovieMotionHumanActionContext["work"],
): IRestore {
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (
    external: readonly (readonly (IExternalSubject | undefined)[])[],
    posture: IAutoMovieMotionHumanPosture,
  ): IRestored | IStopped => {
    let now: IAutoMovieMotionHumanPosture = posture;
    for (let round: number = 0; ; ++round) {
      // Only the bones measured and moved are fitted and posed.
      const bones: IAutoMovieResolvedBones = posed(resolve(now).pose);
      let worst:
        | {
            chain: IKeptChain;
            segments: readonly IMeasuredPlacement[];
            against: readonly IAutoMovieMotionHumanColliders.IFramed[];
            subject: number;
            external: IExternalSubject | undefined;
            short: number;
          }
        | undefined;
      for (let i: number = 0; i < chains.length; ++i) {
        const chain: IKeptChain = chains[i]!;
        const segments: readonly IMeasuredPlacement[] = chain.segments(bones);
        const subjects: readonly (IExternalSubject | undefined)[] = external[i]!;
        for (let j: number = 0; j < subjects.length; ++j) {
          const subject: IExternalSubject | undefined = subjects[j];
          const against: readonly IAutoMovieMotionHumanColliders.IFramed[] =
            subject?.framed ?? chain.own[j]!(bones);
          const distance: number = findLeastHumanClearance(segments, against, j, subject);
          const short: number = margins[j]! - distance;
          if (short > SHIFT && (worst === undefined || short > worst.short))
            worst = {
              chain,
              segments,
              against,
              subject: j,
              external: subject,
              short,
            };
        }
      }
      if (worst === undefined) return { success: true, posture: now };
      const held: boolean = worst.chain.held(now);
      if (round >= HUMAN_CLEARANCE_ROUNDS || held)
        return {
          success: false,
          part: worst.chain.part,
          short: worst.short,
          reason: held ? "held" : "budget",
        };
      // The direction that opens the gap fastest: the distance's gradient under
      // a rigid shift of the part, by central differences.
      function shifted(axis: IAutoMovieVector3, sign: number): number {
        return findLeastHumanClearance(
          worst!.segments.map(
            (placed: IMeasuredPlacement): IMeasuredPlacement => ({
              ...placed,
              pose: {
                ...placed.pose,
                position: AutoMovieEngineVector3.add(
                  placed.pose.position,
                  AutoMovieEngineVector3.scale(axis, sign * SHIFT),
                ),
              },
            }),
          ),
          worst!.against,
          worst!.subject,
          worst!.external,
        );
      }
      const gradient: IAutoMovieVector3 = {
        x: shifted(X, 1) - shifted(X, -1),
        y: shifted(Y, 1) - shifted(Y, -1),
        z: shifted(Z, 1) - shifted(Z, -1),
      };
      if (AutoMovieEngineVector3.length(gradient) === 0)
        return {
          success: false,
          part: worst.chain.part,
          short: worst.short,
          reason: "gradient",
        };
      const away: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        gradient,
      );
      const placed: IHumanChainPlaced = worst.chain.place(now);
      const centre: IAutoMovieVector3 = worst.segments[0]!.pose.position;
      work?.({
        kind: "solve",
        operation: "AutoMovieEngineMotionChain.reach",
        command: "AutoMovieMotionHumanClearance.keep",
      });
      const reached: IAutoMovieMotionChain.IReachResult =
        worst.chain.reach()({
          base: placed.base,
          parent: placed.parent,
          target: AutoMovieEngineVector3.add(
            centre,
            AutoMovieEngineVector3.scale(away, worst.short + SHIFT),
          ),
        });
      now = worst.chain.write(now, placed, reached.rotations);
    }
  };
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Restore the requested clearance at every sampled posture. */
export function prepareKeepHumanClearance<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanClearance.IKeep<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const arm: AutoMovieHumanoidBone | undefined = props.parts.find(
    (part: AutoMovieHumanoidBone): boolean => HUMAN_BONES_ARMS.includes(part),
  );
  if (arm !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "parts",
      value: arm,
      reason: `the ${arm} moves on the arm planner's trajectory, which a clearance modifier after it cannot reach`,
      fix: "keep the arm clear through `Reach.arm`'s `keep`",
    });
  const carriers: readonly AutoMovieHumanoidBone[] =
    context.body.colliders.bones;
  const chains: IKeptChain[] = props.parts.map(
    (part: AutoMovieHumanoidBone): IKeptChain => {
      if (!carriers.includes(part))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "parts",
          value: part,
          reason: `the ${part} carries no collider on this body, so it has no distance to keep`,
          fix: "name a bone that carries a collider segment",
        });
      const side: AutoMovieHumanSide | undefined = part.startsWith("left")
        ? "left"
        : part.startsWith("right")
          ? "right"
          : undefined;
      const leg: AutoMovieHumanoidBone[] | null =
        side === undefined
          ? null
          : humanChainBetween(context.body, `${side}UpperLeg`, part);
      const bones: AutoMovieHumanoidBone[] | null =
        leg ?? humanChainBetween(context.body, "spine", part);
      if (bones === null)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "parts",
          value: part,
          reason: `the ${part} moves with the root, so no joint of its own keeps it clear`,
          fix: "place the root clear of the subject in the act, or keep a bone above the hips",
        });
      const prepared: IHumanChainPrepared = prepareHumanChain(
        context.body,
        bones,
      );
      const measured: IMeasuredPart = prepareMeasuredPart(
        context,
        part,
        props.subjects,
      );
      return {
        ...measured,
        prepared,
        place: prepareHumanChainPlace(context.body, prepared),
        reach: prepareFirstHumanBinding(() =>
          AutoMovieEngineMotionChain.prepareReach({
            chain: prepared.links,
            point: measured.profile[0]!.offset,
            solver: KEEP_SOLVER,
          }),
        ),
        write: prepareHumanChainWrite(context.body, prepared),
        held:
          leg === null
            ? (): boolean => false
            : side === "left"
              ? (posture: IAutoMovieMotionHumanPosture): boolean =>
                  posture.limbs.leftLeg !== undefined
              : (posture: IAutoMovieMotionHumanPosture): boolean =>
                  posture.limbs.rightLeg !== undefined,
      };
    },
  );
  // The bones measured each second: the parts and the own bones they keep
  // clear of. The bones posed: those, and every chain with its parent.
  const measured: readonly AutoMovieHumanoidBone[] = [
    ...props.parts,
    ...props.subjects.flatMap(
      (
        subject: IAutoMovieMotionHumanClearance.ISubject,
      ): readonly AutoMovieHumanoidBone[] =>
        subject.type === "own" ? subject.bones : [],
    ),
  ];
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...measured,
    ...chains.flatMap((chain: IKeptChain): AutoMovieHumanoidBone[] => [
      ...chain.prepared.requested,
    ]),
  ];
  const general: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.margin === undefined &&
    props.subjects.some(
      (subject: IAutoMovieMotionHumanClearance.ISubject): boolean =>
        subject.type !== "performer",
    )
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "clearance.margin",
        })
      : undefined;
  const partner: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.margin === undefined &&
    props.subjects.some(
      (subject: IAutoMovieMotionHumanClearance.ISubject): boolean =>
        subject.type === "performer",
    )
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "clearance.partner",
        })
      : undefined;
  // The nominal value sets the minimum. A draw can only ask for extra room.
  const ranged: IAutoMovieMotionHumanVariation.IRange | undefined =
    typeof props.margin === "number" ? undefined : props.margin;
  const drawn: IAutoMovieMotionHumanVariation.IQuantified | undefined =
    ranged === undefined
      ? undefined
      : AutoMovieMotionHumanVariation.quantity(context, { range: ranged });
  const stated: IKeptMargin | undefined =
    props.margin === undefined
      ? undefined
      : typeof props.margin === "number"
        ? { preferred: props.margin, minimum: props.margin }
        : ((
            range: IAutoMovieMotionHumanVariation.IRange,
            value: number,
          ): IKeptMargin => {
            const { scatter: _scatter, ...still } = range;
            const minimum: number = AutoMovieMotionHumanVariation.quantity(
              context,
              { range: still },
            ).value;
            return { preferred: Math.max(minimum, value), minimum };
          })(props.margin, drawn!.value);
  const variations: IAutoMovieMotionHumanVariation.IUse[] =
    drawn === undefined ? [] : [{ ...drawn.use, value: stated!.preferred }];
  const margins: readonly IKeptMargin[] = props.subjects.map(
    (subject: IAutoMovieMotionHumanClearance.ISubject): IKeptMargin => {
      if (stated !== undefined) return stated;
      const value: number =
        subject.type === "performer" ? partner!.value : general!.value;
      return { preferred: value, minimum: value };
    },
  );
  const minimum: readonly number[] = margins.map(
    (target: IKeptMargin): number => target.minimum,
  );
  const preferred: readonly number[] | undefined = margins.some(
    (target: IKeptMargin): boolean => target.preferred > target.minimum,
  )
    ? margins.map((target: IKeptMargin): number => target.preferred)
    : undefined;
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const bones: AutoMovieHumanoidBone[] = chains
    .flatMap(
      (chain: IKeptChain): readonly AutoMovieHumanoidBone[] =>
        chain.prepared.bones,
    )
    .filter(
      (
        bone: AutoMovieHumanoidBone,
        i: number,
        all: readonly AutoMovieHumanoidBone[],
      ): boolean => all.indexOf(bone) === i,
    );
  // Fit clinical angles at the knots AutoKnots places.
  const kept: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture = prepareKept(
    context,
    props.subjects,
    minimum,
    preferred,
    chains,
    requested,
  );
  const knots: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start,
    end,
    evaluate: (t: number): number[] => {
      const posture: IAutoMovieMotionHumanPosture = kept(entry, t);
      return bones.flatMap(
        (bone: AutoMovieHumanoidBone): readonly number[] =>
          posture.joints[bone] ?? ZERO,
      );
    },
    tolerance: {
      kind: "absolute",
      absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
    },
    maxKnots: humanSampledKnotLimit(end - start, HUMAN_ARM_TRAJECTORY_STEP),
  });
  const last: number = knots.times.length - 1;
  return prepareHumanPart({
    tracks: bones.flatMap(
      (
        bone: AutoMovieHumanoidBone,
        b: number,
      ): IAutoMovieMotionHumanPreparedJoint[] => {
        const offset: number = 3 * b;
        const original: readonly [number, number, number] =
          entry.joints[bone] ?? ZERO;
        if (
          knots.values.every(
            (values: readonly number[]): boolean =>
              values[offset] === original[0] &&
              values[offset + 1] === original[1] &&
              values[offset + 2] === original[2],
          )
        )
          return [];
        return [
          prepareHumanJointTrack({
            start,
            end,
            bone,
            blend: "replace",
            angles: knots.times.map(
              (
                time: number,
                k: number,
              ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
                const values: readonly number[] = knots.values[k]!;
                return {
                  type: k === 0 || k === last ? "stop" : "pass",
                  time,
                  value: {
                    x: values[offset]!,
                    y: values[offset + 1]!,
                    z: values[offset + 2]!,
                  },
                };
              },
            ),
          }),
        ];
      },
    ),
    defaults: [general, partner].flatMap(
      (
        numbered: IAutoMovieMotionHumanDefault.INumbered | undefined,
      ): IAutoMovieMotionHumanDefault.IUse[] =>
        numbered === undefined ? [] : [numbered.use],
    ),
    variations,
  });
}
