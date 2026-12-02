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
   * A named affordance a station requires.
   */
  export interface IWanted {
    /*
     * The affordance's id.
     */
    id: string;

    /*
     * The kind it must have.
     */
    kind: IAutoMovieAffordance["kind"];
  }

  /*
   * Prepare the required named affordances of a carrier, read on the carrier's
   * clock. Each world placement composes the contact frame with the prop's
   * current world frame. The frame, the state and the articulation are read
   * once for the moment and shared by every contact. A planner that drives its
   * own articulation supplies those same writer values explicitly at a read, so
   * its endpoints also resolve while the plan is being placed.
   * Parameter carrier: The moving prop.
   * Parameter wanted: The contacts, in the order the reader returns them.
   * Returns: The contacts at a moment, in the order of `wanted`.
   */
  export function prepareContacts(
    carrier: IAutoMovieMotionHumanPropReader,
    wanted: readonly IWanted[],
  ): (t: number, driven?: Readonly<Record<string, number>>) => IContact[] {
    const site = AutoMovieMotionHumanObject.articulateSite(carrier.prop);
    const resting: (IAutoMovieAffordance | undefined)[] = wanted.map(
      ({ id }: IWanted): IAutoMovieAffordance | undefined =>
        (carrier.prop.affordances ?? []).find(
          (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
        ),
    );
    const moves: (
      | ReturnType<NonNullable<typeof carrier.prop.point>>
      | undefined
    )[] = wanted.map(
      ({ id }: IWanted): ReturnType<NonNullable<typeof carrier.prop.point>> | undefined =>
        carrier.prop.point?.(id),
    );
    return (
      t: number,
      driven?: Readonly<Record<string, number>>,
    ): IContact[] => {
      const frame: IAutoMovieRigidTransform = carrier.frame(t);
      const state: Readonly<Record<string, number>> = carrier.state?.(t) ?? {};
      const articulated: boolean =
        Object.keys(state).length > 0 || driven !== undefined;
      const posed: Readonly<Record<string, number>> | undefined = articulated
        ? { ...state, ...driven }
        : undefined;
      // A projected contact needs only its own moving frame.
      const projected: (IAutoMovieAffordance | undefined)[] = wanted.map(
        ({ id, kind }: IWanted): IAutoMovieAffordance | undefined => {
          const found: IAutoMovieAffordance | undefined =
            posed === undefined
              ? undefined
              : site?.call(carrier.prop, id, posed);
          return found?.id === id && found.kind === kind ? found : undefined;
        },
      );
      // Read the full posed contacts once for an opaque provider or to
      // explain a refusal.
      const all: readonly IAutoMovieAffordance[] =
        (posed !== undefined && projected.includes(undefined)
          ? carrier.prop.articulate?.(posed).affordances
          : undefined) ??
        carrier.prop.affordances ??
        [];
      return wanted.map(({ id, kind }: IWanted, i: number): IContact => {
        const affordance: IAutoMovieAffordance | undefined =
          projected[i] ??
          (posed === undefined
            ? resting[i]
            : all.find(
                (candidate: IAutoMovieAffordance): boolean =>
                  candidate.id === id,
              ));
        if (affordance?.kind !== kind)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "support",
            value: `${carrier.prop.subject}.${id}`,
            feasible: {
              kind: "alternatives",
              values: all
                .filter((a) => a.kind === kind)
                .map((a) => a.id),
            },
            reason: `this crew station requires a ${kind} contact at ${id}`,
            fix: "register a craft or prop with the named station contact",
          });
        const placed = articulated
          ? undefined
          : moves[i]?.(t, state);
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
      });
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
