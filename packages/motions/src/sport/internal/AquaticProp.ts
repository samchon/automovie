import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * Live small-craft contacts for grips which ride a prop or its articulated
 * parts.
 */
export namespace AquaticProp {
  /*
   * One named affordance and its frame in world space.
   */
  export interface IContact {
    /*
     * The named contact in the provider's current model frame.
     */
    affordance: IAutoMovieAffordance;
    /*
     * The same contact placed in world metres and its current world rotation.
     */
    world: Pick<IAutoMovieTransform, ContactWorld>;
  }

  /*
   * Prepare one required named affordance of a carrier, read on the carrier's
   * clock. Its world placement composes the contact frame with the prop's
   * current world frame. A planner that drives its own articulation supplies
   * those same writer values explicitly at a read, so its endpoints also
   * resolve while the plan is being placed.
   */
  export function prepareContact(
    carrier: IAutoMovieMotionHumanPropReader,
    id: string,
    kind: IAutoMovieAffordance["kind"],
  ): (t: number, driven?: Readonly<Record<string, number>>) => IContact {
    const site = AutoMovieMotionHumanObject.articulateSite(carrier.prop);
    const resting: IAutoMovieAffordance | undefined = (
      carrier.prop.affordances ?? []
    ).find((candidate: IAutoMovieAffordance): boolean => candidate.id === id);
    // A projected contact needs only its own moving frame. Read the full
    // posed contacts for an opaque provider or to explain a refusal.
    function all(
      posed: Readonly<Record<string, number>> | undefined,
    ): readonly IAutoMovieAffordance[] {
      return (
        (posed === undefined
          ? undefined
          : carrier.prop.articulate?.(posed).affordances) ??
        carrier.prop.affordances ??
        []
      );
    }
    return (
      t: number,
      driven?: Readonly<Record<string, number>>,
    ): IContact => {
      const frame: IAutoMovieRigidTransform = carrier.frame(t);
      const state: Readonly<Record<string, number>> = carrier.state?.(t) ?? {};
      const articulated: boolean =
        Object.keys(state).length > 0 || driven !== undefined;
      const posed: Readonly<Record<string, number>> | undefined = articulated
        ? { ...state, ...driven }
        : undefined;
      const projected: IAutoMovieAffordance | undefined =
        posed === undefined ? undefined : site?.call(carrier.prop, id, posed);
      const affordance: IAutoMovieAffordance | undefined =
        projected?.id === id && projected.kind === kind
          ? projected
          : posed === undefined
            ? resting
            : all(posed).find(
                (candidate: IAutoMovieAffordance): boolean =>
                  candidate.id === id,
              );
      if (affordance?.kind !== kind)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "support",
          value: `${carrier.prop.subject}.${id}`,
          feasible: {
            kind: "alternatives",
            values: all(posed)
              .filter((a) => a.kind === kind)
              .map((a) => a.id),
          },
          reason: `this crew station requires a ${kind} contact at ${id}`,
          fix: "register a craft or prop with the named station contact",
        });
      const placed = articulated
        ? undefined
        : carrier.prop.point?.(id, t, state);
      return {
        affordance,
        world: {
          translation:
            placed?.point ??
            AutoMovieEngineVector3.add(
              frame.position,
              AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                affordance.frame.translation,
              ),
            ),
          rotation:
            placed?.rotation ??
            AutoMovieEngineQuaternion.multiply(
              frame.rotation,
              affordance.frame.rotation,
            ),
        },
      };
    };
  }

  /*
   * Pair the prepared round-handle grip with the crew posture's bend hint.
   */
  export function prepareGrip(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): IGrip {
    const grip = AutoMovieMotionHumanGrip.prepareCylinder(body, side);
    function wrist(
      handle: IContact["world"],
      slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
    ): IAutoMovieMotionHumanGrip.ICylinderTarget {
      return grip(handle.translation, handle.rotation, slide);
    }
    return {
      wrist,
      hold(posture, handle, slide) {
        return gripBend(posture, side, wrist(handle, slide));
      },
    };
  }

  export interface IGrip {
    wrist(
      handle: IContact["world"],
      slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
    ): IAutoMovieMotionHumanGrip.ICylinderTarget;

    hold(
      posture: IAutoMovieMotionHumanPosture,
      handle: IContact["world"],
      slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
    ): IAutoMovieHumanLimbGoal;
  }
}

function gripBend(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieMotionHumanGrip.ICylinderTarget,
): IAutoMovieHumanLimbGoal {
  return {
    ...wrist,
    bend: AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), {
        x: side === "left" ? 0.24 : -0.24,
        y: -0.22,
        z: -0.14,
      }),
    ),
  };
}

/*
 * The alternatives of `ContactWorld`'s site.
 */
type ContactWorld = "translation" | "rotation";
