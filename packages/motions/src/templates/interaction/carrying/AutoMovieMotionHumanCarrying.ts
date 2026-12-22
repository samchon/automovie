import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartClaim,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanSlot } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanSlot";

type Operand = IAutoMovieMotionHumanOperand<string>;

/** The performer enters with custody. The compiler binds the grips at entry. */
export namespace AutoMovieMotionHumanCarrying {
  export interface ITabletop {
    performer: string;
    prop: string;
    leftSite: string;
    rightSite: string;
    /** Seconds to arrival and seconds at the destination. */
    seconds: number;
    hold: number;
  }

  export interface ISlide extends ITabletop {
    to: Pick<IAutoMovieVector3, "x" | "z">;
  }

  export interface IVertical extends ITabletop {
    /** Height of the prop origin in world metres. */
    height: number;
  }

  export interface ITurn extends ITabletop {
    /** Final heading in degrees about world Y. */
    facing: number;
  }

  export interface IRigidRow extends ITabletop {
    route: IAutoMovieMotionHumanBase.IRoute;
    arrival: IAutoMovieRigidTransform;
  }

  export interface IParams extends IRigidRow {
    type: "tray" | "box";
  }

  /** Keep the entry height and attitude throughout the slide. */
  export function slideOnSurface(props: ISlide): IAutoMovieMotionHumanPlay {
    const mark = world({ ...props.to, y: 0 });
    return move("slideOnSurface", props, {
      type: "proportional", of: { type: "root", entity: props.prop },
      x: { from: mark }, z: { from: mark },
    });
  }

  /** Retain both grips after a vertical lift. */
  export function liftTwoHand(props: IVertical): IAutoMovieMotionHumanPlay {
    return move("liftTwoHand", props, {
      type: "proportional", of: { type: "root", entity: props.prop },
      y: { from: world({ x: 0, y: props.height, z: 0 }) },
    });
  }

  /** Transfer the load to the named surface before withdrawing both hands. */
  export function setDownTwoHand(props: ITabletop & {
    on: IAutoMovieMotionFrameTarget;
    /** Distance above the support for the final approach, in metres. */
    setback: number;
    /** Distance both hands withdraw after release, in metres. */
    retreat: number;
  }): IAutoMovieMotionHumanPlay {
    return play("setDownTwoHand", props, claims(props, "arrive"), [
      AutoMovieMotionHumanCustody.place({
        prop: props.prop, side: "right", target: { type: "rest", on: props.on },
        setback: props.setback, retreat: props.retreat,
        start: "start", time: "arrive", end: "end",
        support: { side: "left", site: props.leftSite, freedom: { type: "fixed" }, end: "arrive" },
      }),
    ]);
  }

  /** Step around the entry root while retaining both holds. */
  export function turn(props: ITurn): IAutoMovieMotionHumanPlay {
    return play("turn", props, claims(props, "after"), [
      AutoMovieMotionHumanCustody.prepareCarry({
        prop: props.prop, sides: ["left", "right"], start: "start", end: "end",
      }),
    ], { target: { type: "root" }, arrivalFacing: { type: "yaw", yaw: props.facing } });
  }

  /** Follow the box's authored arrival attitude. */
  export function carryBox(props: IRigidRow): IAutoMovieMotionHumanPlay {
    return carry({ ...props, type: "box" });
  }

  /** Keep the tray upright over the route. */
  export function carryTray(props: IRigidRow): IAutoMovieMotionHumanPlay {
    return carry({ ...props, type: "tray" });
  }

  /** Time the loaded path and the final step to the same arrival. */
  export function carry(props: IParams): IAutoMovieMotionHumanPlay {
    return move(props.type === "box" ? "carryBox" : "carryTray", props,
      { type: "world", transform: props.arrival }, props.route,
      props.type === "box" ? "hand" : "upright");
  }

  export interface ILoad {
    prop: string;
    side: AutoMovieHumanSide;
    /** The hanging pose in the moving body frame. */
    pose: IAutoMovieRigidTransform;
  }

  export interface IHang {
    loads: readonly [ILoad] | readonly [ILoad, ILoad];
    seconds: number;
    hold: number;
  }

  /** Lower one or two loads to their authored positions beside the body. */
  export function carryHang(props: IHang): IAutoMovieMotionHumanPlay {
    return play("carryHang", props, [], hanging(props));
  }

  /** The route supplies measured load data when speed depends on load. */
  export function walkWithLoad(props: IHang & { route: IAutoMovieMotionHumanBase.IRoute }): IAutoMovieMotionHumanPlay {
    return play("walkWithLoad", props, [], hanging(props), props.route);
  }

  function hanging({ loads }: IHang): Operand[] {
    return loads.map(({ prop, side, pose }: ILoad): Operand => AutoMovieMotionHumanCustody.move({
      prop, lead: side, frame: { type: "root" },
      path: [{ time: "arrive", pose }, { time: "end", pose }],
    }));
  }

  function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }

  function claims(props: ITabletop, end: "arrive" | "after"): IAutoMovieMotionHumanPartClaim[] {
    return (["left", "right"] as const).map((side): IAutoMovieMotionHumanPartClaim => AutoMovieMotionHumanSlot.claim({
      entity: props.prop, site: side === "left" ? props.leftSite : props.rightSite,
      role: "grip", side, start: "start", end,
    }));
  }

  function move(
    name: string, props: ITabletop, destination: IAutoMovieMotionFrameTarget,
    route?: IAutoMovieMotionHumanBase.IRoute, orientation?: "hand" | "upright",
  ): IAutoMovieMotionHumanPlay {
    return play(name, props, claims(props, "after"), [
      AutoMovieMotionHumanCustody.moveHeld({ performer: props.performer, prop: props.prop, side: "right", axis: "prop" }, {
        frame: world({ x: 0, y: 0, z: 0 }),
        path: [
          { time: "start", pose: { type: "root", entity: props.prop } },
          { time: "arrive", pose: destination },
        ],
        support: { site: props.leftSite, freedom: { type: "fixed" } },
        ...(orientation === undefined ? {} : { orientation }),
      }),
    ], route);
  }

  function play(
    name: string, timing: Pick<ITabletop, "seconds" | "hold">,
    grips: readonly IAutoMovieMotionHumanPartClaim[],
    load: readonly Operand[], route?: IAutoMovieMotionHumanBase.IRoute,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: route === undefined ? Base.entered()
          : { type: "input", name: "route", operation: "travel" },
        parts: [
          ...grips,
          { type: "inputs", name: "load", over: ["base"] },
        ],
        policy: { decisive: "arrive" },
      },
      binding: {
        timing: { phases: [
          { name: "move", length: timing.seconds, fixed: true, event: false },
          { name: "arrive", length: timing.hold, fixed: true },
        ] },
        ...(route === undefined ? {} : {
          operands: { route: Base.travel({ ...route, start: "start", end: "arrive" }) },
        }),
        groups: { load },
      },
    };
  }
}
