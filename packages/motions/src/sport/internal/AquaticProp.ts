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
   * The model placements and grip geometry at one film instant.
   */
  export interface IContacts {
    /*
     * The moving prop's rigid frame.
     */
    frame: IAutoMovieRigidTransform;
    /*
     * A required named affordance and its world placement.
     */
    require(id: string, kind: IAutoMovieAffordance["kind"]): IContact;
  }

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
   * Compose contact frames with the prop's current world frame. A planner that
   * drives its own articulation supplies those same writer values explicitly,
   * so its endpoints also resolve while the plan is being placed.
   */
  export function at(
    carrier: IAutoMovieMotionHumanPropReader,
    seconds: number,
    driven?: Readonly<Record<string, number>>,
  ): IContacts {
    const frame: IAutoMovieRigidTransform = carrier.frame(seconds);
    const state: Readonly<Record<string, number>> =
      carrier.state?.(seconds) ?? {};
    const articulated: boolean =
      Object.keys(state).length > 0 || driven !== undefined;
    const posed: Readonly<Record<string, number>> | undefined = articulated
      ? { ...state, ...driven }
      : undefined;
    const site = articulated
      ? AutoMovieMotionHumanObject.articulateSite(carrier.prop)
      : undefined;
    let affordances: readonly IAutoMovieAffordance[] | undefined;
    // A projected contact needs only its own moving frame. Read the full
    // posed contacts once for an opaque provider or to explain a refusal.
    function all(): readonly IAutoMovieAffordance[] {
      return (affordances ??=
        (posed === undefined
          ? undefined
          : carrier.prop.articulate?.(posed).affordances) ??
        carrier.prop.affordances ??
        []);
    }
    return {
      frame,
      require(id: string, kind: IAutoMovieAffordance["kind"]): IContact {
        const projected: IAutoMovieAffordance | undefined =
          posed === undefined ? undefined : site?.call(carrier.prop, id, posed);
        const affordance: IAutoMovieAffordance | undefined =
          projected?.id === id && projected.kind === kind
            ? projected
            : all().find(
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
              values: all()
                .filter((a) => a.kind === kind)
                .map((a) => a.id),
            },
            reason: `this crew station requires a ${kind} contact at ${id}`,
            fix: "register a craft or prop with the named station contact",
          });
        const placed = articulated
          ? undefined
          : carrier.prop.point?.(id, seconds, carrier.state?.(seconds) ?? {});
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
      },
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
