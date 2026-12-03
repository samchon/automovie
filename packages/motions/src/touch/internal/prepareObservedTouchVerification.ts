import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Verify the observed stroke's closing contact on the displayed take. */
export function prepareObservedTouchVerification(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  goal: IAutoMovieMotionHumanEffectorGoal,
  strokeEnd: number,
): IAutoMovieMotionHumanPreparedPart {
  const label: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const surfaceFrame: IAutoMovieHumanoidSurfaces.IFrame =
    surface === "palm" || surface === "fist"
      ? context.body.surfaces.sockets[`${surface}${label}`]
      : humanFrameScope.surface(context.body, `${surface}${label}`);
  const pointOn: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    surfaceFrame,
  );
  const bone: number = AutoMovieEngineBoneIndex[surfaceFrame.bone];
  const target: IAutoMovieMotionFrameTarget = goal.target;
  const nearest: INearestPatch | undefined =
    target.type === "surfacePatch" && target.placement.type === "nearest"
      ? { ...target, placement: target.placement }
      : undefined;
  const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
  const requested: readonly AutoMovieHumanoidBone[] =
    nearest === undefined ? [surfaceFrame.bone] : [surfaceFrame.bone, shoulder];
  const film: number = context.offset + strokeEnd;
  const verifyDisplayed: NonNullable<
    IAutoMovieMotionHumanPreparedPosture["verifyDisplayed"]
  > = (prepareBones, { start, end }): void => {
    // A cut on strokeEnd plays the contact. An earlier cut abandons it.
    if (film < start || film > end) return;
    const shown: IAutoMovieResolvedBones = prepareBones(requested)(film);
    const actual: IAutoMovieVector3 = pointOn(shown[bone]!);
    const placed: IAutoMovieMotionFrameTarget =
      nearest === undefined
        ? target
        : {
            ...nearest,
            placement: {
              ...nearest.placement,
              toward: {
                type: "world",
                transform: AutoMovieEngineRigidTransform.bone(
                  shown[AutoMovieEngineBoneIndex[shoulder]]!,
                ),
              },
            },
          };
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: placed },
    )(strokeEnd);
    const expected: IAutoMovieVector3 =
      goal.offset === undefined
        ? frame.position
        : AutoMovieEngineRigidTransform.preparePoint(frame)(goal.offset.position);
    const miss: number = AutoMovieEngineVector3.distance(actual, expected);
    if (miss > OBSERVED_CONTACT)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        performer: context.subject,
        act: "touch",
        axis: "region",
        value: miss,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: OBSERVED_CONTACT,
          unit: "m",
        },
        reason: `the displayed ${side} hand missed the moving target by ${(miss * 1000).toFixed(1)} mm at strokeEnd (${film.toFixed(3)} s)`,
        fix: "bring the moving prop within reach, give the stroke more time, or cut before contact",
      });
  };
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name: "touch.observedContact",
        slot: 0,
        over: true,
        channels: [],
        driven: [],
        // An empty playback span carries only the settled verification hook.
        start: strokeEnd,
        end: strokeEnd,
        read: (): IAutoMovieMotionHumanPosture => context.entry.posture,
        verifyDisplayed,
      },
    ],
  });
}

/** A patch whose nearest point follows the displayed shoulder. */
interface INearestPatch extends IAutoMovieMotionFrameTargetSurfacePatch<
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
> {
  placement: IAutoMovieMotionFrameTargetSurfacePatch.INearest;
}

/** Maximum displayed effector error at the observed stroke's end, metres. */
const OBSERVED_CONTACT: number = 0.01;
