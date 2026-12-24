import type {
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartIntercept,
  IAutoMovieMotionHumanPartInterceptGrip,
  IAutoMovieMotionHumanPartInterceptPocket,
  IAutoMovieMotionHumanPartInterceptSurface,
} from "@automovie/interface";

/**
 * Declares how hands meet a prop in flight and give with it: a catch, a trap,
 * a receive.
 *
 * Take a prop at rest with `AutoMovieMotionHumanGrip.on` and a prop another
 * performer hands over with `AutoMovieMotionHumanCustody.receive`.
 */
export namespace AutoMovieMotionHumanIntercept {
  /**
   * Catch a prop with one hand and keep it.
   *
   * @param props The prop, the anchor of its launch, the hand, an optional
   *   second after the launch and the instants.
   * @returns The catch, with a `caught` event at the contact and a `secured`
   *   event once the hand has taken the momentum.
   */
  export function take<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPartIntercept<Instant>["props"], "receiver"> &
      Omit<IAutoMovieMotionHumanPartInterceptGrip, "type">,
  ): IAutoMovieMotionHumanPartIntercept<Instant> {
    const { side, ...rest } = props;
    return {
      type: "intercept",
      props: { ...rest, receiver: { type: "grip", side } },
    };
  }

  /**
   * Catch a prop in the pocket of a worn glove.
   *
   * @param props The prop, the anchor of its launch, the glove's pocket, the
   *   hand that wears it and the instants.
   * @returns The catch, with `caught` and `secured` events.
   */
  export function takeGloved<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPartIntercept<Instant>["props"], "receiver"> &
      Omit<IAutoMovieMotionHumanPartInterceptPocket, "type">,
  ): IAutoMovieMotionHumanPartIntercept<Instant> {
    const { target, side, ...rest } = props;
    return {
      type: "intercept",
      props: { ...rest, receiver: { type: "pocket", target, side } },
    };
  }

  /**
   * Catch a prop between both palms.
   *
   * @param props The prop, the anchor of its launch, an optional second after
   *   the launch and the instants.
   * @returns The catch, with `caught` and `secured` events.
   * @todo Waits for a stance that keeps its balance while both arms take up the
   *   prop's speed. The body can tip past its feet today, and the film is refused.
   */
  export function takePaired<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPartIntercept<Instant>["props"], "receiver">,
  ): IAutoMovieMotionHumanPartIntercept<Instant> {
    return {
      type: "intercept",
      props: { ...props, receiver: { type: "palms" } },
    };
  }

  /**
   * Stop a prop with open hands and give with it, without keeping it.
   *
   * @param props The prop, the anchor of its launch, the hands and the instants.
   * @returns The stop, with `caught` and `secured` events.
   * @todo Waits for a contact that begins, takes up speed and ends without a hold.
   *   The film keeps no load for hands that stop a prop and do not hold it, so the
   *   balance of the body is not judged and the film is refused.
   */
  export function give<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPartIntercept<Instant>["props"], "receiver"> &
      Omit<IAutoMovieMotionHumanPartInterceptSurface, "type">,
  ): IAutoMovieMotionHumanPartIntercept<Instant> {
    const { sides, ...rest } = props;
    return {
      type: "intercept",
      props: { ...rest, receiver: { type: "surface", sides } },
    };
  }

  /**
   * Declare a phase that ends as the hands meet the prop.
   *
   * @param operation The catch; compose the same object.
   * @returns The phase's length.
   */
  export function solve(
    operation: IAutoMovieMotionHumanPartIntercept,
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, end: "caught" };
  }
}
