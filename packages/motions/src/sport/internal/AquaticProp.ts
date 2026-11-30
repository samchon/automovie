import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { HumanHand } from "../../posture/internal/HumanHand";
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
   * Where a hand may slide along a long round handle: toward the shoulder,
   * within the handle's length.
   */
  export interface IReach {
    /*
     * The holding arm's shoulder, world metres.
     */
    shoulder: IAutoMovieVector3;

    /*
     * The handle's graspable length, metres.
     */
    length: number;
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
   * Fit the hand's grip center to a rotating handle on a moving hull. The hand
   * may give at its rotation limit while its anatomical grip stays on the axis
   * of the handle.
   */
  export function hold(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    handle: IContact["world"],
    reach?: IReach,
  ): IAutoMovieHumanLimbGoal {
    const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
      body,
      side,
      "grip",
    );
    return gripBend(
      posture,
      side,
      gripWrist(handle, reach, grip.point, (world) =>
        HumanHand.align(grip, world),
      ),
    );
  }

  /*
   * Prepare the body's grip frame once for a moving or driven handle.
   */
  export function prepareGrip(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): IGrip {
    const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
      body,
      side,
      "grip",
    );
    const align = HumanHand.prepareAlignment(grip);
    function wrist(handle: IContact["world"], reach?: IReach): IWrist {
      return gripWrist(handle, reach, grip.point, align);
    }
    return {
      wrist,
      hold(posture, handle, reach) {
        return gripBend(posture, side, wrist(handle, reach));
      },
    };
  }

  export interface IGrip {
    wrist(handle: IContact["world"], reach?: IReach): IWrist;

    hold(
      posture: IAutoMovieMotionHumanPosture,
      handle: IContact["world"],
      reach?: IReach,
    ): IAutoMovieHumanLimbGoal;
  }
}

/*
 * Place the wrist so the grip socket meets the current handle. On a long
 * handle, the hand slides to the point of the bar nearest the shoulder.
 */
function gripWrist(
  handle: AquaticProp.IContact["world"],
  reach: AquaticProp.IReach | undefined,
  contact: IAutoMovieVector3,
  align: ReturnType<typeof HumanHand.prepareAlignment>,
): IWrist {
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    handle.rotation,
    { x: 1, y: 0, z: 0 },
  );
  let target: IAutoMovieVector3 = handle.translation;
  if (reach !== undefined) {
    const along: number = Math.max(
      -reach.length / 2,
      Math.min(
        reach.length / 2,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(reach.shoulder, target),
          axis,
        ),
      ),
    );
    target = AutoMovieEngineVector3.add(
      target,
      AutoMovieEngineVector3.scale(axis, along),
    );
  }
  const rotation: IAutoMovieQuaternion = align({
    normal: AutoMovieEngineQuaternion.rotateVector(handle.rotation, {
      x: 0,
      y: -1,
      z: 0,
    }),
    forward: axis,
  });
  return {
    point: AutoMovieEngineVector3.subtract(
      target,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    ),
    rotation,
    contact,
    // A power grip leaves the hand free to turn about the handle's bar.
    freedom: {
      type: "cylinder",
      axis: AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(rotation),
          axis,
        ),
      ),
    },
  };
}

function gripBend(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  wrist: IWrist,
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
 * The wrist's world target, its grip socket in hand space and the handle's bar
 * in hand space, about which the grip leaves the hand free to turn.
 */
interface IWrist {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  contact: IAutoMovieVector3;
  freedom: IAutoMovieMotionContactFreedom.ICylinder;
}

/*
 * The alternatives of `ContactWorld`'s site.
 */
type ContactWorld = "translation" | "rotation";
