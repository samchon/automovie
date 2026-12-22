import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStagger,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanForce } from "../../../primitives/human/authoring/balance/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";

/** Staged responses to threats and physical responses to loads. */
export namespace AutoMovieMotionHumanReaction {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  function response(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    body: IAutoMovieMotionHumanOperand,
    policy: IPlay["law"]["policy"],
  ): IPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: body.type, name: "body" },
        parts: [], policy,
      },
      binding: { timing, operands: { body } },
    };
  }

  function gesture(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    layers: readonly IAutoMovieMotionHumanOperand[],
    policy: IPlay["law"]["policy"],
    feet?: IAutoMovieMotionHumanOperand,
  ): IPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: feet ? { type: "input", operation: feet.type, name: "feet" } : AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "layers", over: ["base"] }],
        policy,
      },
      binding: { timing, groups: { layers }, ...(feet && { operands: { feet } }) },
    };
  }

  /** Seconds to seat contact, from seat to back, and resting on the back. */
  export interface IKnockdown {
    seated: number;
    roll: number;
    hold: number;
  }

  /** Buckle onto the seat and roll supine on the same floor. */
  export function knockdown({ seated, roll, hold }: IKnockdown): IPlay {
    return response("knockdown", {
      phases: [
        { name: "falling", length: seated, fixed: true, event: false },
        { name: "seated", length: roll, fixed: true },
        { name: "down", length: hold, fixed: true, still: true },
      ],
      names: { seated: "stroke", down: "relax" },
    }, AutoMovieMotionHumanBase.lieDown({
      start: "start",
      // A knocked-down body falls onto its seat instead of lowering there.
      route: [
        { posture: "sit", time: "seated", balance: "free" },
        { posture: "supine", time: "down" },
      ],
    }), { decisive: "seated" });
  }

  export interface IBalanceRecovery {
    /** World impulse in newton-seconds. */
    impulse: IAutoMovieVector3;
    /** Seconds before and after the disturbance. */
    wait: number;
    recover: number;
  }

  /** Let the body absorb the disturbance or take capture steps. */
  export function balanceRecovery({ wait, recover, impulse }: IBalanceRecovery): IPlay {
    const play = response("balanceRecovery", {
      phases: [
        { name: "wait", length: wait, fixed: true, event: false },
        { name: "disturbed", length: recover, fixed: true },
      ],
    }, AutoMovieMotionHumanStep.capture({ time: "disturbed", end: "end", impulse }),
    {
      decisive: "disturbed",
      interrupts: { any: [{
        window: { start: "disturbed", end: 1 }, kind: "inertialize", entry: 0, keep: ["grip"],
      }] },
    });
    return {
      ...play,
      law: { ...play.law, onBaseFailure: { events: "none", policy: "omit" } },
    };
  }

  export interface IIceSlip {
    side: AutoMovieHumanSide;
    /** Heel travel in metres along the entered heading. */
    travel: number;
    /** Seconds sliding and righting the trunk. */
    slip: number;
    recover: number;
    /** Backward lean in degrees at the new plant. */
    lean: number;
  }

  /** Slide one bearing heel while keeping the opposite foot planted. */
  export function slipOnIce({ side, travel, slip, recover, lean }: IIceSlip): IPlay {
    return {
      name: "slipOnIce",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "footSlide", name: "heel" },
        parts: [{ type: "input", operation: "trunkLean", name: "lean", over: ["base"] }],
        policy: { decisive: "slipped" },
      },
      binding: {
        timing: {
          phases: [
            { name: "slipped", length: slip, fixed: true },
            { name: "caught", length: recover, fixed: true },
          ],
          names: { end: "recovered" },
        },
        operands: {
          heel: { type: "footSlide", props: {
            side, start: "slipped", end: "caught", part: "heel",
            along: { x: 0, y: 0, z: travel },
          } },
          lean: { type: "trunkLean", props: {
            start: "slipped", end: "recovered",
            rise: { start: "slipped", end: "caught" },
            fall: { start: "caught", end: "recovered" },
            toward: { type: "heading", azimuth: 180 }, angle: lean, share: "spine",
          } },
        },
      },
    };
  }

  /** A throw names the partner and the fulcrum the body rolls over. */
  export type IPerturb =
    | Omit<IAutoMovieMotionHumanPerturb.IParams, "outcome" | "partner" | "fulcrum" | "on"> & {
        outcome?: Exclude<IAutoMovieMotionHumanPerturb.IParams["outcome"], "thrown">;
      }
    | IAutoMovieMotionHumanPerturb.IParams & {
        outcome: "thrown";
        partner: string;
        fulcrum: NonNullable<IAutoMovieMotionHumanPerturb.IParams["fulcrum"]>;
      };

  /** Answer the actual load and let the response determine its duration. */
  export function perturb(props: IPerturb): IPlay {
    const { manner, outcome } = props;
    return response("perturb", {
      ...(manner === undefined ? {} : { manner }),
      phases: [{
        name: "answer", event: false,
        length: { type: "operation", operation: { type: "input", name: "body" } },
      }],
    }, outcome === "thrown"
      ? AutoMovieMotionHumanForce.pivot({
          start: "start", end: "end", by: props.partner, fulcrum: props.fulcrum,
          ...(props.on === undefined ? {} : { on: props.on }),
        })
      : AutoMovieMotionHumanForce.respond({
          start: "start", end: "end",
          ...(outcome === undefined || outcome === "auto" ? {} : {
            outcome: outcome === "yield" ? "drawn" : outcome,
          }),
        }), {});
  }

  /** Catch a push at the stated speed. The first landing closes the swing. */
  export function stagger({ target, speed, manner }: IAutoMovieMotionHumanStagger.IParams): IPlay {
    const operation = { type: "input", name: "body" } as const;
    return response("stagger", {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "pushed", fixed: true, event: false,
          length: { type: "operation", operation, end: "tipped" } },
        { name: "tipped", fixed: true,
          length: { type: "operation", operation, start: "tipped", end: "caught" } },
        { name: "caught", length: { type: "operation", operation, start: "caught" } },
      ],
      names: { caught: ["stroke", "relax"] },
    }, AutoMovieMotionHumanForce.respond({
      start: "start", end: "end", outcome: "step",
      push: { speed, ...(target === undefined ? {} : { from: AutoMovieMotionHumanFrame.of({ target }) }) },
    }), { decisive: "caught" });
  }

  /** The staging supplies the speed imparted by the shoving hand. */
  export function shoved(props: IAutoMovieMotionHumanStagger.IParams): IPlay {
    return { ...stagger(props), name: "shoved" };
  }

  /** Drop under the threat and return to standing. */
  export function duck(props: Parameters<typeof AutoMovieMotionHumanEveryday.crouch>[0]): IPlay {
    return { ...AutoMovieMotionHumanEveryday.crouch(props), name: "duck" };
  }

  /** Lower through the hands onto the front and remain there. */
  export function diveForCover(
    props: AutoMovieMotionHumanFloor.ITransfer & { from: "standing" | "low" },
  ): IPlay {
    return { ...AutoMovieMotionHumanFloor.lieDown({ ...props, kind: "prone" }), name: "diveForCover" };
  }

  export interface IDodge {
    /** Rightward travel in metres. */
    length: number;
    /** Seconds to land the near foot, then to restore the stance. */
    leadSeconds: number;
    followSeconds: number;
    /** Stance turn in degrees toward the left. */
    turn?: number;
  }

  /** Step right once without replacing the entered upper-body guard. */
  export function dodge({ length, leadSeconds, followSeconds, turn }: IDodge): IPlay {
    return response("dodge", {
      phases: [
        { name: "lead", length: leadSeconds, fixed: true, event: false },
        { name: "follow", length: followSeconds, fixed: true },
      ],
    }, AutoMovieMotionHumanStep.shuffle({
      travel: { type: "stance", direction: "right", length },
      start: "start", end: "follow",
      follow: { type: "step", start: "follow", end: "end" },
      ...(turn === undefined ? {} : { turn }),
    }), { decisive: "step1" });
  }

  export interface IStartle {
    target?: IAutoMovieMotionTarget;
    /** Seconds to reach the protective peak and return to rest. */
    rise: number;
    recover: number;
    /** Trunk lean and neck flexion in degrees at the peak. */
    lean: number;
    duck: number;
    /** Hip displacement in metres away from the threat. */
    shift: number;
    /** Authored fist goals in front of the face. Occupied hands keep their grips. */
    left: IAutoMovieMotionHumanEffectorGoal;
    right: IAutoMovieMotionHumanEffectorGoal;
  }

  export interface IFlinch extends IStartle {
    /** Fraction of the stated peak angles and shift. */
    intensity?: number;
  }

  /** Reach the protective peak over `rise` seconds and return over `recover` seconds. */
  export function flinch(props: IFlinch): IPlay {
    const { target, rise, recover, lean, shift, duck, intensity = 1 } = props;
    const window = {
      start: "start", end: "end",
      rise: { start: "start", end: "stroke" },
      fall: { start: "relax", end: "end" },
    };
    const interrupt = {
      kind: "inertialize", entry: 0, window: { start: 0, end: 1 }, keep: ["grip"],
    } as const;
    return gesture("flinch", {
      phases: [
        { name: "strokeStart", length: rise, fixed: true },
        { name: "stroke", length: 0, fixed: true },
        { name: "relax", length: recover, fixed: true },
      ],
    }, [
      { type: "trunkLean", props: {
        ...window, share: "hips", angle: lean * intensity, shift: shift * intensity,
        toward: target === undefined
          ? { type: "heading", azimuth: 180 }
          : { type: "target", target: AutoMovieMotionHumanFrame.of({ target }), away: true },
      } },
      { type: "add", props: { ...window, angles: { neck: [duck * intensity, 0, 0] } } },
      cover("left", props.left),
      cover("right", props.right),
    ], {
      decisive: "stroke",
      interrupts: {
        any: [{ ...interrupt, window: { start: "stroke", end: 1 } }],
        borne: [interrupt], stagger: [interrupt], knockdown: [interrupt],
      },
    });
  }

  function cover(side: AutoMovieHumanSide, goal: IAutoMovieMotionHumanEffectorGoal): IAutoMovieMotionHumanOperand {
    return {
      type: "freeHand", side,
      operation: AutoMovieMotionHumanReach.arm({
        side, shape: "fist", back: "end",
        stages: [{ type: "goal", goal, start: "stroke", end: "stroke" }],
      }),
    };
  }

  /** Use the full authored protective pose. */
  export function startle(props: IStartle): IPlay {
    return { ...flinch({ ...props, intensity: 1 }), name: "startle" };
  }

  export interface IContact {
    target?: IAutoMovieMotionTarget;
    /** Seconds to reach the peak, hold and return. */
    rise: number;
    hold: number;
    recover: number;
    /** Fraction of the staged angles and displacement. */
    intensity?: number;
  }

  export interface IHead extends IContact {
    /** Degrees of head turn and tilt. */
    yaw: number;
    roll: number;
  }

  export interface ITrunk extends IContact {
    /** Trunk lean in degrees. */
    lean: number;
    /** Hip travel in metres. */
    shift: number;
    /** Impact speed in degrees per second and the accompanying step on start, stroke, relax and end. */
    recoil?: {
      speed: number;
      feet: Omit<IAutoMovieMotionHumanBase.IFootwork<string>, "phases" | "start" | "end">;
    };
  }

  export type IGive = (IHead & { part: "head" } | ITrunk & { part: "trunk" }) & {
    way: "away" | "toward";
  };

  /** Yield on the entered support and keep both arms in their entered roles. */
  export function give(props: IGive): IPlay {
    const { rise, hold, recover, intensity = 1 } = props;
    const target = props.target === undefined ? undefined : AutoMovieMotionHumanFrame.of({ target: props.target });
    const away: boolean = props.way === "away";
    const window = {
      start: "start", end: "end",
      rise: { start: "start", end: "stroke" },
      fall: { start: "relax", end: "end" },
    };
    const layer: IAutoMovieMotionHumanOperand = props.part === "trunk"
      ? { type: "trunkLean", props: {
          ...window, share: "hips", angle: props.lean * intensity, shift: props.shift * intensity,
          ...(props.recoil && { recoil: props.recoil.speed }),
          toward: target === undefined
            ? { type: "heading", azimuth: away ? 180 : 0 }
            : { type: "target", target, away },
        } }
      : target === undefined
        ? turn(props, "left")
        : {
            type: "sided", by: { type: "toward", target, ...(away ? { other: true } : {}) },
            left: turn(props, "left"), right: turn(props, "right"),
          };
    return gesture("give", {
      phases: [
        { name: "strokeStart", length: rise, fixed: true },
        { name: "stroke", length: hold, fixed: true, still: true },
        { name: "relax", length: recover, fixed: true },
      ],
    }, [layer], { decisive: "strokeStart" }, props.part === "trunk" && props.recoil
      ? AutoMovieMotionHumanBase.footwork({ ...props.recoil.feet, start: "start", end: "end" }) : undefined);

    function turn(head: IHead, toward: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
      return { type: "lookTilt", props: {
        ...window, toward, yaw: head.yaw * intensity, roll: head.roll * intensity,
      } };
    }
  }

  /** Turn the head away from the passing hand. */
  export function slapped(props: IHead): IPlay {
    return { ...give({ ...props, part: "head", way: "away" }), name: "slapped" };
  }

  /** Follow the grabbing hand with the trunk. */
  export function grabbed(props: ITrunk): IPlay {
    return { ...give({ ...props, part: "trunk", way: "toward" }), name: "grabbed" };
  }

  /** Move the trunk away from the incoming hand. */
  export function leanBack(props: ITrunk): IPlay {
    return { ...give({ ...props, part: "trunk", way: "away" }), name: "leanBack" };
  }
}
