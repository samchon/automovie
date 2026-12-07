import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareFrameRead } from "../hand-placement/human-hand/prepareFrameRead";
import type { IHumanTraceLimits } from "./IHumanTraceLimits";
import { humanTraceLimits } from "./humanTraceLimits";
import type { IScreen } from "./prepare-human-trace-swipe/IScreen";
import type { ISwipe } from "./prepare-human-trace-swipe/ISwipe";
import { prepareScreen } from "./prepare-human-trace-swipe/prepareScreen";
import { prepareSwipeTracks } from "./prepare-human-trace-swipe/prepareSwipeTracks";

/** Bind the screen, finger posture and a wrist turn that displays contact. */
export function prepareHumanTraceSwipe(
  context: IAutoMovieMotionHumanActionContext,
  props: ISwipe,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const { side, start, end, duration }: ISwipe = props;
  const hand: `${AutoMovieHumanSide}Hand` = `${side}Hand`;
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  if (
    body.chains[limb] === undefined ||
    entry.holds[side] !== undefined ||
    entry.supports.some((support): boolean => support.part === hand)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "side",
      value: side,
      reason: "the swipe needs a free hand with a prepared arm chain",
      fix: "free the hand or choose the other side",
    });

  const screen: IScreen = prepareScreen(context, props);
  const kinetics: IHumanTraceLimits = humanTraceLimits(context);
  // The stop-to-stop key curve is the Flash-Hogan quintic. Its unit peak
  // speed is 15/8 and its unit peak absolute acceleration is 10/sqrt(3).
  const minimum: number = Math.max(
    ((15 / 8) * screen.distance) / kinetics.limit.velocity,
    Math.sqrt(
      ((10 / Math.sqrt(3)) * screen.distance) / kinetics.limit.acceleration,
    ),
  );
  if (start < 0 || end > duration || end - start < minimum)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end - start,
      feasible: { kind: "range", minimum, maximum: null, unit: "s" },
      reason: "the swipe needs a window within the action that meets both trace rate limits",
      fix: "lengthen the contact window or shorten the swipe",
    });
  if (
    props.travel !== undefined &&
    (props.travel[0] < 0 ||
      start <= props.travel[0] ||
      props.travel[1] <= end ||
      duration < props.travel[1])
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "travel",
      value: props.travel,
      reason: "the approach and withdrawal must strictly surround contact within the action",
      fix: "give one instant before contact and one after it",
    });

  const digits: IAutoMovieJointPose[] = Object.entries(
    HumanHandShape(side, "flat"),
  ).map(
    ([bone, angles]): IAutoMovieJointPose =>
      body.projection.values(bone as AutoMovieHumanoidBone, ...angles!),
  );
  const pad: ReturnType<typeof prepareFrameRead> =
    prepareFrameRead(body, side, "indexPad", "flat");
  // Measure the visible pad using the same projected angles written below.
  const readPad: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    pad.requiredBones(),
  );
  const posed: IAutoMovieResolvedBones = readPad({
    skeleton: body.skeleton.id,
    root: null,
    joints: digits,
  });
  const wrist: IAutoMovieResolvedBone = posed[AutoMovieEngineBoneIndex[hand]]!;
  const surface: IAutoMovieMotionHumanHand.IFrame = pad.read(posed);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    wrist.worldRotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(surface.point, wrist.worldPosition),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    surface.normal,
  );
  const { arm, fingers } = prepareSwipeTracks(context, props, screen, {
    pad,
    digits,
    offset,
    normal,
    readPad,
  });
  return prepareHumanPart({
    tracks: [arm, ...fingers],
    contacts: [
      {
        kind: "bear",
        part: hand,
        region: side === "left" ? "indexPadLeft" : "indexPadRight",
        support: { kind: "prop", subject: props.screen.entity },
        load: 0,
        start: start / duration,
        end: end / duration,
      },
    ],
    defaults: kinetics.uses,
  });
}
