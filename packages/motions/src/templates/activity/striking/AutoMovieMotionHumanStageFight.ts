import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import type { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanWeapon as Weapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTouch as Touch } from "../../interaction/touch/AutoMovieMotionHumanTouch";

type Timing = contactPlay.Timing;

/** Digital prop displays and choreographed contacts on the entered stance. */
export namespace AutoMovieMotionHumanStageFight {
  export interface IShow {
    performer: string;
    prop: string;
    hand: AutoMovieHumanSide;
    frame: IAutoMovieMotionFrameTarget;
    path: readonly IAutoMovieMotionHumanCustody.IKey<string>[];
    windup: number;
    approach: number;
    hold: number;
    recover: number;
  }

  /** Stage a held prop through its authored path and accent, with no impact response. */
  export function stageProp(props: IShow): IAutoMovieMotionHumanPlay {
    const { performer, prop, hand, frame, path } = props;
    return {
      name: "stageProp",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "display", over: ["base"] }],
        policy: { decisive: "stroke" },
      },
      binding: {
        timing: {
          phases: [
            { name: "windup", length: props.windup, fixed: true, event: false },
            { name: "strokeStart", length: props.approach, fixed: true },
            { name: "stroke", length: props.hold, fixed: true },
            { name: "strokeEnd", length: props.recover, fixed: true },
          ],
        },
        groups: {
          display: [
            AutoMovieMotionHumanCustody.moveHeld(
              { performer, prop, side: hand, axis: "prop" },
              { frame, path },
            ),
          ],
        },
      },
    };
  }

  /**
   * Bring a held prop to a display pose on a screen cue and back, over any other
   * action.
   *
   * Events: `accent` at the pose and `restore` as it leaves.
   *
   * @param props The actor, held prop, root-relative pose and seconds.
   */
  export function propCue(
    props: IAutoMovieMotionHumanStageProp.ICue & { performer: string },
  ): IAutoMovieMotionHumanPlay {
    const { performer, prop, hand, pose, approach, hold, recover } = props;
    const entry = { type: "root", entity: prop } as const;
    return {
      name: "propCue",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "inputs", name: "display", over: ["base"], chained: true },
        ],
        policy: { decisive: "accent" },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: approach, fixed: true, event: false },
            { name: "accent", length: hold, fixed: true, still: true },
            { name: "restore", length: recover, fixed: true },
          ],
        },
        groups: {
          display: [
            AutoMovieMotionHumanCustody.moveHeld(
              { performer, prop, side: hand, axis: "prop" },
              {
                frame: { type: "root" },
                path: [
                  { time: "start", pose: entry },
                  { time: "accent", pose },
                  { time: "restore", pose },
                  { time: "end", pose: entry },
                ],
              },
            ),
          ],
        },
      },
    };
  }

  export interface IContact extends Timing {
    hand: AutoMovieHumanSide;
    target: IAutoMovieMotionFrameTarget;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
  }

  /** Bring the open palm to the partner's live mark. */
  export function slap(props: IContact): IAutoMovieMotionHumanPlay {
    return contact("slap", props, "palm");
  }

  /** Reverse the contacting surface without reversing the target normal. */
  export function backhand(props: IContact): IAutoMovieMotionHumanPlay {
    return contact("backhand", props, "handBack");
  }

  /** Alternate between the named fingertip contact and the withdrawn mark. */
  export function poke(
    props: IContact & { count: number; away: IAutoMovieMotionFrameTarget },
  ): IAutoMovieMotionHumanPlay {
    const effector = {
      type: "hand",
      side: props.hand,
      surface: "indexTip",
    } as const;
    const play = Touch.touch({
      ...props,
      hands: [
        {
          ...effector,
          target: props.target,
          shape: "point",
          ...(props.delay === undefined ? {} : { delay: props.delay }),
          repeat: {
            count: props.count,
            stroke: {
              type: "between",
              from: { effector, target: props.target },
              to: { effector, target: props.away },
            },
          },
        },
      ],
    });
    return { ...play, name: "poke" };
  }

  /** A second palm contacts only when its second mark was supplied. */
  export function shove(
    props: IContact & { other?: IAutoMovieMotionFrameTarget },
  ): IAutoMovieMotionHumanPlay {
    const palm: Touch.IHand = {
      side: props.hand,
      target: props.target,
      surface: "palm",
      shape: "flat",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    };
    const other: Touch.IHand | undefined = props.other === undefined
      ? undefined
      : {
          ...palm,
          side: props.hand === "left" ? "right" : "left",
          target: props.other,
        };
    return {
      ...Touch.touch({ ...props, hands: other ? [palm, other] : [palm] }),
      name: "shove",
    };
  }

  /** A slap that passes its mark without touching it. */
  export interface IStageSlap extends IContact {
    /**
     * How far off the mark the palm passes, in lengths of the performer's own hand; half of
     * one, the author's choice, when absent.
     *
     * @exclusiveMinimum 0
     */
    miss?: number;
  }

  /** Pass the open palm before the partner's live mark at a stated distance and take it back. */
  export function stageSlap(props: IStageSlap): IAutoMovieMotionHumanPlay {
    const target: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: props.target,
      y: { shares: { hand: props.miss ?? 0.5 } },
    };
    return {
      name: "stageSlap",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "input", operation: "reachArm", name: "pass", over: ["base"] },
        ],
        policy: { decisive: "ready" },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: props.approach, event: false },
            { name: "ready", length: props.hold },
            { name: "strokeEnd", length: props.withdraw },
          ],
        },
        operands: {
          pass: AutoMovieMotionHumanReach.arm({
            side: props.hand,
            back: "end",
            stages: [
              {
                type: "goal",
                start: "ready",
                end: "strokeEnd",
                goal: {
                  effector: { type: "hand", side: props.hand, surface: "palm" },
                  target,
                  track: "live",
                  align: "contact",
                  ...(props.delay === undefined ? {} : { delay: props.delay }),
                },
              },
            ],
          }),
        },
      },
    };
  }

  export interface IFeint {
    at: IAutoMovieMotionFrameTarget;
    share: number;
    delivery: number;
    recovery: number;
    speed: number;
  }

  /** Show the stated share of a palm delivery, then return. */
  export function stagePalmStrike(
    props: IFeint & { hand: AutoMovieHumanSide },
  ): IAutoMovieMotionHumanPlay {
    return feint("stagePalmStrike", props, {
      limb: props.hand === "left" ? "leftArm" : "rightArm",
      effector: { type: "hand", side: props.hand, surface: "palm" },
    });
  }

  /** Carry the forehead on the trunk and stop short of the mark. */
  export function stageHeadbutt(props: IFeint): IAutoMovieMotionHumanPlay {
    return feint("stageHeadbutt", props, {
      effector: { type: "head", point: "forehead" },
    });
  }

  function feint(name: string, props: IFeint,
    point: Pick<IAutoMovieMotionHumanWeapon.IStrike<string>, "limb" | "effector">,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "input", name: "strike", operation: "strike", over: ["base"] },
        ],
        policy: { decisive: "shown" },
      },
      binding: {
        timing: {
          phases: [
            { name: "launch", length: props.delivery, fixed: true },
            { name: "shown", length: props.recovery, fixed: true },
          ],
          names: { end: "recovered" },
        },
        operands: {
          strike: Weapon.strike({
            ...point,
            target: props.at,
            outcome: { type: "feint", share: props.share },
            speed: props.speed,
            start: "launch",
            time: "shown",
            end: "end",
          }),
        },
      },
    };
  }

  function contact(
    name: string,
    props: IContact,
    surface: "palm" | "handBack",
  ): IAutoMovieMotionHumanPlay {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.hand, target: props.target, surface, shape: "flat",
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name };
  }
}
