import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionManner,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";

import { STRETCH_HOLD } from "./STRETCH_HOLD";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STRETCH_INTENSITY } from "./STRETCH_INTENSITY";
import { motionManner } from "../../compose/internal/motionManner";
import { stretchTimetable } from "./stretchTimetable";
import { planStretchHoldClock } from "./planStretchHoldClock";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { prepareHumanLegPhraseBetween } from "../../compose/internal/prepareHumanLegPhraseBetween";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { humanHeadTilt } from "../../compose/internal/humanHeadTilt";
import { prepareHumanRangeDegrees } from "../reach-range/prepareHumanRangeDegrees";
import { stretchCrossBodyArms } from "./stretchCrossBodyArms";
import { humanJointsPulse } from "../../compose/internal/humanJointsPulse";
import { stretchOverheadPlace } from "./stretchOverheadPlace";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { stretchQuadriceps } from "./stretchQuadriceps";
import { prepareHumanPlacedJoint } from "../../compose/internal/prepareHumanPlacedJoint";
import { STRETCH_KNEE } from "./STRETCH_KNEE";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanTouchEffectorPad } from "../touch-placement/prepareHumanTouchEffectorPad";
import { prepareHumanPlacedGrid } from "../../compose/internal/prepareHumanPlacedGrid";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";

/**
 * Plan a stretch.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the hold is negative.
 */
export function planStretch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanStretch.IParams = context.params;
  const hold: number = p.hold ?? STRETCH_HOLD;
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  const level: AutoMovieMotionHumanRangeLevel =
    STRETCH_INTENSITY[p.depth ?? "moderate"];
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const clock: IAutoMovieMotionClock = stretchTimetable(hold, modifiers);
  function build(
    local: IAutoMovieMotionClock,
    prepared: boolean = false,
  ): IAutoMovieMotionHumanActionPlan {
    return compose(context, p, modifiers, level, local, prepared);
  }
  return planStretchHoldClock(context, clock, build);
}

/**
 * Build the native stretch's own writers over the given phase clock.
 */
