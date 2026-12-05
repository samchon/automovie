import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionManner,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineBoneIndex } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionManner } from "../phase-clock/motionManner";
import { motionClockSequence } from "../phase-clock/motionClockSequence";
import { motionClockRepeat } from "../phase-clock/motionClockRepeat";
import { motionMannerTime } from "../phase-clock/motionMannerTime";
import { motionClock } from "../phase-clock/motionClock";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { exerciseBottom } from "./exerciseBottom";
import { humanTrunkPoseCrouch } from "../trunk-pose/humanTrunkPoseCrouch";
import { EXERCISE_PITCH } from "./EXERCISE_PITCH";
import { humanBasePlants } from "../stance-preparation/humanBasePlants";
import { planExerciseLunge } from "./planExerciseLunge";
import { prepareHumanLegPhraseBetween } from "../leg-placement/prepareHumanLegPhraseBetween";
import { placeHumanLeg } from "../limb-chain-placement/placeHumanLeg";
import { prepareHumanPlacedGrid } from "../stretching/prepareHumanPlacedGrid";
import { humanPlacedArm } from "../arm-trajectory/humanPlacedArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../stance-preparation/humanBaseStill";
import { fromClock as humanPhysicsFromClock } from "../law/human-physics/fromClock";
import { unsupported as humanPhysicsUnsupported } from "../law/human-physics/unsupported";
import { declared as humanPhysicsDeclared } from "../law/human-physics/declared";

/**
 * Plan an exercise.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the count is not a positive whole number or a
 * tempo span is negative.
 */
