import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanHand,
  IAutoMoviePerformanceSite,
} from "@automovie/interface";

/** Identify the posed material site. Hand shape belongs to the action. */
export namespace AutoMovieMotionHumanHandFrame {
  /** Name the canonical anatomical region or socket for a single hand. */
  export function site(
    side: AutoMovieHumanSide,
    surface: IAutoMovieMotionHumanHand.Surface,
  ): AutoMovieHumanoidRegion | AutoMovieHumanoidSocket {
    return side === "left" ? `${surface}Left` : `${surface}Right`;
  }

  /** Request a world frame with +Y outward and +Z forward at each film instant. */
  export function prepareAt(
    performer: string,
    side: AutoMovieHumanSide,
    surface: IAutoMovieMotionHumanHand.Surface,
  ): IAutoMoviePerformanceSite {
    return { type: "site", performer, path: [site(side, surface)] };
  }
}
