import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

/**
 * Declares how the body crosses a named fixture on its hands and feet.
 *
 * Keep the body off a fixture it passes without touching, such as a high-jump
 * bar, with `AutoMovieMotionHumanClearance.keep`.
 */
export namespace AutoMovieMotionHumanCrossing {
  /** Choreograph the contact places on the named top and beyond its far edge. */
  export interface IVault extends IAutoMovieMotionHumanCrossingVault {
    hand: AutoMovieHumanSide;
    /** Fractions of top depth from the near edge. */
    palmDepth: number;
    footDepth: number;
    /** Lateral distance on each side of the center in chest breadths. */
    spread: number;
    /** Landing distance beyond the edge in foot lengths. */
    clearance: number;
    /** Standing shape at the end of the crossing. */
    landing: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
    /** Authored phase lengths in seconds when the crossing follows a fixed choreography. */
    timing?: {
      planting: number;
      palmBearing: number;
      stepBearing: number;
      throughLanded: number;
      /** Seconds to stand after the second landing and palm release. */
      recovery?: number;
    };
  }

  /**
   * Cross a low top on one palm and the opposite foot.
   *
   * The free foot passes between the two supports, and both feet land beyond the
   * top before the hand lets go. This is the step vault of London Parkour's Step
   * Vault 02.
   *
   * @param props The top ahead and the bearing hand.
   * @returns The crossing on a clock as long as it takes, which reaches
   *   `palmBearing`, `stepBearing` and `throughLanded` and ends standing.
   * @see https://londonparkour.com/tutorials/step-vault-02/
   * @todo Waits for a travel that is planned from its contacts. Then each support names
   *   a region of the top, and its place within it follows from the body's own way.
   */
  export function prepareVault(
    props: IVault,
  ): IAutoMovieMotionHumanTimedOperation<
    "planting" | "palmBearing" | "stepBearing" | "throughLanded" | "bothLanded",
    ReturnType<typeof declareStepVault>
  > {
    const operation: ReturnType<typeof declareStepVault> = declareStepVault(
      props,
    );
    return {
      clock: {
        phases: [
          {
            name: "planting",
            length: props.timing?.planting ?? { type: "operation", operation, end: "palmBearing" },
            event: false,
          },
          {
            name: "palmBearing",
            length: props.timing?.palmBearing ?? {
              type: "operation",
              operation,
              start: "palmBearing",
              end: "stepBearing",
            },
          },
          {
            name: "stepBearing",
            length: props.timing?.stepBearing ?? {
              type: "operation",
              operation,
              start: "stepBearing",
              end: "throughLanded",
            },
          },
          {
            name: "throughLanded",
            length: props.timing?.throughLanded ?? { type: "operation", operation, start: "throughLanded" },
          },
          ...props.timing?.recovery === undefined ? [] : [{
            name: "bothLanded" as const, length: props.timing.recovery,
          }],
        ],
      },
      operation,
    };
  }
}

function declareStepVault(
  props: AutoMovieMotionHumanCrossing.IVault,
): IAutoMovieMotionHumanPartSupport<
  "start" | "palmBearing" | "stepBearing" | "throughLanded" | "bothLanded" | "end"
> {
  const through: AutoMovieHumanSide = props.hand;
  const step: AutoMovieHumanSide = through === "left" ? "right" : "left";
  const release = props.timing?.recovery === undefined ? "end" : "bothLanded";

  /** A place along the top's depth. */
  function top(share: number): IAutoMovieMotionFrameTargetSurfacePatch {
    return {
      type: "surfacePatch",
      of: { type: "site", entity: props.over.prop, site: props.over.point },
      placement: { type: "depth", from: { type: "root" }, share },
    };
  }

  /** A place on the top, to one side of its middle and facing the crossing. */
  function bearing(
    side: AutoMovieHumanSide,
    share: number,
  ): IAutoMovieMotionFrameTargetProportional {
    return {
      type: "proportional",
      of: top(share),
      axes: "heading",
      toward: top(1),
      x: {
        shares: { chestBreadth: side === "left" ? props.spread : -props.spread },
      },
    };
  }

  /** A foot's place on the floor beyond the top. */
  function exit(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTargetProportional {
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: {
        from: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
      },
      z: { from: top(1), shares: { footLength: props.clearance } },
    };
  }

  return {
    type: "support",
    props: {
      contacts: [
        { effector: { type: "foot", side: through }, end: "stepBearing" },
        { effector: { type: "foot", side: step }, end: "palmBearing" },
        {
          effector: { type: "hand", side: through },
          target: bearing(through, props.palmDepth),
          start: "palmBearing",
          end: release,
        },
        {
          effector: { type: "foot", side: step },
          target: bearing(step, props.footDepth),
          start: "stepBearing",
          end: "throughLanded",
        },
        {
          effector: { type: "foot", side: through },
          target: exit(through),
          start: "throughLanded",
        },
        {
          effector: { type: "foot", side: step },
          target: exit(step),
          start: release,
        },
      ],
      keys: [{ time: "end", posture: props.landing }],
      ends: "standing",
    },
  };
}
