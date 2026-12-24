import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip as Grip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanGroup as Group } from "../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore as Chain } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStageFight as Stage } from "../activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanEveryday as Everyday } from "../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanReaction as Reaction } from "../expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanHandling as Handling } from "../interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait as Gait } from "../locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanLocomotion as Locomotion } from "../locomotion/walking/AutoMovieMotionHumanLocomotion";

type Start = IAutoMovieMotionPerformance.IStart;
type Placed = { location: IAutoMovieCompilerLocation };

/** Scene beats bind existing actions on individual tracks and synchronize named occurrences. */
export namespace AutoMovieMotionHumanScene {
  export interface IDisplay extends Placed {
    display: IAutoMovieMotionHumanStageProp.ICue;
    mount?: Parameters<typeof Everyday.sit>[0];
    ride: {
      on: string;
      duration: number;
      seat: string;
      /** How the body rests on the seat: across a saddle, or on a chair or a bench. */
      posture: "astride" | "seat";
      feet: Record<AutoMovieHumanSide, string>;
      hands: Partial<Record<AutoMovieHumanSide, string>>;
    };
    cue?: Start;
  }

  /** Keep the seat, footrests and support hand on the carrier while the free arm displays the prop. */
  export function mountedPropDisplay(
    chain: Chain,
    props: IDisplay,
    anchor = "propCue",
  ): Chain {
    const { location, mount, ride, display, cue } = props;
    const seated = mount === undefined
      ? chain
      : chain.play({ id: "mount", location, ...Everyday.sit(mount) });
    const site = (id: string) => ({
      type: "site",
      entity: ride.on,
      site: id,
    } as const);
    const grips: IAutoMovieMotionHumanOperand<string>[] = [];
    for (const side of ["left", "right"] as const) {
      const handle = ride.hands[side];
      if (handle !== undefined)
        grips.push(Grip.on({ side, target: site(handle), time: "start" }));
    }
    return seated.play({
      id: "ride", name: "ride", location,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "ride", name: "seat" },
        parts: [{ type: "inputs", name: "grips", over: ["base"] }],
        policy: { yields: display.hand === "left" ? ["leftArm", "leftHand"] : ["rightArm", "rightHand"] },
      },
      binding: {
        timing: { phases: [{ name: "riding", length: ride.duration, fixed: true }] },
        operands: { seat: Base.ride({
          site: site(ride.seat), posture: ride.posture,
          feet: { left: site(ride.feet.left), right: site(ride.feet.right) },
        }) },
        groups: { grips },
      },
    }).over({
      id: anchor, location, ...Stage.propCue({ ...display, performer: chain.subject }),
      ...(cue === undefined ? {} : { pins: [{ name: "accent", at: cue }] }),
    });
  }

  export interface IResponse extends Placed {
    anchor: string;
    display: IAutoMovieMotionHumanStageProp.ICue;
    response:
      | { type: "fall"; seated: number; roll: number; hold: number }
      | { type: "exit"; walk: IAutoMovieMotionHumanWalkParams }
      | { type: "react"; reaction: Group.IReaction };
  }

  /** Start the other actor's own response exactly when the prop reaches its display pose. */
  export function propCueResponse(
    displaying: Chain,
    responding: Chain,
    props: IResponse,
  ): readonly [Chain, Chain] {
    const { location, anchor, display, response } = props;
    const shown = displaying.play({
      id: anchor,
      location,
      ...Stage.propCue({ ...display, performer: displaying.subject }),
    });
    const answer = response.type === "exit"
      ? Gait.walk(response.walk)
      : response.type === "react"
        ? Group.reactToCue(response.reaction)
        : Reaction.knockdown(response);
    const track = responding.play({ id: answer.name, location, ...answer }).sync(
      {
        type: "instant",
        performer: displaying.subject,
        anchor,
        name: "accent",
        calls: [],
        iterations: [],
      },
    );
    return [shown, track];
  }

  export type ILookBack = Placed & {
    gaze: Omit<Everyday.ILook, "recruit">;
  } & (
    | { type: "planted" }
    | { type: "travel"; travel: IAutoMovieMotionHumanScene.ITravel }
    | { type: "turn"; turn: Locomotion.ITurnInPlace; after: Everyday.ILook }
  );

  /** Look over the shoulder while moving or before stepping into the new heading. */
  export function lookBack(
    chain: Chain,
    look: ILookBack,
    trigger?: Start,
  ): Chain {
    const { location, gaze } = look;
    const glance = {
      id: "look",
      location,
      ...Everyday.overShoulderGlance(gaze),
    };
    const started = look.type === "travel"
      ? chain.play({
          id: "travel", location,
          ...(look.travel.kind === "run" ? Gait.run(look.travel.params) : Gait.walk(look.travel.params)),
        }).over(glance)
      : chain.play(glance);
    const timed = trigger === undefined ? started : started.sync(trigger);
    return look.type !== "turn" ? timed
      : timed.play({ id: "turn", location, ...Locomotion.turnInPlace(look.turn) })
        .play({ id: "after", location, ...Everyday.look(look.after) });
  }

  /** Take a prop by its handle, carry it where a walk is stated, and leave it in a receiver or on a mark. */
  export function clearAway(
    chain: Chain,
    clear: IAutoMovieMotionHumanScene.IClearAway & Placed & {
      hand: AutoMovieHumanSide;
      lift: number;
      pickUp?: Pick<Handling.IPickUp, "reach" | "gripClosed" | "liftOff" | "lifted" | "carry">;
      putDown: Pick<Handling.IPutDown, "carry" | "release" | "setback" | "retreat" | "releaseSeconds">;
    },
    anchor = "putDown",
  ): Chain {
    const { location, prop, handle, hand, lift, walk, deposit, pickUp, putDown } = clear;
    const lifted = chain.play({
      id: "pickUp",
      location,
      ...Handling.pickUp({ prop, handle, hand, lift, ...pickUp }),
    });
    const carried = walk
      ? lifted.play({ id: "walk", location, ...Gait.walk(walk) })
      : lifted;
    return carried.play({
      id: anchor,
      location,
      ...Handling.putDown(
        deposit.type === "receptacle"
          ? { type: "socket", prop, hand, onto: deposit.onto, ...putDown }
          : { type: "world", prop, hand, to: deposit.to, ...putDown },
      ),
    });
  }

  export type IAddress = Placed & { speaker: string; cue: Start } & (
    | { response: "still"; hold: number }
    | { response: "look"; gaze: Omit<Everyday.ILook, "target"> }
    | { response: "acknowledge"; gaze: Omit<Everyday.ILook, "target">; nod: Parameters<typeof Everyday.gesture>[0] }
  );

  /** Only the first response waits for the speaker. A nod follows the settled look. */
  export function respond(
    chain: Chain,
    address: IAddress,
    anchor?: string,
  ): Chain {
    const { location, cue, speaker } = address;
    if (address.response === "still")
      return chain.play({ id: anchor ?? "stand", location, ...Everyday.stand({ hold: address.hold }) }).sync(cue);
    const look = chain.play({
      id: anchor ?? "look", location,
      ...Everyday.look({ ...address.gaze, target: { type: "site", entity: speaker, site: "face" } }),
    }).sync(cue);
    return address.response === "look"
      ? look
      : look.play({ id: "nod", location, ...Everyday.gesture(address.nod) });
  }

  export type IApproachOnCue = Placed & {
    /** What is approached: an animal, a machine or a thing. */
    prop: string;
    /** Its site that is approached, and patted where a touch is asked. */
    site: string;
    cue: Start;
    /** Metres left between the performer and the site. */
    gap: number;
  } & ({ touch: false } | { touch: true; pat: Omit<Everyday.IPatSurface, "target"> });

  /** Approach the named site as the cue sounds, then optionally pat that same site. */
  export function approachOnCue(chain: Chain, props: IApproachOnCue): Chain {
    const { prop, site, location } = props;
    const approach = chain.play({
      id: "approach", location,
      ...Gait.approach({ target: { kind: "prop", subject: prop, point: site }, at: props.gap }),
    }).sync(props.cue);
    return props.touch ? approach.play({
      id: "touch", location,
      ...Everyday.patSurface({ ...props.pat, target: { type: "site", entity: prop, site } }),
    }) : approach;
  }
}
