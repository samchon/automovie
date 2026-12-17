import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLeggedBreath,
  IAutoMovieMotionLeggedFigure,
  IAutoMovieMotionMovementLegged,
} from "@automovie/interface";

import { EQUINE_HITCHES } from "../../../internal/equine-posture/EQUINE_HITCHES";
import { EQUINE_LIMB_LINKS } from "../../../internal/equine-posture/EQUINE_LIMB_LINKS";
import { EQUINE_STROKES } from "../../../internal/equine-posture/EQUINE_STROKES";

/**
 * What a horse does in its gaits: the `figures` and the `breath` of its legged
 * movement, and the movements of a foal at heel and of a team.
 *
 * A rein-back is a leg driven in reverse. A horse on the lunge follows turn legs
 * with `lean` and turns in by `AutoMovieMotionEquine.spin`. A horse drawing a
 * cart is `AutoMovieMotionAnimalDraft.prepare`. Amplitudes without a citation
 * are authored.
 */
export namespace AutoMovieMotionEquineRide {
  /**
   * Leg-yield or half-pass: travel sideways and forward on two tracks, the far
   * legs crossing in front of the near ones.
   *
   * Along the wall a leg-yield takes about 35 degrees (USEF Dressage Rules 2023,
   * DR111.2.b and DR112).
   */
  export function twoTrack(
    props: IAutoMovieMotionEquine.ITwoTrack,
  ): IAutoMovieMotionLeggedFigure.IFacing {
    const { toward, angle, ...window } = props;
    return {
      type: "facing",
      ...window,
      heading: toward === "left" ? -angle : angle,
    };
  }

  /**
   * Shoulder-in: the forehand brought in until the inside hind hoof steps in the
   * outside fore's track (DR111). The side is the one the horse moves toward,
   * away from the bend.
   */
  export function shoulderIn(
    props: IAutoMovieMotionEquine.ISidedFigure,
  ): IAutoMovieMotionLeggedFigure.IFacing {
    const { side, ...window } = props;
    return {
      type: "facing",
      ...window,
      heading: {
        effector: side === "left" ? "rightHind" : "leftHind",
        behind: `${side}Fore`,
      },
    };
  }

  /**
   * Pirouette: on a turn leg about as wide as the horse is long, the forehand
   * moves round the haunches and the inside hind hoof is the pivot (DR111). The
   * side is the one it turns to.
   */
  export function pirouette(
    props: IAutoMovieMotionEquine.ISidedFigure,
  ): IAutoMovieMotionLeggedFigure.IFacing {
    const { side, ...window } = props;
    return { type: "facing", ...window, heading: { pivot: `${side}Hind` } };
  }

  /**
   * Jump an obstacle out of the canter.
   *
   * The carpus folds to 129.5 degrees, the mean of the trailing and the leading
   * forelimb's maxima, and the hind legs shorten by 0.4 m at 1.553 m of height
   * (St George et al. 2021, doi:10.3390/ani11020414, Table 1). The trunk turns
   * nose down at 110.38 degrees a second, and the longest flight measured over
   * Olympic fences is 0.73 s (Clayton et al. 2021,
   * doi:10.1016/j.jevs.2021.103698, Table 1). The FEI Jumping Rules admit 1.70 m
   * of height, 2 m of spread and 4 m of water.
   */
  export function jump(
    props: IAutoMovieMotionEquine.IJump,
  ): IAutoMovieMotionLeggedFigure.ILeap {
    const fold: number = (128.3 + 130.7) / 2;
    return {
      type: "leap",
      ...props,
      gather: 0.05,
      landing: 0.05,
      turns: {
        [EQUINE_LIMB_LINKS.leftFore[2]]: [fold, 0, 0],
        [EQUINE_LIMB_LINKS.rightFore[2]]: [fold, 0, 0],
      },
      shortening: 0.4 / 1.553,
      pitchRate: 110.38,
    };
  }

  /**
   * Spanish walk: each foreleg swung forward 60 degrees from the shoulder in one
   * line, the walk's footfalls kept.
   */
  export function spanishWalk(
    props: IAutoMovieMotionLeggedFigure.IWindow,
  ): IAutoMovieMotionLeggedFigure.ISwing {
    return {
      type: "swing",
      ...props,
      effectors: ["leftFore", "rightFore"],
      turn: -60,
      straight: true,
    };
  }

  /** Sliding stop: both hind hooves slide under the body to the halt. */
  export function slideStop(
    props: IAutoMovieMotionEquine.ISlideStop,
  ): IAutoMovieMotionLeggedFigure.ISlide {
    return {
      type: "slide",
      ...props,
      effectors: ["leftHind", "rightHind"],
    };
  }

