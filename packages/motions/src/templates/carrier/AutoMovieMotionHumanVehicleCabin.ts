import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook as Look } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Seated performances that combine a live primary control and one lever stroke. */
export namespace AutoMovieMotionHumanVehicleCabin {
  type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** The seated entry and the action's fixed cues. */
  export interface ICabin {
    /** The moving seat and the rider's optional response to its movement. */
    seat: Pick<IAutoMovieMotionHumanBase.IRide, "site" | "share" | "attitude">;

    /** The left and right foot surfaces, read on the moving cabin. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The hand that stays with the primary control while the other works the lever. */
    primaryHand: AutoMovieHumanSide;

    /**
     * Positive seconds to take the primary control.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Positive seconds to scan the target and reach the lever.
     *
     * @exclusiveMinimum 0
     */
    scan: number;

    /**
     * Positive seconds from contact with the lever to completion of its stroke.
     *
     * @exclusiveMinimum 0
     */
    stroke: number;

    /**
     * Positive seconds for the operating hand to return to its entry position.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /** A grip that rides an independently articulated cabin lever. */
  export interface ILever {
    /** The grip site on the hinged lever. */
    target: IAutoMovieMotionFrameTargetSite;

    /** The signed change in lever angle, degrees in the hinge's coordinates. */
    angle: number;
  }

  /** A driver checking a mirror and shifting a hinged selector. */
  export interface IDrive extends ICabin {
    /** A rim grip carried by the authored steering wheel motion. */
    wheel: IAutoMovieMotionFrameTargetSite;

    /** The mirror the driver checks before shifting. */
    mirror: IAutoMovieMotionFrameTarget;

    /** The selector grip and its change of gear. */
    selector: ILever;
  }

  /** A pilot scanning an instrument and working a hinged throttle. */
  export interface IPilot extends ICabin {
    /** A grip carried by the authored yoke or stick motion. */
    yoke: IAutoMovieMotionFrameTargetSite;

    /** The instrument the pilot checks before moving the throttle. */
    instrument: IAutoMovieMotionFrameTarget;

    /** The throttle grip and its commanded travel. */
    throttle: ILever;
  }

  /**
   * Follow a moving steering rim with one hand while checking a mirror and shifting.
   *
   * Enter seated with both feet on their named surfaces and hands free. The
   * steering grip closes at `mirrorCheck` and remains through `shiftGear` and
   * `recover`. The other hand reaches during the mirror check, drives the
   * selector through the shift and returns to its entry position.
   *
   * The vehicle supplies its seat, pedals and steering motion, as Godot's
   * VehicleBody3D supplies steering independently of the rider (MIT,
   * 8bcb7986fa6b08727bac7d1db32920af445bf508, scene/3d/physics/vehicle_body_3d.cpp).
   * The selector's drive is published on the action clock.
   *
   * @mechanics delegated
   */
  export function drive(p: IDrive): Play {
    return operate("drive", p, p.wheel, p.mirror, p.selector, "mirrorCheck", "shiftGear");
  }

  /** Hold the yoke through the instrument scan, throttle stroke and hand return. */
  export function pilot(p: IPilot): Play {
    return operate("pilot", p, p.yoke, p.instrument, p.throttle, "instrumentScan", "adjustThrottle");
  }

  function operate(
    name: string,
    p: ICabin,
    control: IAutoMovieMotionFrameTargetSite,
    checked: IAutoMovieMotionFrameTarget,
    lever: ILever,
    scan: string,
    stroke: string,
  ): Play {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "seat", operation: "ride" },
        parts: [{ type: "inputs", name: "controls", over: ["base"] }],
        policy: { decisive: stroke },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: p.approach, fixed: true },
            { name: scan, length: p.scan, fixed: true },
            { name: stroke, length: p.stroke, fixed: true },
            { name: "recover", length: p.recover, fixed: true },
          ],
        },
        operands: { seat: Base.ride({ ...p.seat, posture: "seat", feet: p.feet }) },
        groups: {
          controls: [
            {
              type: "gripOn",
              props: { target: control, side: p.primaryHand, time: scan, take: false },
            },
            Look.at({ target: checked, start: scan, end: stroke, recruit: "head" }),
            {
              type: "gripDrive",
              props: {
                target: lever.target,
                effector: { type: "hand", side: p.primaryHand === "left" ? "right" : "left", surface: "grip" },
                mechanism: { type: "swing", angle: lever.angle, toward: "hinge" },
                start: scan, time: stroke, holdEnd: "recover", release: "recover", end: "end",
              },
            },
          ],
        },
      },
    };
  }
}
