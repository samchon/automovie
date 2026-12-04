import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanReach,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_PATH_FINEST } from "../../internal/action-preparation/HUMAN_PATH_FINEST";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { radiansHumanCurve } from "../../internal/prepared-tracks/radiansHumanCurve";
import { worldHumanLimbGoal } from "../../internal/action-preparation/worldHumanLimbGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanHandTraceElbow } from "../../posture/internal/prepareHumanHandTraceElbow";
import { prepareMinimizeHumanBrent } from "../body-fit/prepareMinimizeHumanBrent";

/**
 * Fit and admit a displayed hand point on its timed course.
 *
 * Before the prepared-track conversion, Trace `ba7c116fc^` let the wrist
 * yield to the hand-local contact. Re-aim that contact here before playback.
 * As in Godot 7c97c297793ce, `scene/3d/two_bone_ik_3d.cpp`'s
 * `_process_joints`, the chain closes on the point and pole. Every channel
 * uses the same action clock and shared stop/pass curves (Godot
 * `Animation::makima_tangent` at that revision).
 */
export function prepareHumanHandTraceTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHandTraceTrack,
): IAutoMovieMotionHumanPreparedLimb {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { side, held, input, stops, touch }: IHandTraceTrack = props;
  const anchors: readonly number[] = props.beats ?? stops;
  const start: number = stops[0]!;
  const end: number = stops[stops.length - 1]!;
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  const elbow = `${side}LowerArm` as const;
  const placeWrist: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, `${side}Hand`);
  const stopped: ReadonlySet<number> = new Set(stops);
  const command: string = "AutoMovieMotionHumanTrace.along";
  const continueFit: ReturnType<typeof prepareFitHumanLimb> =
    prepareFitHumanLimb(body, limb, "continuous");
  const fit: ReturnType<typeof prepareFitHumanLimb> =
    prepareFitHumanLimb(body, limb);
  const elbowAt = props.elbow === undefined
    ? undefined
    : prepareHumanHandTraceElbow(context, side, props.surface, props.elbow);
  const refine: ReturnType<typeof prepareMinimizeHumanBrent> =
    prepareMinimizeHumanBrent(Number.EPSILON);
  const stationary: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const probes: Map<number, ITraceProbe> = new Map();
  const poses: Map<number, IAutoMoviePose> = new Map();
  function probe(time: number): ITraceProbe {
    const known: ITraceProbe | undefined = probes.get(time);
    if (known !== undefined) return known;
    const transform: IAutoMovieRigidTransform = props.frame(time);
    const read: ITraceProbe = {
      point: props.point(time),
      posture: props.beneath(time),
      sample: {
        transform,
        velocity: stationary,
        angularVelocity: stationary,
        acceleration: stationary,
      },
      local: AutoMovieEngineRigidTransform.prepareLocalPoint(transform),
    };
    probes.set(time, read);
    return read;
  }
  function pose(time: number): IAutoMoviePose {
    const known: IAutoMoviePose | undefined = poses.get(time);
    if (known !== undefined) return known;
    const read: IAutoMoviePose = props.pose(time);
    poses.set(time, read);
    return read;
  }
  type ElbowAt = ReturnType<NonNullable<typeof elbowAt>>;
  const elbows: Map<number, ElbowAt> = new Map();
  function elbowRule(time: number): ElbowAt | undefined {
    if (elbowAt === undefined) return undefined;
    const known: ElbowAt | undefined = elbows.get(time);
    if (known !== undefined) return known;
    const rule: ElbowAt = elbowAt(probe(time).posture, time);
    elbows.set(time, rule);
    return rule;
  }
  let rejected: AutoMovieMotionHumanRefusal | undefined;

  function prepareLay(
    track: IAutoMovieMotionHumanPreparedLimb,
  ): (time: number) => IAutoMovieMotionHumanPosture {
    const lay: ReturnType<typeof prepareLayPreparedLimb> =
      prepareLayPreparedLimb(body, { ...track, source: 0 });
    return (time: number): IAutoMovieMotionHumanPosture => {
      const { posture, sample }: ITraceProbe = probe(time);
      return lay(time, [sample], posture);
    };
  }
  function naturalSurface(laid: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    // The opening pose supplies this point from its wrist and posed digits.
    return AutoMovieEngineRigidTransform.preparePoint(placeWrist(laid))(
      held.offset,
    );
  }

  function tryTurn(
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanPreparedLimb | undefined {
    const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      held.offset,
    );
    // The hold probes one fit key at a time. Its mutable data is local to
    // this candidate and never appears in the returned track.
    const position: number[] = [0, 0, 0];
    const swivel: number[] = [0];
    const twist: number[] = [0];
    const base: IAutoMovieMotionHumanPreparedLimb = {
      type: "limb",
      start,
      end,
      limb,
      input,
      position: { width: 3, degree: 0, times: [start], coefficients: position },
      rotation: {
        width: 4,
        degree: 0,
        times: [start],
        coefficients: [0, 0, 0],
        origins: [rotation.x, rotation.y, rotation.z, rotation.w],
      },
      swivel: { width: 1, degree: 0, times: [start], coefficients: swivel },
      twist: { width: 1, degree: 0, times: [start], coefficients: twist },
    };
    const atWrist = prepareLay(base);
    function key(
      time: number,
      turn: number,
      pronation: number,
      previousWrist?: IAutoMovieVector3,
      branch?: number,
    ): ITraceKey {
      const { point, sample, local }: ITraceProbe = probe(time);
      const type: ITraceKey["type"] = stopped.has(time) ? "stop" : "pass";
      const center: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        lever,
      );
      const rule: ElbowAt | undefined = elbowRule(time);
      const world = rule === undefined
        ? undefined
        : AutoMovieEngineRigidTransform.prepareCompose(sample.transform);
      let trial: ReturnType<ElbowAt["fit"]> | undefined;
      swivel[0] = turn;
      twist[0] = pronation;
      const aim = (goal: IAutoMovieVector3): IAutoMovieVector3 => {
        position[0] = goal.x;
        position[1] = goal.y;
        position[2] = goal.z;
        if (rule === undefined) return local(naturalSurface(atWrist(time)));
        trial = rule.fit(pose(time), world!({ position: goal, rotation }), branch, lay);
        return local(trial.shown.point);

        function lay(seed: IAutoMovieSwivelSeed): IAutoMovieMotionHumanPosture {
          swivel[0] = (seed.swivel * Math.PI) / 180;
          twist[0] = ((seed.twist ?? 0) * Math.PI) / 180;
          return atWrist(time);
        }
      };
      let corrected: ITraceWrist = traceWristAim(
        previousWrist ?? center,
        point,
        touch / 8,
        aim,
      );
      if (corrected.gap > touch / 4 && previousWrist !== undefined)
        corrected = traceWristAim(center, point, touch / 8, aim);
      if (corrected.gap > touch / 4)
        throw traceRefusal(limb, { time, gap: corrected.gap, bound: touch / 4 });
      if (rule !== undefined) {
        // Newton's last probe need not be the retained wrist.
        const actual: IAutoMovieVector3 = aim(corrected.position);
        const gap: number = AutoMovieEngineVector3.distance(actual, point);
        if (gap > touch / 4)
          throw traceRefusal(limb, { time, gap, bound: touch / 4 });
        const problem: string | undefined = rule.problem(
          trial!.laid,
          trial!.shown,
        );
        if (problem !== undefined) throw traceElbowRefusal(limb, time, problem);
      }
      return {
        time,
        type,
        center,
        correction: AutoMovieEngineVector3.subtract(corrected.position, center),
        ...(trial === undefined ? {} : { seed: trial.seed }),
      };
    }

    try {
      const times: number[] = [start];
      for (let index: number = 1; index < anchors.length; ++index) {
        const from: number = anchors[index - 1]!;
        const to: number = anchors[index]!;
        for (const share of [0.25, 0.5, 0.75]) {
          const time: number = from + share * (to - from);
          if (
            time - times.at(-1)! >= HUMAN_PATH_FINEST &&
            to - time >= HUMAN_PATH_FINEST
          )
            times.push(time);
        }
        times.push(to);
      }
      let previous: IAutoMovieSwivelSeed | undefined;
      function naturalSeed(time: number, index: number): IAutoMovieSwivelSeed {
        const { point, sample }: ITraceProbe = probe(time);
        const goal: IHumanLimbKey["goal"] = {
          point: AutoMovieEngineVector3.subtract(point, lever),
          rotation,
          bend: held.elbow,
          reach: "exact",
        };
        const worldGoal: ReturnType<typeof worldHumanLimbGoal> =
          worldHumanLimbGoal(sample.transform, goal);
        const entry: IAutoMoviePose = pose(time);
        context.work?.({ kind: "fit", operation: "fitHumanLimb", command });
        let seed: IAutoMovieSwivelSeed | null;
        try {
          seed = previous === undefined
            ? fit(entry, worldGoal, []).seed
            : continueFit(entry, worldGoal, [], undefined, {
                ...previous,
                tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
              }).seed;
        } catch (error: unknown) {
          if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
          throw new AutoMovieMotionHumanRefusal({
            kind: error.kind,
            axis: `keys[${index}].${error.axis}`,
            value: error.value,
            feasible: error.feasible,
            reason: error.reason,
            fix: error.fix,
          });
        }
        if (seed === null)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: `keys[${index}].goal`,
            value: previous === undefined ? worldGoal.point : goal.point,
            reason: `the ${limb} took no swivel at its key: its chain is not hinged or is degenerate there`,
            fix: "move the goal within the limb's reach, off its root",
          });
        return (previous = seed);
      }
      function angular(
        seeds: readonly IAutoMovieSwivelSeed[],
        times: readonly number[],
        read: (seed: IAutoMovieSwivelSeed) => number,
        angle: boolean,
      ): IAutoMovieMotionHumanPreparedCurve {
        return radiansHumanCurve(
          prepareHumanCurve({
            type: "scalar",
            angle,
            keys: times.map((time, index) => ({
              time,
              type: stopped.has(time) ? "stop" : "pass",
              value: read(seeds[index]!),
            })),
          }),
        );
      }
      function posed(
        seeds: readonly IAutoMovieSwivelSeed[],
        times: readonly number[],
      ): IAutoMovieMotionHumanPreparedLimb {
        return {
          ...base,
          swivel: angular(seeds, times, (seed) => seed.swivel, true),
          // Pronation is a bounded clinical coordinate. The circular swivel's
          // shortest alias can be a full turn outside the wrist chain's ROM.
          twist: angular(seeds, times, (seed) => seed.twist ?? 0, false),
        };
      }
      // Natural traces continue the opening seed and refine only contact.
      // Explicit rules refit the angular channels together with the wrist.
      const natural: IAutoMovieMotionHumanPreparedLimb | undefined =
        elbowAt === undefined
          ? posed(times.map(naturalSeed), times)
          : undefined;
      let branch: number | undefined;
      const naturalTurn = natural === undefined
        ? undefined
        : prepareReadPreparedScalar(natural.swivel);
      const naturalTwist = natural === undefined
        ? undefined
        : prepareReadPreparedScalar(natural.twist);
      const keys: ITraceKey[] = times.map((time: number): ITraceKey => {
        const fitted: ITraceKey = key(
          time,
          naturalTurn?.(time) ?? 0,
          naturalTwist?.(time) ?? 0,
          undefined,
          branch,
        );
        branch ??= fitted.seed?.branch;
        return fitted;
      });
      const admitted: Map<number, ITraceSpan> = new Map();
      const bound: number = touch / 2;
      const boundSquared: number = bound * bound;
      for (;;) {
        const track: IAutoMovieMotionHumanPreparedLimb = traceTrack(
          natural ?? posed(keys.map(({ seed }) => seed!), keys.map(({ time }) => time)),
          keys,
        );
        const lay = prepareLay(track);
        function displayed(time: number): { point: IAutoMovieVector3; problem?: string } {
          const laid: IAutoMovieMotionHumanPosture = lay(time);
          const { local }: ITraceProbe = probe(time);
          const rule: ElbowAt | undefined = elbowRule(time);
          if (rule === undefined) return { point: local(naturalSurface(laid)) };
          const shown = rule.read(laid);
          const problem: string | undefined = rule.problem(laid, shown);
          return {
            point: local(shown.point),
            ...(problem === undefined ? {} : { problem }),
          };
        }
        const inserts: (ITraceMiss & { index: number })[] = [];
        for (let index: number = 1; index < keys.length; ++index) {
          const from: number = keys[index - 1]!.time;
          const to: number = keys[index]!.time;
          const coefficients: readonly number[] = [
            ...spanCoefficients(track.position, index - 1),
            ...(natural === undefined
              ? [
                  ...spanCoefficients(track.swivel, index - 1),
                  ...spanCoefficients(track.twist, index - 1),
                ]
              : []),
          ];
          const known: ITraceSpan | undefined = admitted.get(from);
          if (
            known?.to === to &&
            coefficients.length === known.coefficients.length &&
            coefficients.every(
              (value: number, i: number): boolean => value === known.coefficients[i],
            )
          )
            continue;
          let deepest: number = 1;
          let insert: ITraceMiss | undefined;
          let matched: number = from;
          for (const share of TRACE_PROBE_SHARES) {
            const time: number = from + share * (to - from);
            const expected: IAutoMovieVector3 = probe(time).point;
            const { point: actual, problem } = displayed(time);
            if (problem !== undefined && insert?.elbowProblem === undefined) {
              deepest = Infinity;
              insert = { time, gap: 0, bound, elbowProblem: problem };
            }
            const timed: number = AutoMovieEngineVector3.distance(
              actual,
              expected,
            );
            // Squared distance keeps the local interpolation smooth even
            // where the laid point coincides with the curve. Constrain the
            // closest point to the still-untraversed part of this span.
            const distanceSquared = (t: number): number => {
              const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                actual,
                props.point(t),
              );
              return AutoMovieEngineVector3.dot(delta, delta);
            };
            let at: number = Math.max(matched, time);
            let squared: number = at === time
              ? timed * timed
              : distanceSquared(at);
            if (squared > boundSquared && matched < to) {
              const nearest: ReturnType<typeof refine> = refine(
                distanceSquared,
                matched,
                to,
              );
              if (nearest.value < squared) {
                squared = nearest.value;
                at = nearest.at;
              }
              for (const endpoint of [matched, to]) {
                const endSquared: number = distanceSquared(endpoint);
                if (endSquared >= squared) continue;
                squared = endSquared;
                at = endpoint;
              }
            }
            if (squared <= boundSquared) matched = at;
            const depth: number = Math.min(0, expected.y) - actual.y;
            const contact: number = Math.max(Math.sqrt(squared), depth);
            const timing: number = timed / AutoMovieEngineFilmTolerance.REFINEMENT;
            const score: number = Math.max(timing, contact / bound);
            if (score <= deepest) continue;
            deepest = score;
            insert = timing > contact / bound
              ? { time, gap: timed, bound: AutoMovieEngineFilmTolerance.REFINEMENT }
              : {
                  time,
                  gap: contact,
                  bound,
                  course: {
                    delta: AutoMovieEngineVector3.subtract(actual, props.point(at)),
                    span: to - from,
                    slip: at - time,
                    depth,
                  },
                };
          }
          if (insert !== undefined) inserts.push({ ...insert, index });
          else admitted.set(from, { to, coefficients });
        }
        if (inserts.length === 0) {
          for (const time of natural === undefined
            ? keys.map((key) => key.time)
            : anchors) {
            const { point, problem } = displayed(time);
            const gap: number = AutoMovieEngineVector3.distance(
              point,
              probe(time).point,
            );
            if (gap > bound) throw traceRefusal(limb, { time, gap, bound });
            if (problem !== undefined) throw traceElbowRefusal(limb, time, problem);
          }
          return track;
        }
        // Split all failing spans against the same version of the track.
        const previousWrist: (time: number) => IAutoMovieVector3 =
          prepareReadPreparedVector(track.position);
        const turnAt: (time: number) => number = prepareReadPreparedScalar(
          track.swivel,
        );
        const pronationAt: (time: number) => number = prepareReadPreparedScalar(
          track.twist,
        );
        for (const insert of inserts.reverse()) {
          const from: number = keys[insert.index - 1]!.time;
          const to: number = keys[insert.index]!.time;
          // A wrist may cross a ROM boundary between recorded poses.
          // Keep the existing finer contact lattice at that boundary.
          const finest: number = insert.course === undefined
            ? HUMAN_PATH_FINEST
            : Math.min(
                HUMAN_PATH_FINEST,
                Math.max(TRACE_CONTACT_FINEST, (to - from) / 4),
              );
          const earliest: number = from + finest;
          const latest: number = to - finest;
          if (earliest > latest)
            throw insert.elbowProblem === undefined
              ? traceRefusal(limb, insert)
              : traceElbowRefusal(limb, insert.time, insert.elbowProblem);
          const time: number = Math.min(
            latest,
            Math.max(earliest, insert.time),
          );
          keys.splice(
            insert.index,
            0,
            key(
              time,
              turnAt(time),
              pronationAt(time),
              previousWrist(time),
              branch,
            ),
          );
        }
      }
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
        throw error;
      rejected ??= error;
      return undefined;
    }
  }

  const opening: IAutoMovieMotionHumanPreparedLimb | undefined = tryTurn(
    held.rotation,
  );
  if (opening !== undefined) return opening;

  // Use the un-oriented hand on the middle of the stroke as a second
  // attitude, with the same pole.
  const middle: number = start + (end - start) / 2;
  const { point, sample: { transform: frame } }: ITraceProbe = probe(middle);
  const goal = worldHumanLimbGoal(frame, {
    point: AutoMovieEngineVector3.subtract(
      point,
      AutoMovieEngineQuaternion.rotateVector(held.rotation, held.offset),
    ),
    bend: held.elbow,
    rotation: held.rotation,
  });
  context.work?.({ kind: "fit", operation: "fitHumanLimb", command });
  const rule: ElbowAt | undefined = elbowRule(middle);
  let neutral: IAutoMoviePose;
  try {
    neutral = fit(pose(middle), {
      point: goal.point,
      bend: rule?.bend({ position: goal.point, rotation: goal.rotation! }) ?? goal.bend,
      ...(rule === undefined ? {} : { elbow: "placed" }),
    }, []).pose;
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
      throw error;
    throw rejected ?? error;
  }
  const lower: IAutoMovieQuaternion = body.poseResolution
    .prepareBones([elbow])
    .map(neutral)[AutoMovieEngineBoneIndex[elbow]]!.worldRotation;
  const neutralTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineQuaternion.multiply(
      lower,
      body.chains[limb]!.effectorBaseRotation,
    ),
  );
  const neutralTrack: IAutoMovieMotionHumanPreparedLimb | undefined = tryTurn(
    neutralTurn,
  );
  if (neutralTrack !== undefined) return neutralTrack;
  throw rejected!;
}

