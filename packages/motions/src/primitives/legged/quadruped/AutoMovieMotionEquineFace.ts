import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EQUINE_EARS } from "../../../internal/equine-posture/EQUINE_EARS";
import { declareEquineAct } from "../../../internal/equine-posture/declareEquineAct";
import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/**
 * Acts of a halted horse's head: its ears, jaw, lips and muzzle.
 *
 * The ear actions are EquiFACS's (Wathan et al. 2015, PLoS ONE 10:e0131738) and
 * the muzzle's reaches those of the equine social video ethogram (PMC11047489).
 * Amplitudes without a citation are authored.
 */
export namespace AutoMovieMotionEquineFace {
  /** Carry one or both ears. */
  export function ears(
    props: IAutoMovieMotionEquine.IEars,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      directions: aim(props.ears),
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Chew 6 degrees at 47.1 chews a minute, a grazing horse's rate (Taylor,
   * Lancaster and Ellis 2025, Animals 15:2273, Table 1), hold the jaw open 15
   * degrees, or open it 35 in a yawn.
   */
  export function jaw(
    props: IAutoMovieMotionEquine.IJaw,
  ): IAutoMovieMotionMovementLeggedPose {
    const open: number =
      props.action === "chew" ? 3 : props.action === "open" ? 15 : 35;
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      turns: { jaw: [open, 0, 0] },
      stop: true,
    };
    return {
      ...declareEquineAct(props, [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ]),
      ...(props.action === "chew"
        ? {
            shakes: [
              {
                links: ["jaw"],
                axis: "x",
                ...AutoMovieMotionCompiler.holdWindow(props),
                rate: 47.1 / 60,
                amplitude: 3,
              },
            ],
          }
        : {}),
    };
  }

  /**
   * Curl the upper lip 45 degrees up as in the flehmen (EquiFACS AU10), or let
   * the lower lip hang with the jaw 4 degrees open as in a doze.
   */
  export function lip(
    props: IAutoMovieMotionEquine.ILip,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      turns:
        props.action === "curl" ? { lip: [-45, 0, 0] } : { jaw: [4, 0, 0] },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Bring the muzzle to a point: to sniff at a distance, or to greet, graze, eat
   * hay, drink, rub, groom, bite or suckle on the surface itself.
   *
   * A foal suckles at the udder, 0.15 m below the mare's barrel three tenths of
   * her trunk from its rear end: authored.
   */
  export function muzzle(
    props: IAutoMovieMotionEquine.IMuzzle,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [{ effector: "muzzle", point: props.point, frame: "world" }],
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Threaten: pin both ears back with the head turned on the other horse. */
  export function threaten(
    props: IAutoMovieMotionEquine.IThreat,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      directions: aim({ left: "pinned", right: "pinned" }),
      turns: props.turns,
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Answer a bite, strike or kick once it is over: threaten the attacker for 1.2
   * seconds, 0.2 of them entering and 0.2 leaving.
   */
  export function respond(
    props: Omit<IAutoMovieMotionEquine.IThreat, "entry" | "hold" | "exit">,
  ): IAutoMovieMotionMovementLeggedPose {
    return threaten({ ...props, entry: 0.2, hold: 0.8, exit: 0.2 });
  }

  /** State each carried ear's direction under its link's name. */
  function aim(
    ears: IAutoMovieMotionEquine.IEars["ears"],
  ): Record<string, IAutoMovieVector3> {
    const { left, right } = ears;
    return {
      ...(left === undefined ? {} : { leftEar: EQUINE_EARS[left] }),
      ...(right === undefined
        ? {}
        : { rightEar: { ...EQUINE_EARS[right], x: AutoMovieMotionCompiler.measure({ kind: "axis", distance: EQUINE_EARS[right].x, direction: "negative" }) } }),
    };
  }
}
