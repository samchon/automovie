import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieQuaternion,
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  AutoMovieHumanLimb,
} from "@automovie/interface";
import { prepareHumanSurfaceGlide } from "./prepareHumanSurfaceGlide";
import { SURFACE_GLIDE_ACQUIRE } from "./SURFACE_GLIDE_ACQUIRE";
import { SURFACE_GLIDE_BRAKE } from "./SURFACE_GLIDE_BRAKE";
import { prepareHumanFootRelax } from "../../compose/internal/prepareHumanFootRelax";
import { prepareHumanFootRelaxLoad } from "../../compose/internal/prepareHumanFootRelaxLoad";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { preparePivotSurfaceFoot } from "./preparePivotSurfaceFoot";
import { admitHumanIceGlide } from "./admitHumanIceGlide";
import { ICE_GLIDE_UP } from "./ICE_GLIDE_UP";
import { shiftIceGlideGoal } from "./shiftIceGlideGoal";

/**
 * Add the registered skate's blade work to the shared glide path.
 * Parameter context: The skating route, selected blade edges and optional step.
 * Returns: A glide with the actual edge goals and new step events.
 *
 * One ice glide with fitted runner edges, an optional step, or a low curling
 * delivery. The bilateral glide owns path, speed, entry and stopping. Ice
 * footwork owns each foot's support window and the point which a shoe or blade
 * rotates around. Instrumented short-track turns distinguish stroke phases (van
 * der Kruk et al., 2018, https://doi.org/10.1080/14763141.2018.1441898).
 * Curling delivery uses a loaded flat leading shoe and a trailing forefoot as
 * described by Hua et al. (2025, Figure 2,
 * https://doi.org/10.3389/fnhum.2025.1587118).
 */
