import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import { AquaticPosture } from "./AquaticPosture";

/*
 * Hull frames and shared wrist and ankle support for paddle and sail.
 */
export namespace AquaticCrew {
  /*
   * A hull frame reader from the action's film clock, with poised local contact
   * anchors.
   */
  export interface IHull {
    /*
     * Supporting prop id.
     */
    id: string;
    /*
     * Carrier orientation before the action, expressed as world to hull.
     */
    inverse: IAutoMovieQuaternion;
    /*
     * Entered carrier transform.
     */
    origin: IAutoMovieRigidTransform;
    /*
     * Local position of the entered root.
     */
    root: IAutoMovieVector3;
    /*
     * Ankle targets relative to the hull at the entered phase.
     */
    feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>;
    /*
     * Carrier state at a local action second.
     */
    frame(t: number): IAutoMovieRigidTransform;
    /*
     * The named articulated world grip of each side, when authored, at a local
     * action second.
     */
    grip: Readonly<
      Record<AutoMovieHumanSide, (t: number) => IAutoMovieVector3 | undefined>
    >;
    /*
     * Entered travel of a named hull articulation in its own unit.
     */
    travel(articulation: string): number;
  }

  /*
   * Obtain entered anchors, with native handle validation for laws that pose
   * the whole rig.
   */
  export function bind(
    context: AquaticPosture.Context,
    native: boolean = false,
  ): IHull {
    const { params, entry, offset: start } = context;
    const id: string | undefined = params.support;
    if (id === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "support",
        value: null,
        feasible: null,
        reason: "a small-craft action must use the performance's moving hull",
        fix: "supply the subject id of the supporting hull",
      });
    const carrier: IAutoMovieMotionHumanPropReader = context.prop(id);
    const origin: IAutoMovieRigidTransform = carrier.frame(start);
    const entered: Readonly<Record<string, number>> | undefined =
      carrier.state?.(start);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      origin.rotation,
    );
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, origin.position),
      );
    }
    const rest: IAutoMovieVector3 | undefined = params.footRest;
    function foot(side: AutoMovieHumanSide, sign: number): IAutoMovieVector3 {
      return rest === undefined
        ? local(entry.feet[side].ankle)
        : { ...rest, x: rest.x + sign * context.body.measure.stature * 0.085 };
    }
    function prepareGrip(
      name: string | undefined,
    ): (t: number) => IAutoMovieVector3 | undefined {
      if (name === undefined) return (): undefined => undefined;
      const point:
        | ReturnType<NonNullable<typeof carrier.prop.point>>
        | undefined = carrier.prop.point?.(name);
      return (t: number): IAutoMovieVector3 | undefined => {
        const filmTime: number = start + t;
        return point?.(filmTime, carrier.state?.(filmTime) ?? {})?.point;
      };
    }
    const grip: IHull["grip"] = {
      left: prepareGrip(params.leftGrip),
      right: prepareGrip(params.rightGrip),
    };
    for (const side of ["left", "right"] as const) {
      const name: string | undefined =
        side === "left" ? params.leftGrip : params.rightGrip;
      if (
        name !== undefined &&
        grip[side](0) === undefined &&
        !(
          native &&
          carrier.prop.affordances?.some(
            (contact) => contact.id === name && contact.kind === "handle",
          ) === true
        )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: `${side}Grip`,
          value: name,
          feasible: null,
          reason: "the supporting craft has no such grip point",
          fix: "name a handle or placed socket on the boat's performance prop",
        });
    }
    return {
      id,
      inverse,
      origin,
      root: local(entry.posture.root),
      feet: { left: foot("left", 1), right: foot("right", -1) },
      frame: (t: number): IAutoMovieRigidTransform => carrier.frame(start + t),
      grip,
      travel: (articulation: string): number => entered?.[articulation] ?? 0,
    };
  }

  /*
   * Convert staged hull-local motion to the displayed pose and fit the active
   * wrists and ankles; a foot keeps its entered orientation in the hull.
   */
  export function prepareApply(
    context: AquaticPosture.Context,
    hull: IHull,
  ): (
    t: number,
    shape: IAutoMovieMotionHumanPosture,
    local: IAutoMovieVector3,
    left?: IAutoMovieVector3,
    right?: IAutoMovieVector3,
    braced?: boolean,
  ) => IAutoMovieMotionHumanPosture {
    const { body, entry } = context;
    const leftLeg: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
      body,
      "left",
    );
    const rightLeg: ReturnType<typeof prepareHumanLegGoal> =
      prepareHumanLegGoal(body, "right");
    return (
      t: number,
      shape: IAutoMovieMotionHumanPosture,
      local: IAutoMovieVector3,
      left?: IAutoMovieVector3,
      right?: IAutoMovieVector3,
      braced: boolean = false,
    ): IAutoMovieMotionHumanPosture => {
      const frame: IAutoMovieRigidTransform = hull.frame(t);
      function world(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
        );
      }
      const root: IAutoMovieVector3 = world(local);
      const carrierTurn: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(frame.rotation, hull.inverse);
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        carrierTurn,
        humanPostureHeading(shape),
      );
      const posture: IAutoMovieMotionHumanPosture = {
        ...shape,
        ...humanPostureHeadingAngles(rotation),
        root,
        limbs: { ...shape.limbs },
      };
      function leg(
        goal: ReturnType<typeof prepareHumanLegGoal>,
        enteredRotation: IAutoMovieQuaternion,
        foot: IAutoMovieVector3,
      ): IAutoMovieHumanLimbGoal {
        return {
          ...goal(
            posture,
            {
              ankle: world(foot),
              rotation: AutoMovieEngineQuaternion.multiply(
                carrierTurn,
                enteredRotation,
              ),
            },
            false,
          ),
          planted: braced,
        };
      }
      function arm(
        side: AutoMovieHumanSide,
        grip: IAutoMovieVector3,
      ): IAutoMovieHumanLimbGoal {
        return {
          point: grip,
          bend: AutoMovieEngineVector3.add(
            grip,
            AutoMovieEngineQuaternion.rotateVector(rotation, {
              x: side === "left" ? 0.24 : -0.24,
              y: -0.18,
              z: -0.1,
            }),
          ),
        };
      }
      if (left !== undefined)
        posture.limbs.leftLeg = leg(leftLeg, entry.feet.left.rotation, left);
      const leftGrip: IAutoMovieVector3 | undefined = hull.grip.left(t);
      if (leftGrip !== undefined) posture.limbs.leftArm = arm("left", leftGrip);
      if (right !== undefined)
        posture.limbs.rightLeg = leg(
          rightLeg,
          entry.feet.right.rotation,
          right,
        );
      const rightGrip: IAutoMovieVector3 | undefined = hull.grip.right(t);
      if (rightGrip !== undefined)
        posture.limbs.rightArm = arm("right", rightGrip);
      return posture;
    };
  }

  /*
   * Entered body-relative displacement expressed in the hull frame.
   */
  export function prepareDirection(
    context: AquaticPosture.Context,
    hull: IHull,
  ): (displacement: IAutoMovieVector3) => IAutoMovieVector3 {
    const heading: IAutoMovieQuaternion = humanPostureHeading(
      context.entry.posture,
    );
    return (displacement: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        hull.inverse,
        AutoMovieEngineQuaternion.rotateVector(heading, displacement),
      );
  }

  /*
   * Continuous, bounded progress along one authored stage.
   */
  export function prepareSpan(
    start: number,
    end: number,
  ): (t: number) => number {
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const span: number = end - start;
    return (t: number): number =>
      share(Math.max(0, Math.min(1, (t - start) / span)));
  }

  /*
   * A bearing window anchored in the moving hull.
   */
  export function bear(
    subject: string,
    part: IAutoMovieMotionHumanContactWindow["part"],
    kind: IAutoMovieMotionHumanContactWindow["kind"],
    start: number,
    end: number,
    region?: IAutoMovieMotionHumanContactWindow["region"],
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind,
      start,
      end,
      region,
      support: { kind: "prop", subject },
    };
  }

  /*
   * Hold articulated sockets without taking ownership of the entire hull.
   */
  export function grips(
    hull: Pick<IHull, "id">,
    params: AquaticPosture.Context["params"],
  ): IAutoMovieMotionHumanContactWindow[] {
    return (["left", "right"] as const)
      .filter(
        (side: AutoMovieHumanSide): boolean =>
          (side === "left" ? params.leftGrip : params.rightGrip) !== undefined,
      )
      .map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
          part: `${side}Hand`,
          kind: "grip",
          start: 0,
          end: 1,
          support: { kind: "prop", subject: hull.id, carries: false },
        }),
      );
  }
}
