import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieQuaternion,
  IAutoMovieResolveBalanceOutcome,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import type { IHumanBalanceReadingPlaced } from "../balance-reading/IHumanBalanceReadingPlaced";
import { prepareHumanBalanceReadingPlacement } from "../balance-reading/prepareHumanBalanceReadingPlacement";
import { HUMAN_POSTURE_KNEE } from "../body-kinematics/HUMAN_POSTURE_KNEE";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanPostureShort } from "../jump/prepareHumanPostureShort";
import { prepareHumanLegArc } from "../limb-chain-placement/prepareHumanLegArc";
import { walkLongestStep } from "../locomotion/walkLongestStep";
import type { IHumanLegKey } from "../prepared-tracks/IHumanLegKey";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import type { ICaptureFoot } from "./ICaptureFoot";
import type { ICaptureStep } from "./ICaptureStep";
import type { ICaptureStood } from "./ICaptureStood";
import type { ICaptureSwing } from "./ICaptureSwing";

/**
 * Catches a push with capture steps: when the impulse carries the
 * extrapolated centre of mass outside the support, the feet step to where it
 * can be caught; when the base absorbs it, nothing moves.
 */
export function stepCapture<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.ICapture<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const step: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "step.length" });
  const clearance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "step.clearance" });
  const period: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "step.period" });
  const margin: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "balance.margin" });
  const defaults: IAutoMovieMotionHumanDefault.IUse[] = [
    step.use,
    clearance.use,
    period.use,
    margin.use,
  ];
  const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
    context.entry.feet;
  if (!feet.left.planted || !feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "impulse",
      value: "unplanted",
      reason: "capture steps start from a stance on both feet",
      fix: "enter the act standing on both feet",
    });
  const total: number = props.phases.end;
  const start: number = props.phases.time(props.time);
  const body: IAutoMovieMotionHumanBody = context.body;
  const placed: IHumanBalanceReadingPlaced =
    prepareHumanBalanceReadingPlacement(body)(context.entry.posture);
  const floor: number =
    placed.base.reduce(
      (sum: number, point: IAutoMovieVector3): number => sum + point.y,
      0,
    ) / placed.base.length;
  const hip: number =
    (body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.y +
      body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!.y) /
    2;
  const outcome: IAutoMovieResolveBalanceOutcome.IOutcome =
    AutoMovieEngineKinematics.prepareResolveAutoMovieBalanceOutcome({
      mass: body.massModel.mass,
      length: placed.centre.y - floor,
      reach: Math.min(step.value, walkLongestStep() * hip),
      margin: margin.value,
      step: period.value,
    })({
      centre: placed.centre,
      velocity: ZERO,
      impulse: props.impulse,
      support: placed.base,
    });
  if (outcome.outcome === "fall")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "impulse",
      value: Math.hypot(props.impulse.x, props.impulse.z),
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: outcome.bounds.step,
        unit: "newton-seconds",
      },
      reason: `the push carries the extrapolated centre beyond what capture steps reach`,
      fix: "use a fall, or a smaller impulse",
    });
  if (outcome.outcome === "absorb" || outcome.steps.length === 0)
    return prepareHumanPart({ defaults });
  if (start + outcome.steps.length * period.value > total + 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: props.time,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: total - outcome.steps.length * period.value,
        unit: "seconds",
      },
      reason: `${outcome.steps.length} capture steps take ${(outcome.steps.length * period.value).toFixed(3)} s after the push, past the act's end`,
      fix: "push earlier or lengthen the act",
    });
  // Each step swings the foot nearer its landing first, then the other,
  // alternating, one per period from the push; a swing's foot keeps its
  // rotation and lands with its sole on the floor at the landing.
  // With each swing go the places both feet stand at once it has landed.
  const entered: ICaptureStood = {
    time: start,
    left: { ankle: feet.left.ankle, rotation: feet.left.rotation },
    right: { ankle: feet.right.ankle, rotation: feet.right.rotation },
  };
  const soles: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "sole")(),
    right: prepareHumanFootOffset(body, "right", "sole")(),
  };
  const steps: readonly ICaptureStep[] = outcome.steps.reduce(
    (
      earlier: readonly ICaptureStep[],
      landing: IAutoMovieVector3,
      index: number,
    ): readonly ICaptureStep[] => {
      const before: ICaptureStep | undefined = earlier.at(-1);
      const stood: ICaptureStood = before?.stood ?? entered;
      const left: boolean =
        before === undefined
          ? AutoMovieEngineVector3.horizontalDistance(
              feet.left.ankle,
              landing,
            ) <=
            AutoMovieEngineVector3.horizontalDistance(
              feet.right.ankle,
              landing,
            )
          : before.swing.side === "right";
      const side: AutoMovieHumanSide = left ? "left" : "right";
      const departure: IAutoMovieMotionHumanFoot.IPlacement = left
        ? stood.left
        : stood.right;
      const arrival: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.subtract(
          { x: landing.x, y: floor, z: landing.z },
          AutoMovieEngineQuaternion.rotateVector(
            departure.rotation,
            soles[side],
          ),
        ),
        rotation: departure.rotation,
      };
      const time: number = start + (index + 1) * period.value;
      return [
        ...earlier,
        {
          swing: {
            side,
            start: start + index * period.value,
            end: time,
            departure,
            arrival,
          },
          stood: left
            ? { time, left: arrival, right: stood.right }
            : { time, left: stood.left, right: arrival },
        },
      ];
    },
    [],
  );
  const swings: readonly ICaptureSwing[] = steps.map(
    (step: ICaptureStep): ICaptureSwing => step.swing,
  );
  const moves: readonly ICaptureFoot[] = [
    {
      side: "left",
      part: "leftFoot",
      swings: swings.filter(
        (swing: ICaptureSwing): boolean => swing.side === "left",
      ),
    },
    {
      side: "right",
      part: "rightFoot",
      swings: swings.filter(
        (swing: ICaptureSwing): boolean => swing.side === "right",
      ),
    },
  ];
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    feet.left.ankle,
    feet.right.ankle,
  )(0.5);
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const heading: IAutoMovieQuaternion = humanPostureHeading(
    context.entry.posture,
  );
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    prepareHipJoints(body)(root, heading, context.entry.posture.joints.hips);
  const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> =
    prepareHumanPostureShort(body)(HUMAN_POSTURE_KNEE);
  return prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start,
        end: total,
        position: [
          { type: "stop", time: start, value: root },
          ...steps.map(({ stood }): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
              stood.left.ankle,
              stood.right.ankle,
            )(0.5);
            const moved: IAutoMovieVector3 = {
              x: middle.x - origin.x,
              y: 0,
              z: middle.z - origin.z,
            };
            const leftDrop: number = short(
              AutoMovieEngineVector3.add(hips.left, moved),
              stood.left.ankle,
            );
            const rightDrop: number = short(
              AutoMovieEngineVector3.add(hips.right, moved),
              stood.right.ankle,
            );
            if (leftDrop === -Infinity || rightDrop === -Infinity)
              throw new AutoMovieMotionHumanRefusal({
                kind: "reach",
                axis: "impulse",
                value: props.impulse,
                reason: `the landing at ${stood.time} s puts a planted ankle beyond its hip's horizontal reach`,
                fix: "use a fall, or a smaller push",
              });
            return {
              type: "stop",
              time: stood.time,
              value: {
                x: root.x + moved.x,
                y: root.y - Math.max(0, leftDrop, rightDrop),
                z: root.z + moved.z,
              },
            };
          }),
        ],
        rotation: [{ type: "stop", time: start, value: heading }],
      }),
      ...moves.map(
        ({ side, swings: own }: ICaptureFoot): IAutoMovieMotionHumanPreparedLimb => {
          const first: ICaptureSwing | undefined = own[0];
          const keys: IHumanLegKey[] = own.flatMap(
            (swing: ICaptureSwing): IHumanLegKey[] => {
              const apex: IAutoMovieMotionHumanFoot.IPlacement =
                prepareHumanLegArc(
                  swing.departure,
                  swing.arrival,
                  clearance.value,
                )(0.5);
              return [
                {
                  type: "stop",
                  time: swing.start,
                  ankle: swing.departure.ankle,
                  rotation: swing.departure.rotation,
                },
                {
                  type: "pass",
                  time: (swing.start + swing.end) / 2,
                  ankle: apex.ankle,
                  rotation: apex.rotation,
                },
                {
                  type: "stop",
                  time: swing.end,
                  ankle: swing.arrival.ankle,
                  rotation: swing.arrival.rotation,
                },
              ];
            },
          );
          const last: ICaptureSwing | undefined = own.at(-1);
          return prepareHumanLegTrack(context, {
            side,
            start,
            end: total,
            ...(first === undefined ? {} : { settled: first.end }),
            keys: [
              ...(first?.start === start
                ? []
                : [{
                    type: "stop" as const,
                    time: start,
                    ankle: entered[side].ankle,
                    rotation: entered[side].rotation,
                  }]),
              ...keys,
              ...(last !== undefined && last.end < total
                ? [
                    {
                      type: "stop" as const,
                      time: total,
                      ankle: last.arrival.ankle,
                      rotation: last.arrival.rotation,
                    },
                  ]
                : []),
            ],
          });
        },
      ),
    ],
    contacts: moves.flatMap(
      ({
        part,
        swings: own,
      }: ICaptureFoot): IAutoMovieMotionHumanPreparedContact[] =>
        // A foot stands from the act's start or its last landing until it
        // next lifts, or the act ends.
        [...own, undefined]
          .map(
            (
              next: ICaptureSwing | undefined,
              i: number,
            ): IAutoMovieMotionHumanPreparedContact => ({
              part,
              kind: "plant",
              support: { kind: "ground" },
              start: (i === 0 ? 0 : own[i - 1]!.end) / total,
              end: (next?.start ?? total) / total,
            }),
          )
          .filter(
            (window: IAutoMovieMotionHumanPreparedContact): boolean =>
              window.end > window.start,
          ),
    ),
    events: swings.map(
      (swing: ICaptureSwing, index: number): IAutoMovieMotionEvent => ({
        name: `capture${index + 1}`,
        time: swing.end,
      }),
    ),
    defaults,
  });
}