interface IHandTraceTrack {
  side: AutoMovieHumanSide;
  surface: IAutoMovieMotionHumanHand.Surface;
  elbow?: IAutoMovieMotionHumanReach.IElbow;
  held: {
    rotation: IAutoMovieQuaternion;
    offset: IAutoMovieVector3;
    elbow: IAutoMovieVector3;
  };
  input: string;
  stops: readonly number[];
  beats?: readonly number[];
  touch: number;
  point: (time: number) => IAutoMovieVector3;
  beneath: (time: number) => IAutoMovieMotionHumanPosture;
  pose: (time: number) => IAutoMoviePose;
  frame: (time: number) => IAutoMovieRigidTransform;
}

interface ITraceProbe {
  point: IAutoMovieVector3;
  posture: IAutoMovieMotionHumanPosture;
  sample: IAutoMovieMotionFrameSample;
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

interface ITraceKey {
  time: number;
  type: "stop" | "pass";
  center: IAutoMovieVector3;
  correction: IAutoMovieVector3;
  seed?: IAutoMovieSwivelSeed;
}

interface ITraceMiss {
  time: number;
  gap: number;
  bound: number;
  elbowProblem?: string;
  course?: {
    delta: IAutoMovieVector3;
    span: number;
    slip: number;
    depth: number;
  };
}

interface ITraceSpan {
  to: number;
  coefficients: readonly number[];
}

interface ITraceWrist {
  position: IAutoMovieVector3;
  gap: number;
}

/** Re-aim a key from its own nominal wrist, measuring the laid hand point. */
function traceWristAim(
  from: IAutoMovieVector3,
  target: IAutoMovieVector3,
  tolerance: number,
  aim: (point: IAutoMovieVector3) => IAutoMovieVector3,
): ITraceWrist {
  let point: IAutoMovieVector3 = from;
  let closest: IAutoMovieVector3 = from;
  let gap: number = Infinity;
  // Same pass budget as the generic contact re-aim in fitHumanLimbContact.
  for (let pass: number = 0; pass < 16; ++pass) {
    const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      aim(point),
    );
    const miss: number = AutoMovieEngineVector3.length(error);
    if (miss >= gap) break;
    closest = point;
    gap = miss;
    if (gap <= tolerance) break;
    point = AutoMovieEngineVector3.add(point, error);
  }
  // A projected wrist can rotate the lever as fast as a positional
  // correction moves it. If the unit-gain iteration stalls, use Newton's
  // local derivative of the same laid point. Accept only a decreasing miss.
  point = closest;
  for (let pass: number = 0; pass < 4 && gap > tolerance; ++pass) {
    const shown: IAutoMovieVector3 = aim(point);
    const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      shown,
    );
    const step: number = 8 * tolerance;
    const x: IAutoMovieVector3 = aimDerivative("x");
    const y: IAutoMovieVector3 = aimDerivative("y");
    const z: IAutoMovieVector3 = aimDerivative("z");
    const yz: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
    const determinant: number = AutoMovieEngineVector3.dot(x, yz);
    if (Math.abs(determinant) < Math.sqrt(Number.EPSILON)) break;
    const update: IAutoMovieVector3 = {
      x: AutoMovieEngineVector3.dot(error, yz) / determinant,
      y: AutoMovieEngineVector3.dot(error, AutoMovieEngineVector3.cross(z, x)) / determinant,
      z: AutoMovieEngineVector3.dot(error, AutoMovieEngineVector3.cross(x, y)) / determinant,
    };
    const next: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, update);
    const miss: number = AutoMovieEngineVector3.distance(aim(next), target);
    if (miss >= gap) break;
    point = next;
    gap = miss;

    function aimDerivative(axis: keyof IAutoMovieVector3): IAutoMovieVector3 {
      const moved: IAutoMovieVector3 = aim({
        ...point,
        [axis]: point[axis] + step,
      });
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(moved, shown),
        1 / step,
      );
    }
  }
  return { position: point, gap };
}