export function exercisePlan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanExercise.IParams = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] = body.measure;
  const reps: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    p.count ?? 3,
  );
  const tempo: IAutoMovieMotionHumanExercise.ITempo = p.tempo ?? {
    eccentricDuration: 2,
    bottomPauseDuration: 0,
    concentricDuration: 1,
  };
  const eccentricSeconds: number = AutoMovieMotionHumanRefusal.Bound.least(
    "tempo",
    tempo.eccentricDuration,
    0,
    "s",
  );
  const bottomPauseSeconds: number = AutoMovieMotionHumanRefusal.Bound.least(
    "tempo",
    tempo.bottomPauseDuration,
    0,
    "s",
  );
  const concentricSeconds: number = AutoMovieMotionHumanRefusal.Bound.least(
    "tempo",
    tempo.concentricDuration,
    0,
    "s",
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const top: number = 0.3;
  const timed: IAutoMovieMotionClock = motionClockSequence([
    ...motionClockRepeat(
      [
        { name: "eccentricStart", duration: eccentricSeconds },
        { name: "bottom", duration: bottomPauseSeconds },
        { name: "concentricStart", duration: concentricSeconds },
        { name: "top", duration: top },
      ],
      reps,
    ),
  ]);
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClock(timed.end, [
      ...timed.instants,
      { name: "relax", time: timed.end },
    ]),
    modifiers,
    { holds: [] },
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const stance: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = {
    left: {
      ankle: context.entry.feet.left.ankle,
      rotation: context.entry.feet.left.rotation,
    },
    right: {
      ankle: context.entry.feet.right.ankle,
      rotation: context.entry.feet.right.rotation,
    },
  };
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  };
  const framePoint: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint(frame);
  const forward: IAutoMovieVector3 = framePoint({ x: 0, y: 0, z: 1 });
  const left: IAutoMovieVector3 = framePoint({ x: 1, y: 0, z: 0 });
  const lead: AutoMovieHumanSide = p.side ?? "right";
  const trail: AutoMovieHumanSide = lead === "right" ? "left" : "right";
  // The ratio of the way into repetition i's low (or open) position.
  const envelopes: ((t: number) => number)[] = Array.from(
    { length: reps },
    (_: unknown, index: number): ((t: number) => number) =>
      clock.envelope(
        [`eccentricStart${index + 1}`, `bottom${index + 1}`],
        [`concentricStart${index + 1}`, `top${index + 1}`],
      ),
  );
  function any(t: number): number {
    let w: number = 0;
    for (const envelope of envelopes) w = Math.max(w, envelope(t));
    return w;
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];

  // A foot's plant windows between the spans it travels in, as ratios of
  // the duration: it bears from the start, between its moves and to the
  // end, a window of no length left out.
  function ratioOf(instant: string): number {
    return clock.time(instant) / clock.end;
  }
  function plant(
    part: PlanPlantPart,
    moves: readonly (readonly [number, number])[],
  ): IAutoMovieMotionHumanContactWindow[] {
    const windows: IAutoMovieMotionHumanContactWindow[] = [];
    let from: number = 0;
    for (const [start, end] of [...moves, [1, 1] as const]) {
      if (start > from)
        windows.push({
          part,
          kind: "plant",
          start: from,
          end: start,
          support: { kind: "ground" },
        });
      from = Math.max(from, end);
    }
    return windows;
  }
  function shifted(
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    by: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: AutoMovieEngineVector3.add(placement.ankle, by),
      rotation: placement.rotation,
    };
  }
  function root(
    offset: (t: number) => IAutoMovieVector3,
  ): IAutoMovieMotionHumanPrimitive {
    return {
      channels: ["root"],
      reads: ["root"],
      start: 0,
      end: clock.end,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, offset(t)),
      }),
    };
  }

  const window: IAutoMovieMotionHumanBalance.Window = humanPhysicsFromClock(
    p,
    p.kind === "squat" ? { balance: { by: "hips" } } : {},
    context.offset,
    clock,
    context.time,
  );
  if (window !== null && p.kind !== "squat")
    humanPhysicsUnsupported(
      window.by,
      "only the squat exercise has a planted hip counterbalance",
    );
  switch (p.kind) {
    case "squat": {
      const depth: IAutoMovieMotionHumanExercise.Depth = p.depth ?? "parallel";
      const hips: ReturnType<ReturnType<typeof prepareHipJoints>> =
        prepareHipJoints(body)(
          entry.root,
          humanPostureHeading(entry),
          entry.joints.hips,
        );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(hips.left, hips.right),
          AutoMovieEngineVector3.add(stance.left.ankle, stance.right.ankle),
        ),
        0.5,
      );
      const bottom: ReturnType<typeof exerciseBottom> = exerciseBottom(
        m,
        depth,
        modifiers.extent,
      );
      // Carry the real entry stance at zero intensity. At full intensity the
      // two leg angles determine both components of the hip displacement.
      const remaining: number = Math.max(0, 1 - modifiers.extent);
      const drop: number = Math.max(
        0,
        offset.y - bottom.height - (offset.y - m.shank - m.thigh) * remaining,
      );
      const back: number =
        (1 - remaining) * AutoMovieEngineVector3.dot(offset, forward) -
        bottom.forward;
      for (let i: number = 1; i <= reps; i++)
        primitives.push(
          humanTrunkPoseCrouch(
            {
              body,
              standing: entry,
              clock,
              rise: [`eccentricStart${i}`, `bottom${i}`],
              fall: [`concentricStart${i}`, `top${i}`],
              depth: drop,
              back,
              pitch: EXERCISE_PITCH[depth] * modifiers.extent,
            },
            window,
          ),
        );
      contacts.push(...humanBasePlants());
      break;
    }
    case "lunge": {
      const lunge: ReturnType<typeof planExerciseLunge> = planExerciseLunge({
        body,
        entry,
        stance,
        forward,
        lead,
        any,
        extent: modifiers.extent,
        duration: clock.end,
      });
      primitives.push(...lunge.primitives);
      contacts.push(...lunge.contacts);
      break;
    }
    case "highKnees": {
      const aboutRoot: ReturnType<typeof prepareHumanFramePoint> =
        prepareHumanFramePoint({ origin: entry.root, yaw: entry.yaw });
      function raised(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanFoot.IPlacement {
        const hip: IAutoMovieVector3 = aboutRoot(
          body.rest[
            side === "left"
              ? AutoMovieEngineBoneIndex.leftUpperLeg
              : AutoMovieEngineBoneIndex.rightUpperLeg
          ]!,
        );
        return {
          ankle: AutoMovieEngineVector3.add(
            { x: hip.x, y: hip.y - m.shank, z: hip.z },
            AutoMovieEngineVector3.scale(forward, m.thigh * modifiers.extent),
          ),
          rotation: stance[side].rotation,
        };
      }
      function sideOf(i: number): AutoMovieHumanSide {
        return i % 2 === 1 ? lead : trail;
      }
      function prepareLifted(side: AutoMovieHumanSide): (t: number) => number {
        const own: ((t: number) => number)[] = envelopes.filter(
          (_: (t: number) => number, index: number): boolean =>
            sideOf(index + 1) === side,
        );
        return (t: number): number => {
          let w: number = 0;
          for (const envelope of own) w = Math.max(w, envelope(t));
          return w;
        };
      }
      const lifted: Record<AutoMovieHumanSide, (t: number) => number> = {
        left: prepareLifted("left"),
        right: prepareLifted("right"),
      };
      const half: number =
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            stance.left.ankle,
            stance.right.ankle,
          ),
        ) / 2;
      primitives.push(
        root((t: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.scale(
            left,
            half * (lifted.right(t) - lifted.left(t)),
          ),
        ),
      );
      for (const side of ["left", "right"] as const) {
        const knee: IAutoMovieMotionHumanFoot.IPlacement = raised(side);
        const between: ReturnType<typeof prepareHumanLegPhraseBetween> =
          prepareHumanLegPhraseBetween(stance[side], knee);
        primitives.push(
          placeHumanLeg({
            body,
            side,
            start: 0,
            end: clock.end,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement =>
              between(lifted[side](t)),
            planted: (t: number): boolean => lifted[side](t) <= 0,
          }),
        );
      }

      // Each foot bears except over its own repetitions, from their
      // lowering's start to their top.
      for (const side of ["left", "right"] as const) {
        const moves: [number, number][] = [];
        for (let i: number = 1; i <= reps; i++)
          if (sideOf(i) === side)
            moves.push([ratioOf(`eccentricStart${i}`), ratioOf(`top${i}`)]);
        contacts.push(
          ...plant(side === "left" ? "leftFoot" : "rightFoot", moves),
        );
      }
      break;
    }
    case "jumpingJack": {
      const width: number = 1.5 * m.shoulderHalfWidth * modifiers.extent;

      // The hop lifts the root and both travelling feet alike, so the
      // legs keep their length while the feet are off the floor.
      function hop(ratio: number): number {
        return 0.04 * 4 * ratio * (1 - ratio);
      }
      primitives.push(
        root(
          (t: number): IAutoMovieVector3 => ({ x: 0, y: hop(any(t)), z: 0 }),
        ),
      );
      for (const side of ["left", "right"] as const) {
        const out: IAutoMovieMotionHumanFoot.IPlacement = shifted(
          stance[side],
          AutoMovieEngineVector3.scale(
            left,
            (side === "left" ? 1 : -1) *
              Math.max(
                0,
                width -
                  Math.abs(
                    AutoMovieEngineVector3.dot(
                      AutoMovieEngineVector3.subtract(
                        stance[side].ankle,
                        entry.root,
                      ),
                      left,
                    ),
                  ),
              ),
          ),
        );
        const between: ReturnType<typeof prepareHumanLegPhraseBetween> =
          prepareHumanLegPhraseBetween(stance[side], out);
        const gridAt: ReturnType<typeof prepareHumanPlacedGrid> =
          prepareHumanPlacedGrid(body, side, {
            height: "overhead",
            lateral: "outside",
            distance: "close",
          });
        primitives.push(
          placeHumanLeg({
            body,
            side,
            start: 0,
            end: clock.end,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement => {
              const ratio: number = any(t);
              const placed: IAutoMovieMotionHumanFoot.IPlacement =
                between(ratio);
              return {
                ...placed,
                ankle: { ...placed.ankle, y: placed.ankle.y + hop(ratio) },
              };
            },
            planted: (t: number): boolean => {
              const ratio: number = any(t);
              return ratio <= 0 || ratio >= 1;
            },
          }),
          ...humanPlacedArm({
            body,
            side,
            start: 0,
            end: clock.end,
            rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
            weight: any,
            place: (posture: IAutoMovieMotionHumanPosture) => ({
              point: gridAt(posture),
              facing: prepareHumanFramePoint({
                origin: { x: 0, y: 0, z: 0 },
                yaw: posture.yaw,
              })({ x: side === "left" ? -1 : 1, y: 0, z: 0 }),
            }),
            bend: "raised",
          }),
        );
      }

      // Both feet bear while closed and while open, and travel in the
      // jumps out and in.
      const moves: [number, number][] = [];
      for (let i: number = 1; i <= reps; i++)
        moves.push(
          [ratioOf(`eccentricStart${i}`), ratioOf(`bottom${i}`)],
          [ratioOf(`concentricStart${i}`), ratioOf(`top${i}`)],
        );
      contacts.push(...plant("leftFoot", moves), ...plant("rightFoot", moves));
      break;
    }
  }
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseStill(clock.end, entry, contacts),
    clock,
    primitives,
  });
  return { ...plan, ...humanPhysicsDeclared(context.params, window) };
}

/**
 * The alternatives of `PlanPlantPart`'s site.
 */
type PlanPlantPart = "leftFoot" | "rightFoot";
