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

import { stretchedArm } from "../../../internal/sport/stretchedArm";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanSlot } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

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

  /** A load that one hand leads while the other supports it. */
  export interface ILed extends ITabletop {
    /** The hand that leads; the right one when absent. */
    lead?: AutoMovieHumanSide;
  }

  export interface ISlide extends ILed {
    to: Pick<IAutoMovieVector3, "x" | "z">;
  }

  export interface IVertical extends ILed {
    /** Height of the prop origin in world metres. */
    height: number;
  }

  export interface ITurn extends ITabletop {
    /** Final heading in degrees about world Y. */
    facing: number;
  }

  export interface IRigidRow extends ILed {
    route: IAutoMovieMotionHumanBase.IRoute;
    arrival: IAutoMovieRigidTransform;
  }

  export interface IParams extends IRigidRow {
    /** Whether the load turns with the hands or stays upright, as a tray of glasses must. */
    orientation: "hand" | "upright";
  }

  /** Keep the entry height and attitude throughout the slide. */
  export function slideOnSurface(props: ISlide): IAutoMovieMotionHumanPlay {
    const mark = world({ ...props.to, y: 0 });
    return move("slideOnSurface", props, {
      type: "proportional",
      of: { type: "root", entity: props.prop },
      x: { from: mark },
      z: { from: mark },
    });
  }

  /** Retain both grips after a vertical lift. */
  export function liftTwoHand(props: IVertical): IAutoMovieMotionHumanPlay {
    return move("liftTwoHand", props, {
      type: "proportional",
      of: { type: "root", entity: props.prop },
      y: { from: world({ x: 0, y: props.height, z: 0 }) },
    });
  }

  /** Transfer the load to the named surface before withdrawing both hands. */
  export function setDownTwoHand(props: ILed & {
    on: IAutoMovieMotionFrameTarget;
    /** Distance above the support for the final approach, in metres. */
    setback: number;
    /** Distance both hands withdraw after release, in metres. */
    retreat: number;
  }): IAutoMovieMotionHumanPlay {
    const { lead = "right" } = props;
    const helping = AutoMovieMotionHumanSide.other(lead);
    return play("setDownTwoHand", props, claims(props, "arrive"), [
      AutoMovieMotionHumanCustody.place({
        prop: props.prop,
        side: lead,
        target: { type: "rest", on: props.on },
        setback: props.setback,
        retreat: props.retreat,
        start: "start",
        time: "arrive",
        end: "end",
        support: {
          side: helping,
          site: siteOf(props, helping),
          freedom: { type: "fixed" },
          end: "arrive",
        },
      }),
    ]);
  }

  /** Step around the entry root while retaining both holds. */
  export function turn(props: ITurn): IAutoMovieMotionHumanPlay {
    return play(
      "turn",
      props,
      claims(props, "after"),
      [
        AutoMovieMotionHumanCustody.prepareCarry({
          prop: props.prop,
          sides: ["left", "right"],
          start: "start",
          end: "end",
        }),
      ],
      {
        target: { type: "root" },
        arrivalFacing: { type: "yaw", yaw: props.facing },
      },
    );
  }

  /** Follow the box's authored arrival attitude. */
  export function carryBox(props: IRigidRow): IAutoMovieMotionHumanPlay {
    return { ...carry({ ...props, orientation: "hand" }), name: "carryBox" };
  }

  /** Keep the tray upright over the route. */
  export function carryTray(props: IRigidRow): IAutoMovieMotionHumanPlay {
    return {
      ...carry({ ...props, orientation: "upright" }),
      name: "carryTray",
    };
  }

  /** Time the loaded path and the final step to the same arrival. */
  export function carry(props: IParams): IAutoMovieMotionHumanPlay {
    return move(
      "carry",
      props,
      { type: "world", transform: props.arrival },
      props.route,
      props.orientation,
    );
  }

  /** A load that hangs from the arm beside the body, on a body of any size. */
  export interface IHungLoad {
    prop: string;
    side: AutoMovieHumanSide;

    /**
     * The distance of the hand from its shoulder, a share of the arm's length.
     * Near 1 the arm hangs straight under the weight.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    stretch: number;

    /**
     * Degrees the arm is let out from the plumb, which keep a broad load off the leg.
     *
     * @minimum 0
     */
    aside: number;
  }

  /** A load held at a stated place, such as before the belly. */
  export interface IPlacedLoad {
    prop: string;
    side: AutoMovieHumanSide;
    /** The load's pose in the moving body frame, metres. */
    pose: IAutoMovieRigidTransform | IAutoMovieMotionFrameTarget;
  }

  /** Each load, hung from its arm or held at a place. */
  export type ILoad = IHungLoad | IPlacedLoad;

  export interface IHang {
    loads: readonly [ILoad] | readonly [ILoad, ILoad];
    seconds: number;
    hold: number;
  }

  /** Let one or two loads hang from the arms, or bring them to their authored places. */
  export function carryHang(props: IHang): IAutoMovieMotionHumanPlay {
    return play("carryHang", props, [], hanging(props));
  }

  /** Walk with the loads of {@link carryHang}. The route states the gait. */
  export function walkWithLoad(
    props: IHang & { route: IAutoMovieMotionHumanBase.IRoute },
  ): IAutoMovieMotionHumanPlay {
    return play("walkWithLoad", props, [], hanging(props), props.route);
  }

  /**
   * Each load on its arm or at its place.
   *
   * @todo The compiler lacks a held weight that acts on the holder: the trunk that leans
   *   against it and the step that shortens under it. Then the mass of the prop drives both,
   *   and the arm hangs plumb and clear of the legs without `aside`.
   */
  function hanging({ loads }: IHang): Operand[] {
    return loads.flatMap((load: ILoad): Operand[] => {
      const { prop, side } = load;
      if ("pose" in load)
        return [AutoMovieMotionHumanCustody.move({
          prop, lead: side, frame: { type: "root" },
          path: [{ time: "arrive", pose: load.pose }, { time: "end", pose: load.pose }],
        })];
      return [
        AutoMovieMotionHumanCustody.prepareCarry({ prop, sides: [side], orientation: "upright", start: "start", end: "end" }),
        AutoMovieMotionHumanReach.arm({
          side, start: "start", recourse: [],
          stages: [{
            type: "goal", start: "arrive", end: "end",
            // Out to the side and down from there to the stated angle; the palm lies towards the thigh.
            goal: stretchedArm.goal(side, {
              out: 90, up: load.aside - 90, stretch: load.stretch,
              palm: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: -1, z: 0 },
            }),
          }],
        }),
      ];
    });
  }

  function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }

  function siteOf(props: ITabletop, side: AutoMovieHumanSide): string {
    return side === "left" ? props.leftSite : props.rightSite;
  }

  function claims(
    props: ITabletop,
    end: "arrive" | "after",
  ): IAutoMovieMotionHumanPartClaim[] {
    return (["left", "right"] as const).map(
      (side): IAutoMovieMotionHumanPartClaim =>
        AutoMovieMotionHumanSlot.claim({
          entity: props.prop,
          site: siteOf(props, side),
          role: "grip",
          side,
          start: "start",
          end,
        }),
    );
  }

  function move(
    name: string, props: ILed, destination: IAutoMovieMotionFrameTarget,
    route?: IAutoMovieMotionHumanBase.IRoute, orientation?: "hand" | "upright",
  ): IAutoMovieMotionHumanPlay {
    const { lead = "right" } = props;
    return play(
      name,
      props,
      claims(props, "after"),
      [
        AutoMovieMotionHumanCustody.moveHeld(
          {
            performer: props.performer,
            prop: props.prop,
            side: lead,
            axis: "prop",
          },
          {
            frame: world({ x: 0, y: 0, z: 0 }),
            path: [
              { time: "start", pose: { type: "root", entity: props.prop } },
              { time: "arrive", pose: destination },
            ],
            support: {
              site: siteOf(props, AutoMovieMotionHumanSide.other(lead)),
              freedom: { type: "fixed" },
            },
            ...(orientation === undefined ? {} : { orientation }),
          },
        ),
      ],
      route,
    );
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
