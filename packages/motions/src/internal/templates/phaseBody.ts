import type {
  AutoMovieBodySide,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPhasePose,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { bodyOf } from "../statement/bodyOf";
import { sum } from "../statement/sum";
import { otherOf } from "../whole-body/otherOf";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";

/**
 * Pure declaration constructors shared by locomotion-manipulation, household work-loop,
 * and conversational gesture templates. Performs zero arithmetic on authored staging numbers.
 */
export namespace phaseBody {
  /** Left and right articulated leg chains resolved by `bodyOf.part`. */
  export function legChains(
    body: IAutoMovieMotionBody,
  ): readonly [
    IAutoMovieStagingPhasePose.IChain,
    IAutoMovieStagingPhasePose.IChain,
  ] {
    const chainOf = (
      side: AutoMovieBodySide,
    ): IAutoMovieStagingPhasePose.IChain => ({
      upper: bodyOf.part(body, `${side}UpperLeg`),
      bend: bodyOf.part(body, `${side}LowerLeg`),
      end: bodyOf.part(body, `${side}Foot`),
      pole: { x: 0, y: 0, z: 1 },
      sites: [bodyOf.part(body, `${side}Sole`)],
    });
    return [chainOf("left"), chainOf("right")];
  }

  /** Build one sparse phasePose channel entry on a named body part. */
  export function channel(
    body: IAutoMovieMotionBody,
    part: string,
    axis: string,
    value: IAutoMovieStagingNumber,
  ): IAutoMovieStagingPhasePose.IChannel {
    return { of: bodyOf.part(body, part), axis, value };
  }

  /** Build one groove/play joint value entry on a named body part. */
  export function jointValue(
    body: IAutoMovieMotionBody,
    part: string,
    axis: string,
    value: IAutoMovieStagingNumber,
  ): IAutoMovieStagingValue {
    return { of: bodyOf.part(body, part), axis, value };
  }

  /** Declarative negation of an authored staging number without local arithmetic. */
  export function negate(
    value: IAutoMovieStagingNumber,
  ): IAutoMovieStagingNumber {
    return sum({ value, factor: -1 });
  }

  /** Declarative scaling of an authored staging number without local arithmetic. */
  export function scale(
    value: IAutoMovieStagingNumber,
    factor: number,
  ): IAutoMovieStagingNumber {
    return sum({ value, factor });
  }

  /** Declarative signed shift `base + sign * delta` without local arithmetic. */
  export function offsetBy(
    base: IAutoMovieStagingNumber,
    delta: IAutoMovieStagingNumber,
    factor: number = 1,
  ): IAutoMovieStagingNumber {
    return sum(base, { value: delta, factor });
  }

  /** Resolve leg chain identifiers for the swinging and stance sides. */
  export function legPair(
    chains: readonly [
      IAutoMovieStagingPhasePose.IChain,
      IAutoMovieStagingPhasePose.IChain,
    ],
    swing: AutoMovieBodySide,
  ): {
    readonly swingChain: IAutoMovieStagingPhasePose.IChain;
    readonly stanceChain: IAutoMovieStagingPhasePose.IChain;
    readonly stance: AutoMovieBodySide;
    readonly swingSign: 1 | -1;
  } {
    const stance: AutoMovieBodySide = otherOf(swing);
    const swingChain = swing === "left" ? chains[0] : chains[1];
    const stanceChain = stance === "left" ? chains[0] : chains[1];
    const swingSign: 1 | -1 = swing === "left" ? 1 : -1;
    return { swingChain, stanceChain, stance, swingSign };
  }

  /** Planted targets keeping both leg chains stationary at their current stations. */
  export function bothPlanted(
    chains: readonly [
      IAutoMovieStagingPhasePose.IChain,
      IAutoMovieStagingPhasePose.IChain,
    ],
    yaw?: IAutoMovieStagingNumber,
  ): readonly IAutoMovieStagingPhasePose.ITarget[] {
    const angle = yaw === undefined ? {} : { yaw };
    return [
      { chain: chains[0].upper, site: chains[0].sites[0], mode: "plant", ...angle },
      { chain: chains[1].upper, site: chains[1].sites[0], mode: "plant", ...angle },
    ];
  }

  /** Rest channels returning both arms and torso/head smoothly to neutral rest (0). */
  export function upperRestChannels(
    body: IAutoMovieMotionBody,
    includeHead: boolean = false,
  ): readonly IAutoMovieStagingPhasePose.IChannel[] {
    return [
      channel(body, "chest", "flexion", 0),
      channel(body, "chest", "twist", 0),
      channel(body, "chest", "lean", 0),
      ...(includeHead
        ? [
            channel(body, "head", "nod", 0),
            channel(body, "head", "turn", 0),
            channel(body, "head", "tilt", 0),
          ]
        : []),
      ...armChannels(body, "left", 0, 0, 0, 0, 0, 0),
      ...armChannels(body, "right", 0, 0, 0, 0, 0, 0),
    ];
  }

  /** Sparse channels for one arm (shoulder, elbow, wrist). */
  export function armChannels(
    body: IAutoMovieMotionBody,
    side: AutoMovieBodySide,
    shoulderFlex: IAutoMovieStagingNumber,
    shoulderAbd: IAutoMovieStagingNumber,
    shoulderTwist: IAutoMovieStagingNumber,
    elbowFlex: IAutoMovieStagingNumber,
    wristFlex: IAutoMovieStagingNumber,
    wristRoll: IAutoMovieStagingNumber = 0,
  ): readonly IAutoMovieStagingPhasePose.IChannel[] {
    return [
      channel(body, `${side}UpperArm`, "flexion", shoulderFlex),
      channel(body, `${side}UpperArm`, "abduction", shoulderAbd),
      channel(body, `${side}UpperArm`, "twist", shoulderTwist),
      channel(body, `${side}LowerArm`, "flexion", elbowFlex),
      channel(body, `${side}Hand`, "flexion", wristFlex),
      channel(body, `${side}Hand`, "roll", wristRoll),
    ];
  }

  /** Joint values for one arm (shoulder, elbow, wrist) usable in `Posture.groove` / `Posture.play`. */
  export function armValues(
    body: IAutoMovieMotionBody,
    side: AutoMovieBodySide,
    shoulderFlex: IAutoMovieStagingNumber,
    shoulderAbd: IAutoMovieStagingNumber,
    shoulderTwist: IAutoMovieStagingNumber,
    elbowFlex: IAutoMovieStagingNumber,
    wristFlex: IAutoMovieStagingNumber,
    wristRoll: IAutoMovieStagingNumber = 0,
  ): readonly IAutoMovieStagingValue[] {
    return [
      jointValue(body, `${side}UpperArm`, "flexion", shoulderFlex),
      jointValue(body, `${side}UpperArm`, "abduction", shoulderAbd),
      jointValue(body, `${side}UpperArm`, "twist", shoulderTwist),
      jointValue(body, `${side}LowerArm`, "flexion", elbowFlex),
      jointValue(body, `${side}Hand`, "flexion", wristFlex),
      jointValue(body, `${side}Hand`, "roll", wristRoll),
    ];
  }

  /** Authored two-hand tray-carrying arm posture channels. */
  export function trayCarryChannels(
    body: IAutoMovieMotionBody,
  ): readonly IAutoMovieStagingPhasePose.IChannel[] {
    return [
      channel(body, "chest", "flexion", 0),
      channel(body, "chest", "twist", 0),
      channel(body, "chest", "lean", 0),
      ...armChannels(body, "left", 24, 12, -10, 88, -14, 0),
      ...armChannels(body, "right", 24, 12, -10, 88, -14, 0),
    ];
  }
}