/** Keep the continuous centre and wrist correction on the same fit clock. */
function traceTrack(
  base: IAutoMovieMotionHumanPreparedLimb,
  keys: readonly ITraceKey[],
): IAutoMovieMotionHumanPreparedLimb {
  const nominal: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(({ time, type, center }) => ({ time, type, value: center })),
  });
  const correction: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(({ time, type, correction }) => ({
      time,
      type,
      value: correction,
    })),
  });
  // The two vector curves share knot times, degree and local-second basis.
  const position: IAutoMovieMotionHumanPreparedCurve = {
    ...nominal,
    coefficients: nominal.coefficients.map(
      (coefficient: number, i: number): number => coefficient + correction.coefficients[i]!,
    ),
  };
  return { ...base, position };
}

/** One polynomial segment in the playback curve's local-second basis. */
function spanCoefficients(
  curve: IAutoMovieMotionHumanPreparedCurve,
  index: number,
): readonly number[] {
  const stride: number = curve.width * (curve.degree + 1);
  return curve.coefficients.slice(index * stride, (index + 1) * stride);
}

/** Report the displayed pose that prevented an explicit elbow admission. */
function traceElbowRefusal(
  limb: AutoMovieHumanLimb,
  time: number,
  problem: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "elbow",
    value: time,
    reason: `the ${limb} cannot hold its trace at ${time.toFixed(4)} s: ${problem}`,
    fix: "move the course or choose an elbow rule the hand can keep along it",
  });
}