function compose(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  p: IAutoMovieMotionHumanStretch.IParams,
  modifiers: IAutoMovieMotionManner.IModifiers,
  level: AutoMovieMotionHumanRangeLevel,
  clock: IAutoMovieMotionClock,
  prepared: boolean,
): IAutoMovieMotionHumanActionPlan {
  const body = context.body;
  const m = body.measure;
  const weight: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const side: AutoMovieHumanSide = p.side ?? "right";
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const sign: number = side === "left" ? 1 : -1;
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  };
  const framePoint: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint(frame);
  const forward: IAutoMovieVector3 = framePoint({ x: 0, y: 0, z: 1 });
  const leftward: IAutoMovieVector3 = framePoint({ x: 1, y: 0, z: 0 });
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
  function rest(
    s: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmAngles.IAngles {
    return prepareHumanArmAnglesAngles(s)(context.entry.pose);
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  let contacts: IAutoMovieMotionHumanContactWindow[] = humanBasePlants();
  function facing(
    posture: IAutoMovieMotionHumanPosture,
    local: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: posture.yaw,
    })(local);
  }

  // The hips carried over the standing foot, for the one-leg poses.
  function over(standing: AutoMovieHumanSide): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      leftward,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(stance[standing].ankle, entry.root),
        leftward,
      ),
    );
  }
  function balance(
    standing: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPrimitive {
    const offset: IAutoMovieVector3 = over(standing);
    const envelope: (t: number) => number = clock.envelope(
      ["start", "shifted"],
      ["lowered", "end"],
    );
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
        root: AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineVector3.scale(offset, envelope(t)),
        ),
      }),
    };
  }
  const raising: (t: number) => number = clock.envelope(
    ["shifted", "reachEnd"],
    ["release", "lowered"],
  );
  function lifted(
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ): IAutoMovieMotionHumanPrimitive {
    const between: ReturnType<typeof prepareHumanLegPhraseBetween> =
      prepareHumanLegPhraseBetween(stance[side], placement);
    return placeHumanLeg({
      body,
      side,
      start: 0,
      end: clock.end,
      placement: (
        _: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanFoot.IPlacement => between(raising(t)),
      planted: (t: number): boolean => raising(t) <= 0,
    });
  }

  // The standing foot bears throughout; the lifted one until it leaves the
  // floor and again once it is set down.
  function standingOn(
    standing: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanContactWindow[] {
    return [
      {
        part: standing === "left" ? "leftFoot" : "rightFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      {
        part: side === "left" ? "leftFoot" : "rightFoot",
        kind: "plant",
        start: 0,
        end: clock.time("shifted") / clock.end,
        support: { kind: "ground" },
      },
      {
        part: side === "left" ? "leftFoot" : "rightFoot",
        kind: "plant",
        start: clock.time("lowered") / clock.end,
        end: 1,
        support: { kind: "ground" },
      },
    ];
  }
  const overOther: IAutoMovieVector3 = over(other);
  const hip: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: AutoMovieEngineVector3.add(entry.root, overOther),
    yaw: entry.yaw,
  })(
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperLeg
        : AutoMovieEngineBoneIndex.rightUpperLeg
    ]!,
  );

  switch (p.kind) {
    case "neckSide":
      primitives.push(
        humanHeadTilt(
          clock,
          ["start", "ready"],
          ["relax", "end"],
          -sign *
            prepareHumanRangeDegrees("neck", "abduction")(level) *
            modifiers.extent,
        ),
      );
      break;
    case "crossBody":
      primitives.push(
        ...stretchCrossBodyArms({
          body,
          side,
          duration: clock.end,
          rest,
          weight,
          forward,
          yaw: entry.yaw,
        }),
      );
      break;
    case "overheadSide": {
      // The bend is the spine's: a pelvis rolled with it would take the
      // hip joints off the planted legs.
      const abduction: Record<
        ComposeBendBone,
        ReturnType<typeof prepareHumanRangeDegrees>
      > = {
        spine: prepareHumanRangeDegrees("spine", "abduction"),
        chest: prepareHumanRangeDegrees("chest", "abduction"),
      };
      function bend(bone: ComposeBendBone): [number, number, number] {
        return [0, -sign * abduction[bone](level) * modifiers.extent, 0];
      }
      primitives.push(
        humanJointsPulse(clock, ["start", "ready"], ["relax", "end"], {
          spine: bend("spine"),
          chest: bend("chest"),
        }),
      );
      const place: ReturnType<typeof stretchOverheadPlace> =
        stretchOverheadPlace(body, entry, prepared);
      for (const s of ["left", "right"] as const)
        primitives.push(
          ...humanPlacedArm({
            body,
            side: s,
            start: 0,
            end: clock.end,
            rest: rest(s),
            weight,
            place: place(s),
            bend: "raised",
          }),
        );
      break;
    }
    case "quadriceps": {
      const ankle: IAutoMovieVector3 = stretchQuadriceps({
        body,
        side,
        hip,
        shoulder: prepareHumanPlacedJoint(
          body,
          side === "left" ? "leftUpperArm" : "rightUpperArm",
        )({
          ...entry,
          root: AutoMovieEngineVector3.add(entry.root, overOther),
        }),
        forward,
        least: STRETCH_KNEE,
      });
      const placement: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle,
        rotation: HumanFootRotation(entry.yaw, -60),
      };
      primitives.push(
        balance(other),
        lifted(placement),
        ...humanPlacedArm({
          body,
          side,
          start: 0,
          end: clock.end,
          rest: rest(side),
          weight,
          surface: "grip",
          shape: "fist",
          place: (posture: IAutoMovieMotionHumanPosture) => ({
            point: ankle,
            facing: facing(posture, { x: 0, y: 0, z: -1 }),
          }),
          bend: "behind",
        }),
      );
      contacts = standingOn(other);
      break;
    }
    case "tree": {
      const calf: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        stance[other].ankle,
        {
          x: 0,
          y: 0.6 * m.shank,
          z: 0,
        },
      );
      const placement: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.add(
          calf,
          AutoMovieEngineVector3.scale(
            leftward,
            sign * (m.shankRadius + m.ankleHeight),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.prepareAxisAngle(forward)(sign * 90),
          HumanFootRotation(entry.yaw - sign * 45, 0),
        ),
      };
      primitives.push(balance(other), lifted(placement));
      for (const s of ["left", "right"] as const) {
        const pad: number = prepareHumanTouchEffectorPad(body, s)({
          surface: "palm",
          shape: "flat",
        });
        const gridAt: ReturnType<typeof prepareHumanPlacedGrid> =
          prepareHumanPlacedGrid(body, s, {
            height: "chest",
            lateral: "centre",
            distance: "near",
          });
        primitives.push(
          ...humanPlacedArm({
            body,
            side: s,
            start: 0,
            end: clock.end,
            rest: rest(s),
            weight,
            place: (posture: IAutoMovieMotionHumanPosture) => ({
              point: AutoMovieEngineVector3.add(
                gridAt(posture),
                facing(posture, {
                  x: (s === "left" ? 1 : -1) * pad,
                  y: 0,
                  z: 0,
                }),
              ),
              facing: facing(posture, {
                x: s === "left" ? -1 : 1,
                y: 0,
                z: 0,
              }),
              forward: { x: 0, y: 1, z: 0 },
            }),
            bend: "front",
          }),
        );
      }
      contacts = standingOn(other);
      break;
    }
  }
  return composeMotionHumanAction({
    base: humanBaseStill(clock.end, entry, contacts),
    clock,
    primitives,
    contact: "reachEnd",
  });
}

/**
 * The alternatives of `ComposeBendBone`'s site.
 */
type ComposeBendBone = "spine" | "chest";
