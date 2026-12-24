import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetHeld,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { strokeStages } from "../../../internal/play/strokeStages";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../../primitives/human/authoring/navigation/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Work, craft and care tasks on the performer's action clock. */
export namespace AutoMovieMotionHumanTasks {
  /** Bring the held infant to the elbow crook and keep the carrying grip. */
  export function holdInfant(
    { prop, hand, sway, approachSeconds, holdSeconds, support }: IHoldInfant,
  ): IAutoMovieMotionHumanPlay {
    function cradle(crook: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
      return AutoMovieMotionHumanCustody.cradle({
        prop,
        crook,
        time: "held",
        ...(sway === undefined ? {} : { sway }),
      });
    }
    return action("holdInfant", {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "held", length: holdSeconds, fixed: true },
      ],
      names: { end: "relax" },
    }, [
      hand === undefined
        ? AutoMovieMotionHumanReach.side({ type: "holder", prop }, cradle("left"), cradle("right"))
        : cradle(hand),
      ...(support === undefined ? [] : [AutoMovieMotionHumanReach.arm({
        side: support.side, back: "end",
        stages: [{
          type: "goal", start: "held", end: "relax", touch: true,
          goal: {
            effector: { type: "hand", side: support.side, surface: "palm" },
            target: { type: "site", entity: prop, site: support.site }, align: "contact",
          },
        }],
      })]),
    ], {
      family: "holdInfant", decisive: "held",
      interrupts: { any: [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["grip"] }] },
    });
  }

  function action(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    parts: readonly IAutoMovieMotionHumanOperand[],
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
    base: IAutoMovieMotionHumanPartEntered | IAutoMovieMotionHumanOperand = AutoMovieMotionHumanBase.entered(),
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: base.type === "entered"
          ? base
          : { type: "input", operation: base.type, name: "support" },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy,
      },
      binding: {
        timing,
        groups: { work: parts },
        ...(base.type === "entered" ? {} : { operands: { support: base } }),
      },
    };
  }

  /**
   * Authored compression choice: 30 compressions of 5.5 cm in 16.4 seconds, 110 a
   * minute.
   */
  export const CPR = {
    compressions: { count: 30, seconds: 16.4 },
    depthMetres: 0.055,
  } as const;

  /**
   * Stacked compressions on the sternum, with the check before and airway after.
   *
   * One palm presses the sternum and the other one lies on the back of that hand.
   */
  export function cprCompressionsAndRescue(
    p: ICprCompressions,
  ): IAutoMovieMotionHumanPlay {
    const { checkResponsiveness: check, airwayTiltAfter: airway, under = "left" } = p;
    const over: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(under);
    const site = (name: string): IAutoMovieMotionFrameTarget => ({
      type: "site",
      entity: p.casualty,
      site: name,
    });
    const along = (y: number): IAutoMovieRigidTransform => ({
      position: { x: 0, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    function arm(
      side: AutoMovieHumanSide,
      head: string,
      tapped?: string,
    ): IAutoMovieMotionHumanOperand {
      const effector = {
        type: "hand" as const,
        side,
        surface: "palm" as const,
      };
      const press = {
        effector,
        target: site("sternum"),
        align: "contact" as const,
      };
      return AutoMovieMotionHumanReach.arm<string>({
        side, back: "end",
        stages: [
          ...(check === undefined || tapped === undefined ? [] : [{
            type: "goal" as const, start: "tap", end: "tapped", touch: true as const,
            goal: { effector, target: site(tapped), align: "contact" as const },
          }]),
          ...(side === under ? strokeStages({
            start: "pressing", end: "pressed", count: p.compressions.count, touch: true,
            from: press, to: { ...press, offset: along(-p.depthMetres) },
          }) : [{
            type: "goal" as const, start: "pressing", end: "pressed", touch: true as const,
            goal: { effector, target: { type: "site" as const, site: sided("handBack", under) }, align: "contact" as const },
          }]),
          ...(airway === undefined ? [] : [{
            type: "goal" as const, start: "tilt", end: "tilted", touch: true as const,
            goal: { effector, target: site(head), align: "contact" as const },
          }]),
        ],
      });
    }
    return action("cprCompressionsAndRescue", {
      phases: [
        { name: "approach", length: p.approachSeconds, fixed: true, event: false },
        ...(check === undefined ? [] : [
          { name: "tap", length: check.seconds, fixed: true },
          { name: "tapped", length: check.travelSeconds, fixed: true },
        ]),
        { name: "pressing", length: p.compressions.seconds, fixed: true },
        ...(airway === undefined ? [
          { name: "pressed", length: p.withdrawSeconds, fixed: true },
        ] : [
          { name: "pressed", length: airway.travelSeconds, fixed: true },
          { name: "tilt", length: airway.seconds, fixed: true },
          { name: "tilted", length: p.withdrawSeconds, fixed: true },
        ]),
      ],
    }, [
      arm(under, "forehead", sided("shoulder", under)),
      arm(over, "chin"),
      ...(check === undefined ? [] : [AutoMovieMotionHumanLook.at({
        target: site("face"), recruit: "head" as const, start: "tap", end: "tapped",
      })]),
    ], { decisive: "pressing" },
    AutoMovieMotionHumanBase.entered({ require: { base: "kneeling" } }));
  }

  /** Lift a shared piece, carry it over the floor, pivot and set it down. */
  export function twoPersonFurnitureMove(
    p: IFurnitureMove,
  ): IAutoMovieMotionHumanPlay {
    const support = AutoMovieMotionHumanBase.travel({
      ...p.route,
      armSwing: 0,
      start: "carried",
      end: "arrived",
    });
    return action(
      "twoPersonFurnitureMove",
      {
        phases: [
          { name: "grip", length: p.liftSeconds, fixed: true, event: false },
          {
            name: "carried",
            length: {
              type: "operation",
              operation: { type: "input", name: "support" },
            },
            fixed: true,
          },
          { name: "arrived", length: p.setDownSeconds, fixed: true },
        ],
        names: { end: "set" },
      },
      [
        AutoMovieMotionHumanCustody.share<FurnitureInstant>({
          prop: p.prop,
          holders: p.holders,
          frame: p.frame,
          path: [
            { time: "start", pose: p.rest },
            { time: "carried", pose: p.lifted },
            { time: "arrived", pose: p.doorway ?? p.arrived },
            { time: "set", pose: p.destination },
          ],
        }),
      ],
      { decisive: "set" },
      support,
    );
  }

  /** Trace a held brush on the surface and keep the grip for another stroke. */
  export function paintStroke(p: IPaintStroke): IAutoMovieMotionHumanPlay {
    return action(
      "paintStroke",
      {
        phases: [{ name: "stroke", length: p.seconds, fixed: true }],
      },
      [
        AutoMovieMotionHumanTrace.tool({
          effector: { type: "held", prop: p.brush, site: p.tip },
          path: p.path,
          frame: p.surface,
          start: "stroke",
          end: "end",
        }),
      ],
      {
        decisive: "stroke",
        interrupts: {
          paintStroke: [
            {
              window: { start: 1, end: 1 },
              kind: "inertialize",
              entry: 0,
              keep: ["grip"],
            },
          ],
        },
      },
    );
  }

  /** Lower the blade to the soil, draw it through the bed and lift it clear. */
  export function hoeBed(p: IHoeBed): IAutoMovieMotionHumanPlay {
    return action(
      "hoeBed",
      {
        phases: [
          { name: "lower", length: p.lowerSeconds, fixed: true, event: false },
          { name: "bite", length: p.pullSeconds, fixed: true },
          { name: "pullEnd", length: p.liftSeconds, fixed: true },
        ],
        names: { end: "lifted" },
      },
      [
        AutoMovieMotionHumanTrace.tool({
          effector: { type: "held", prop: p.hoe, site: p.blade },
          frame: p.bed,
          path: {
            type: "polyline",
            points: [p.raised, p.bite, p.pullEnd, p.lifted],
          },
          start: "start",
          end: "lifted",
          times: ["start", "bite", "pullEnd", "lifted"],
        }),
      ],
      { decisive: "bite" },
    );
  }

  /** Align the bedding site with the course and hold it square through the dwell. */
  export function setBrick(p: ISetBrick): IAutoMovieMotionHumanPlay {
    return action(
      "setBrick",
      {
        phases: [
          {
            name: "approach",
            length: p.approachSeconds,
            fixed: true,
            event: false,
          },
          { name: "bedded", length: p.bedSeconds, fixed: true },
          { name: "released", length: p.withdrawSeconds, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanCustody.place({
          prop: p.brick,
          side: p.side,
          via: p.beddingSite,
          setback: p.setback,
          retreat: p.retreat,
          target: { type: "rest", on: p.course },
          freedom: { type: "fixed" },
          start: "start",
          time: "bedded",
          holdEnd: "released",
          end: "end",
        }),
      ],
      { decisive: "bedded" },
    );
  }

  /** Give all holders one load path and each performer a separate route. */
  export function carryWorkLoad(p: ICarryWorkLoad): IAutoMovieMotionHumanPlay {
    const support = p.route === undefined
      ? AutoMovieMotionHumanBase.stand()
      : AutoMovieMotionHumanBase.travel({
          ...p.route,
          armSwing: 0,
          start: "carry",
          end: "carried",
        });
    return action(
      "carryWorkLoad",
      {
        phases: [
          {
            name: "carry",
            length: p.route === undefined
              ? p.travelSeconds
              : {
                  type: "operation",
                  operation: { type: "input", name: "support" },
                },
            fixed: true,
          },
          { name: "carried", length: p.settleSeconds, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanCustody.share<WorkCarryInstant>({
          prop: p.load,
          holders: p.holders,
          frame: p.frame,
          path: [
            { time: "carry", pose: p.departure },
            { time: "carried", pose: p.arrival },
            { time: "end", pose: p.arrival },
          ],
        }),
      ],
      { decisive: "carried" },
      support,
    );
  }

  /** Reach the inspection point and withdraw without leaving the lying support. */
  export function workUnderCar(p: IWorkUnderCar): IAutoMovieMotionHumanPlay {
    return action(
      "workUnderCar",
      {
        phases: [
          {
            name: "approach",
            length: p.approachSeconds,
            fixed: true,
            event: false,
          },
          { name: "contact", length: p.holdSeconds, fixed: true },
          { name: "withdraw", length: p.withdrawSeconds, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanReach.arm({
          side: p.side,
          back: "end",
          stages: [
            {
              type: "goal",
              start: "contact",
              end: "withdraw",
              goal: {
                effector: { type: "hand", side: p.side },
                target: p.target,
                align: "contact",
              },
            },
          ],
        }),
      ],
      { decisive: "contact" },
      AutoMovieMotionHumanBase.entered({
        require: {
          base: "lying",
          bearing: [{ part: "back", kind: "lie" }],
          free: [p.side],
        },
      }),
    );
  }

  /**
   * Move the roll's material point around the receiving limb.
   *
   * A strip staged as a soft cloth that is anchored to that point and to the limb, and that
   * takes the limb as a collider, is led round it by the roll.
   *
   * @todo Waits for a soft thing that comes off a roll. Then the strip grows by the length of
   *   the way and lies on the limb behind the roll.
   */
  export function wrapBandage(p: IWrapBandage): IAutoMovieMotionHumanPlay {
    return action(
      "wrapBandage",
      {
        phases: [{ name: "wrap", length: p.seconds, fixed: true }],
        names: { end: "wrapped" },
      },
      [
        AutoMovieMotionHumanTrace.tool({
          effector: { type: "held", prop: p.roll, site: p.site },
          frame: p.limb,
          path: p.path,
          start: "wrap",
          end: "wrapped",
        }),
      ],
      { decisive: "wrapped" },
    );
  }

  /**
   * Pass a needle below the fabric and draw it back out through the second hole.
   *
   * A thread staged as a soft cord that is anchored to the eye of the needle follows it.
   *
   * @todo Waits for a soft cord that runs through a named place of another thing. Then the
   *   thread stays in the two holes and draws the fabric together at `drawn`.
   */
  export function sewStitch(p: ISewStitch): IAutoMovieMotionHumanPlay {
    return action("sewStitch", {
      phases: [
        { name: "insert", length: p.insertSeconds, fixed: true, event: false },
        { name: "pierced", length: p.passSeconds, fixed: true },
        { name: "underFabric", length: p.emergeSeconds, fixed: true },
        { name: "emerged", length: p.drawSeconds, fixed: true },
      ],
      names: { end: "drawn" },
    }, needle(p, p.fabric,
      [p.ready, p.pierced, p.underFabric, p.emerged, p.drawn],
      ["insert", "pierced", "underFabric", "emerged", "drawn"],
    ), { decisive: "pierced" });
  }

  /**
   * Guide a stitch in the frame of the other hand's resting needle.
   *
   * @todo Waits for a soft cord that runs through a named place of another thing. Then the
   *   needle takes the yarn along from `wrapped` and leaves it as a loop at `slipped`.
   */
  export function knitStitch(p: IKnitStitch): IAutoMovieMotionHumanPlay {
    return action("knitStitch", {
      phases: [
        { name: "insert", length: p.insertSeconds, fixed: true, event: false },
        { name: "inserted", length: p.wrapSeconds, fixed: true },
        { name: "wrapped", length: p.drawSeconds, fixed: true },
        { name: "drawn", length: p.slipSeconds, fixed: true },
      ],
      names: { end: "slipped" },
    }, [
      AutoMovieMotionHumanCustody.prepareCarry({
        prop: p.restingNeedle.prop, sides: [p.side === "left" ? "right" : "left"],
        start: "start", end: "end",
      }),
      ...needle(p, p.restingNeedle,
        [p.ready, p.inserted, p.wrapped, p.drawn, p.slipped],
        ["insert", "inserted", "wrapped", "drawn", "slipped"],
      ),
    ], { decisive: "drawn" });
  }

  /** Place both palms together from a kneel and keep them there. */
  export function cprReach(p: ICprReach): IAutoMovieMotionHumanPlay {
    function palm(
      side: AutoMovieHumanSide,
      target: IAutoMovieMotionFrameTarget,
    ) {
      return AutoMovieMotionHumanReach.arm({
        side,
        recourse: p.recourse ?? ["lean"],
        stages: [
          {
            type: "goal",
            start: "handsPlaced",
            end: "end",
            goal: { effector: { type: "hand", side }, target, align: "frame" },
          },
        ],
      }).props;
    }
    return action(
      "cprReach",
      {
        phases: [
          { name: "reach", length: p.reachSeconds, fixed: true, event: false },
          { name: "handsPlaced", length: p.holdSeconds, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanReach.both({
          left: palm("left", p.leftPalm),
          right: palm("right", p.rightPalm),
        }),
      ],
      { decisive: "handsPlaced" },
      AutoMovieMotionHumanBase.entered({ require: { base: "kneeling" } }),
    );
  }

  /** Let the sternum yield to the partner's live press on the entered lying support. */
  export function cprChestResponse(
    p: ICprChestResponse,
  ): IAutoMovieMotionHumanPlay {
    return action(
      "cprChestResponse",
      {
        phases: [{ name: "compressionWindow", length: p.seconds, fixed: true }],
      },
      [
        AutoMovieMotionHumanBearing.compress({
          site: { type: "site", site: "sternum" },
          by: p.by,
          depth: p.depth,
          start: "compressionWindow",
          end: "end",
        }),
      ],
      {},
      AutoMovieMotionHumanBase.entered({
        require: { base: "lying", bearing: [{ part: "back", kind: "lie" }] },
      }),
    );
  }

  /** An infant cradled in its carrying arm. */
  export interface IHoldInfant {
    /** The infant prop already held at entry. */
    prop: string;
    /** The carrying hand, inferred from entry custody when absent. */
    hand?: AutoMovieHumanSide;
    /**
     * Positive seconds from entry to the cradle.
     *
     * @exclusiveMinimum 0
     */
    approachSeconds: number;
    /** Seconds in the cradle before the end cut. */
    holdSeconds: number;
    /** Rocking during the hold, absent for a still hold. */
    sway?: IAutoMovieMotionHumanCustody.ISway;
    /** The other hand under the infant, on that site; one arm when absent. */
    support?: { side: AutoMovieHumanSide; site: string };
  }

  /** Compressions on a lying casualty from a kneel. */
  export interface ICprCompressions {
    casualty: string;
    /** The presses, down and up, and the seconds all of them take. */
    compressions: { count: number; seconds: number };
    depthMetres: number;
    /** The hand whose palm is on the chest under the other one; the left one when absent. */
    under?: AutoMovieHumanSide;
    /** Seconds to the first contact, and from the last one back to the entered posture. */
    approachSeconds: number;
    withdrawSeconds: number;
    /** Tap the shoulder and look at the face first, then move to the chest; none when absent. */
    checkResponsiveness?: { seconds: number; travelSeconds: number };
    /** Move to the forehead and chin after the compressions; none when absent. */
    airwayTiltAfter?: { seconds: number; travelSeconds: number };
  }

  /** One performer's part of a two-person furniture move. */
  export interface IFurnitureMove {
    /** The free rigid prop with a named site for each of the four grips. */
    prop: string;
    frame: IAutoMovieMotionFrameTarget;
    /** Ordered grips of all carriers, with their subjects. */
    holders: readonly IAutoMovieMotionHumanCustody.IHolder<FurnitureInstant>[];
    /** The prop's poses in `frame`: at rest, lifted, over the new spot and set. */
    rest: IAutoMovieRigidTransform;
    lifted: IAutoMovieRigidTransform;
    arrived: IAutoMovieRigidTransform;
    destination: IAutoMovieRigidTransform;
    /** The pose turned to pass a doorway, instead of `arrived`; none when absent. */
    doorway?: IAutoMovieRigidTransform;
    /** This performer's route; its steps set the carry. */
    route: Omit<IAutoMovieMotionHumanBase.IRoute, "armSwing">;
    liftSeconds: number;
    setDownSeconds: number;
  }

  /** Instants of the shared furniture clock. */
  export type FurnitureInstant = "start" | "grip" | "carried" | "arrived" | "set" | "end";

  /** A brush and its paced, surface-relative stroke. */
  export interface IPaintStroke {
    /** The held brush subject. */
    brush: string;
    /** The material site on the bristles. */
    tip: string;
    /** The surface frame, read live. */
    surface: IAutoMovieMotionFrameTarget;
    /** Bristle waypoints in metres in that frame. */
    path: IAutoMovieMotionHumanTracePolyline;
    /** Seconds from the first bristle waypoint to the last. */
    seconds: number;
  }

  /** One hand-hoe draw, with points in metres in the bed frame. */
  export interface IHoeBed {
    /** The held hoe subject. */
    hoe: string;
    /** The blade's material site. */
    blade: string;
    /** The bed frame, read live. */
    bed: IAutoMovieMotionFrameTarget;
    /** Blade position on entry. */
    raised: IAutoMovieVector3;
    /** Blade position at first soil contact. */
    bite: IAutoMovieVector3;
    /** Blade position at the end of the pull. */
    pullEnd: IAutoMovieVector3;
    /** Blade position clear of the soil. */
    lifted: IAutoMovieVector3;
    /** Seconds to first contact. */
    lowerSeconds: number;
    /** Seconds along the bed. */
    pullSeconds: number;
    /** Seconds to lift clear. */
    liftSeconds: number;
  }

  /** A single brick laid by the hand already holding it. */
  export interface ISetBrick {
    /** Length of the final straight approach in metres. */
    setback: number;
    /** Distance the placing hand withdraws after release in metres. */
    retreat: number;
    /** The held brick subject. */
    brick: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The material site on the brick's bearing face. */
    beddingSite: string;
    /** The matching bedding frame on the fixed course. */
    course: IAutoMovieMotionFrameTarget;
    /** Seconds for transport and final approach. */
    approachSeconds: number;
    /** Seconds held on the course before release. */
    bedSeconds: number;
    /** Seconds from release until the hand returns. */
    withdrawSeconds: number;
  }

  /** One carry of a rigid shared load over a fixed course. */
  export type ICarryWorkLoad = {
    /** Free rigid prop with a named site for each grip. */
    load: string;
    /** World frame or the root of a stationary fixture framing both keys. */
    frame: IAutoMovieMotionFrameTarget;
    /** Load pose in `frame` at the start of the carry. */
    departure: IAutoMovieRigidTransform;
    /** Load pose in `frame` at `carried`. */
    arrival: IAutoMovieRigidTransform;
    /** Ordered grips shared by all actors, with subjects when there is a partner. */
    holders: readonly IAutoMovieMotionHumanCustody.IHolder<WorkCarryInstant>[];
    /** Seconds holding the arrival mark before the action ends. */
    settleSeconds: number;
  } & (
    | {
        /** This performer's floor route; its step sequence sets the carry duration. */
        route: Omit<IAutoMovieMotionHumanBase.IRoute, "armSwing">;
        travelSeconds?: never;
      }
    | {
        route?: never;
        /** Seconds from departure to arrival for a carry between planted marks. */
        travelSeconds: number;
      }
  );

  /** Instants on every performer's copy of the common carry clock. */
  export type WorkCarryInstant = "start" | "carry" | "carried" | "end";

  /** One supported arm reach under a stationary vehicle. */
  export interface IWorkUnderCar {
    /** The free working hand. */
    side: AutoMovieHumanSide;
    /** Palm contact frame with its +Y facing out from the vehicle surface. */
    target: IAutoMovieMotionFrameTarget;
    /** Seconds to reach the contact. */
    approachSeconds: number;
    /** Seconds holding the contact. */
    holdSeconds: number;
    /** Seconds returning the palm to the entry posture. */
    withdrawSeconds: number;
  }

  /** One pass of a rigid roll with the bandage strip staged in the scene. */
  export interface IWrapBandage {
    /** The bandage roll already in hand. */
    roll: string;
    /** The material point on the roll guided around the limb. */
    site: string;
    /** The receiving limb's frame, read live. */
    limb: IAutoMovieMotionFrameTarget;
    /** Ordered waypoints in metres in the limb's frame. */
    path: IAutoMovieMotionHumanTracePolyline;
    /** Fixed seconds from the first waypoint to the last. */
    seconds: number;
  }

  /** A hand-sewn stitch, with points in metres in the fabric frame. */
  export interface ISewStitch {
    /** The needle held by the stitching hand. */
    needle: string;
    /** Its point site. */
    tip: string;
    /** The frame of the seam at this stitch. */
    fabric: IAutoMovieMotionFrameTarget;
    /** The needle point on entry. */
    ready: IAutoMovieVector3;
    /** The point marking needle entry into the seam. */
    pierced: IAutoMovieVector3;
    /** The waypoint beneath the fabric before the needle rises. */
    underFabric: IAutoMovieVector3;
    /** The point where the needle emerges. */
    emerged: IAutoMovieVector3;
    /** The point after the needle is drawn clear. */
    drawn: IAutoMovieVector3;
    /** Seconds until needle entry. */
    insertSeconds: number;
    /** Seconds from entry to the waypoint beneath the fabric. */
    passSeconds: number;
    /** Seconds from below the fabric to emergence. */
    emergeSeconds: number;
    /** Seconds to draw clear. */
    drawSeconds: number;
    /** The needle hand. */
    side: AutoMovieHumanSide;
    /** That hand's ordered digit keys on the stitch clock. */
    digits: readonly IAutoMovieMotionHumanHand.ISequenceKey<SewInstant>[];
  }

  /** One knit stitch, with points in metres in the resting needle's frame. */
  export interface IKnitStitch {
    /** The working needle's subject. */
    needle: string;
    /** Its point site. */
    tip: string;
    /** The needle already held by the other hand. */
    restingNeedle: IAutoMovieMotionFrameTargetHeld;
    /** Working point on entry. */
    ready: IAutoMovieVector3;
    /** Working point inside the old loop. */
    inserted: IAutoMovieVector3;
    /** Working point at the yarn pickup. */
    wrapped: IAutoMovieVector3;
    /** Working point after drawing the yarn through. */
    drawn: IAutoMovieVector3;
    /** Working point clear of the old loop. */
    slipped: IAutoMovieVector3;
    /** Seconds to enter the old loop. */
    insertSeconds: number;
    /** Seconds to gather the yarn. */
    wrapSeconds: number;
    /** Seconds to draw the yarn through. */
    drawSeconds: number;
    /** Seconds to clear the old loop. */
    slipSeconds: number;
    /** The working hand. */
    side: AutoMovieHumanSide;
    /** Its ordered digit keys on the stitch clock. */
    digits: readonly IAutoMovieMotionHumanHand.ISequenceKey<KnitInstant>[];
  }

  /** A prepositioned rescuer's palm placement. */
  export interface ICprReach {
    /** The left palm's contact frame, +Y facing the palm. */
    leftPalm: IAutoMovieMotionFrameTarget;
    /** The right palm's contact frame, +Y facing the palm. */
    rightPalm: IAutoMovieMotionFrameTarget;
    /** Seconds from the entry posture to the hand stack. */
    reachSeconds: number;
    /** Seconds to hold the hand stack. */
    holdSeconds: number;
    /**
     * What the body does, in order, for a palm beyond the arm; the trunk leans when absent,
     * so that the shoulders come over the palms, and an empty list refuses such a palm.
     */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
  }

  /** A lying casualty's response under a separately placed pressing frame. */
  export interface ICprChestResponse {
    /** The press contact, such as the lower rescuer palm's site, read live. */
    by: IAutoMovieMotionFrameTarget;
    /** The depth limit in metres, within the body's compressible range. */
    depth: number;
    /** Fixed seconds to read the contact. */
    seconds: number;
  }

  /** Instants of the running stitch, including needle entry and emergence. */
  export type SewInstant =
    | "start"
    | "insert"
    | "pierced"
    | "underFabric"
    | "emerged"
    | "drawn"
    | "end";

  /** Instants of the knit stitch, from entry through slipping the old loop. */
  export type KnitInstant =
    | "start"
    | "insert"
    | "inserted"
    | "wrapped"
    | "drawn"
    | "slipped"
    | "end";

  function needle(
    p: ISewStitch | IKnitStitch,
    frame: IAutoMovieMotionFrameTarget,
    points: readonly IAutoMovieVector3[],
    times: readonly string[],
  ): IAutoMovieMotionHumanOperand[] {
    const work: IAutoMovieMotionHumanOperand[] = [
      AutoMovieMotionHumanCustody.prepareCarry({
        prop: p.needle,
        sides: [p.side],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanTrace.tool<string>({
        effector: { type: "held", prop: p.needle, site: p.tip },
        frame,
        path: { type: "polyline", points },
        times,
        start: "insert",
        end: "end",
      }),
    ];
    if (p.digits.length !== 0)
      work.push(AutoMovieMotionHumanHand.sequence<string>({
        side: p.side, prop: p.needle, keys: p.digits,
      }));
    return work;
  }
}