  /**
   * Slide down a bank too steep for the hooves to hold, up to 45 degrees: sat
   * back 20 degrees on the hind hooves, a quarter of their limbs' length under
   * the body with the hocks folded 40 degrees, the fores stepping twice as high
   * to steer.
   */
  export function bankSlide(
    props: IAutoMovieMotionLeggedFigure.IWindow,
  ): IAutoMovieMotionLeggedFigure.ISlide {
    return {
      type: "slide",
      ...props,
      effectors: ["leftHind", "rightHind"],
      advance: { share: 0.25 },
      fold: 40,
      pitch: 20,
      lift: 1,
    };
  }

  /**
   * Scramble up a bank too steep to walk, up to 45 degrees, in bounds: the fores
   * reach up the face together, then the hinds land under the body.
   */
  export function scramble(
    props: IAutoMovieMotionEquine.IScramble,
  ): IAutoMovieMotionLeggedFigure.IBound {
    const { bound, ...window } = props;
    return {
      type: "bound",
      ...window,
      length: bound,
      lifts: { leftFore: 0.3, rightFore: 0.3, leftHind: 0.15, rightHind: 0.15 },
      fold: 40,
    };
  }

  /**
   * Swim, the diagonal pairs stroking half a cycle apart.
   *
   * The studies filmed the left limbs only, so the pairs' phase is authored.
   */
  export function swim(
    props: IAutoMovieMotionEquine.ISwim,
  ): IAutoMovieMotionLeggedFigure.ISwim {
    const { neck, ...swim } = props;
    const stroke = (
      limb: AutoMovieQuadrupedLimb,
      phase: number,
    ): IAutoMovieMotionLeggedFigure.IStroke => ({
      phase,
      joints: EQUINE_STROKES[
        limb === "leftFore" || limb === "rightFore" ? "fore" : "hind"
      ].map((angles, index: number) => ({
        link: EQUINE_LIMB_LINKS[limb][index]!,
        angle: index === 0 ? "slope" : "included",
        ...angles,
      })),
    });
    return {
      type: "swim",
      ...swim,
      strokes: [
        stroke("leftFore", 0),
        stroke("rightHind", 0),
        stroke("rightFore", 0.5),
        stroke("leftHind", 0.5),
      ],
      turns: { neck: [-neck, 0, 0] },
    };
  }

  /**
   * Breathe 12 times a minute at rest, the middle of the 8 to 16 of the MSD
   * Veterinary Manual, and once a stride at the canter and gallop, fullest as
   * the left fore lands (Lafortuna et al. 1996, J Exp Biol 166:19).
   *
   * The ribcage swells 4 mm at rest and 12 mm in a stride's breath, and the
   * nostrils widen by 0.6 at 90 breaths a minute.
   *
   * @param efforts The efforts it recovers from.
   */
  export function breathe(
    efforts?: readonly IAutoMovieMotionLeggedBreath.IEffort[],
  ): IAutoMovieMotionLeggedBreath {
    return {
      ribcage: "ribcage-breathing",
      nostrils: ["leftNostril", "rightNostril"],
      rest: { rate: 12, depth: 0.004 },
      coupled: {
        gaits: ["canter", "gallop"],
        effector: "leftFore",
        depth: 0.012,
      },
      flare: { rate: 90, widen: 0.6 },
      efforts,
    };
  }

  /** Follow at the mare's flank in the foal's own gaits. */
  export function follow(
    props: IAutoMovieMotionEquine.IFollow,
  ): IAutoMovieMotionMovementLegged {
    const { mare, side, out, back, ...foal } = props;
    return {
      ...foal,
      type: "legged",
      trajectory: {
        type: "beside",
        leader: mare,
        offset: { x: side === "left" ? out : -out, z: -back },
      },
    };
  }

  /**
   * Put a team to the pole, each horse in its own gait at its own place.
   *
   * The vehicle follows the pole (`AutoMovieMotionVehicle`). Wheelers stand next
   * to it and brake it through the pole and the breeching. Leaders draw by their
   * traces only.
   *
   * @returns One movement a horse, in the order given.
   */
  export function team(
    props: IAutoMovieMotionEquine.ITeam,
  ): IAutoMovieMotionMovementLegged[] {
    return EQUINE_HITCHES[props.hitch].map(
      ([spacings, ranks], index: number): IAutoMovieMotionMovementLegged => {
        const { ahead, ...horse } = props.horses[index]!;
        return {
          ...horse,
          type: "legged",
          trajectory: {
            type: "beside",
            leader: props.pole,
            offset: {
              x: spacings * props.spacing,
              z: ranks * props.length + ahead,
            },
          },
        };
      },
    );
  }
}