/** Report the first wrist candidate's unresolved contact or timing bound. */
function traceRefusal(limb: AutoMovieHumanLimb, miss: ITraceMiss): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "path",
    value: miss.gap,
    feasible: { kind: "range", minimum: 0, maximum: miss.bound, unit: "m" },
    reason: `the displayed ${limb} surface misses the timed trace by ${(miss.gap * 1000).toFixed(4)} mm at ${miss.time.toFixed(4)} s` +
      (miss.course === undefined ? "" : courseDetail(miss.course)),
    fix: "place the performer nearer or approach the trace with a different hand turn",
  });
}

/** Local residual at the nearest forward course point, in the path frame. */
function courseDetail(course: NonNullable<ITraceMiss["course"]>): string {
  const { delta, span, slip, depth } = course;
  const micrometres: string = [delta.x, delta.y, delta.z]
    .map((offset: number): string => (offset * 1e6).toFixed(3))
    .join(", ");
  return ` (path-frame residual [${micrometres}]  micrometres; depth ${(depth * 1e6).toFixed(3)}  micrometres; course offset ${(slip * 1000).toFixed(4)} ms in a ${(span * 1000).toFixed(4)} ms span)`;
}

/** Five local halvings beyond the recorded-motion lattice for a material point. */
const TRACE_CONTACT_FINEST: number = HUMAN_PATH_FINEST / 32;

/** AutoKnots quarter probes, plus their intervening eighths near pen rests. */
const TRACE_PROBE_SHARES: readonly number[] = [
  0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875,
];