export function prepareHumanIceSkate(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISkateParams>,
): IAutoMovieMotionHumanActionPlan {
  const { edge, step }: IAutoMovieMotionHumanSurface.ISkateParams =
    context.params;
  admitHumanIceGlide(context.params, context.body.measure);
  const base: IAutoMovieMotionHumanActionPlan =
    prepareHumanSurfaceGlide(context);
  if (edge === undefined && step === undefined) return base;
  const grazing: number =
    step === undefined
      ? 0
      : ((step.window.end - step.window.start) *
          Math.asin(Math.min(1, HUMAN_FOOT_BEARING / step.clearance))) /
        Math.PI;
  const released: number =
    ((step?.window.start ?? 0) + grazing) / base.end;
  const acquired: number =
    ((step?.window.end ?? 0) - grazing) / base.end;
  const stopped: boolean = context.params.stop === true;
  const turnUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(ICE_GLIDE_UP);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // A stepping foot's load, 1 before its window opens and after it closes.
  const releasing: ((t: number) => number) | undefined =
    step === undefined
      ? undefined
      : prepareHumanFootRelaxLoad(step.window.start);
  const acquiring: ((t: number) => number) | undefined =
    step === undefined
      ? undefined
      : prepareHumanFootRelaxLoad(Infinity, step.window.end);
  const stepFoot: string | undefined =
    step === undefined ? undefined : `${step.side}Foot`;
  const span: number =
    step === undefined ? 0 : step.window.end - step.window.start;
  const legs: ILeg[] = SIDES.map(
    (side: AutoMovieHumanSide): ILeg => ({
      id: `${side}Leg`,
      toes: `${side}Toes`,
      pivot:
        edge === undefined
          ? undefined
          : preparePivotSurfaceFoot(edge.pivots[side], FORWARD),
      shed:
        step === undefined || side !== step.side
          ? undefined
          : prepareSheds(context.body, side),
    }),
  );
  return {
    ...base,
    events:
      step === undefined
        ? base.events
        : [
            ...base.events,
            { name: "bladeRelease", time: released * base.end },
            { name: "bladeAcquire", time: acquired * base.end },
          ].sort(
            (
              left: IAutoMovieMotionEvent,
              right: IAutoMovieMotionEvent,
            ): number => left.time - right.time,
          ),
    contacts:
      step === undefined
        ? base.contacts
        : base.contacts.flatMap(
            (
              contact: IAutoMovieMotionHumanContactWindow,
            ): IAutoMovieMotionHumanContactWindow[] =>
              contact.part === stepFoot && contact.kind === "bear"
                ? [
                    { ...contact, end: released },
                    { ...contact, start: acquired },
                  ]
                : [contact],
          ),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = base.posture(t);
      const ratio: number = Math.min(1, Math.max(0, t / base.end));
      const cant: number =
        edge === undefined
          ? 0
          : edge.degrees *
            share(ratio / SURFACE_GLIDE_ACQUIRE) *
            (stopped
              ? 1 -
                share(
                  (ratio - 1 + SURFACE_GLIDE_BRAKE) /
                    SURFACE_GLIDE_BRAKE,
                )
              : 1);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      for (const leg of legs) {
        const goal: IAutoMovieHumanLimbGoal = limbs[leg.id]!;
        const canted: IAutoMovieHumanLimbGoal =
          leg.pivot === undefined ? goal : leg.pivot(goal, cant);
        if (step === undefined || leg.shed === undefined) {
          limbs[leg.id] = canted;
          continue;
        }
        const u: number = Math.min(
          1,
          Math.max(0, (t - step.window.start) / span),
        );
        const eased: number = share(u);
        const rotation: IAutoMovieQuaternion = turnUp(posture.yaw);
        const shift: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(rotation, {
            x: step.offset.x * eased,
            y: step.clearance * Math.sin(Math.PI * u),
            z: step.offset.z * eased,
          });
        const moved: IAutoMovieHumanLimbGoal = shiftIceGlideGoal(canted, shift);
        limbs[leg.id] = leg.shed(
          posture,
          moved,
          t < step.window.start
            ? releasing!(t)
            : t >= step.window.end
              ? acquiring!(t)
              : 0,
        );
        // The toes extend by the heel's rise, so they stay on the ice
        // ahead of the toes' joint instead of dipping into it.
        if (
          moved.rotation !== undefined &&
          limbs[leg.id]!.rotation !== undefined
        )
          joints[leg.toes] = [
            Math.max(
              0,
              humanFootPitch(moved.rotation) -
                humanFootPitch(limbs[leg.id]!.rotation!),
            ),
            0,
            0,
          ];
      }
      return { ...posture, limbs, joints };
    },
  };
}

/**
 * Left and right legs fitted against the moving ice plane.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * A stepping blade within the dorsal range of the weight it bears
 * (`motionHumanFootRelax`): as it sheds the body before it leaves, its
 * heel rises about the toes' joint, which stays on the ice, so it leaves within
 * the unloaded ankle's range and flies so; it lowers again as it takes the body
 * back.
 */
function prepareSheds(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  const relax: ReturnType<typeof prepareHumanFootRelax> =
    prepareHumanFootRelax(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    if (goal.rotation === undefined) return goal;
    const placed: IAutoMovieMotionHumanFoot.IPlacement = relax(
      posture,
      { ankle: goal.point, rotation: goal.rotation },
      weight,
    );
    return {
      ...shiftIceGlideGoal(
        goal,
        AutoMovieEngineVector3.subtract(placed.ankle, goal.point),
      ),
      rotation: placed.rotation,
    };
  };
}

/**
 * One leg of the ice glide: its limb and toe joint, the pivot of its blade and,
 * on the stepping side, the reader of its shedding.
 */
interface ILeg {
  id: AutoMovieHumanLimb;
  toes: `${AutoMovieHumanSide}Toes`;
  pivot:
    | ((goal: IAutoMovieHumanLimbGoal, degrees: number) => IAutoMovieHumanLimbGoal)
    | undefined;
  shed:
    | ((
        posture: IAutoMovieMotionHumanPosture,
        goal: IAutoMovieHumanLimbGoal,
        weight: number,
      ) => IAutoMovieHumanLimbGoal)
    | undefined;
}
