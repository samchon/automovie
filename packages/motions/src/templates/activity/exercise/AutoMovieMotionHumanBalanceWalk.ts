import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Actions along a beam or a staged line. */
export namespace AutoMovieMotionHumanBalanceWalk {
  /** An authored progression along the support or a keyed correction on it. */
  export type Params = IFootwork | IKeyed;

  /** Shared staging and clock for a line walk. */
  export interface ILine {
    /** The beam or line prop whose root frame the foot placements use. */
    on: string;

    /**
     * The named phases that time the transfer and settling hold. Footwork
     * reserves `footfall1`, `footfall2`, and so on for landing events.
     */
    phases: readonly IAutoMovieMotionHumanPhases.IPhase[];
  }

  /** Step from the two planted entry feet onto authored footprints. */
  export interface IFootwork extends ILine {
    /** Selects the footfall and pelvis planner. */
    type: "footwork";

    /** Footfalls in landing order, with at least one foot bearing throughout. */
    steps: readonly [IFootfall, ...IFootfall[]];

    /** Hip depths in metres at named phases. Omit to use the fitted height. */
    sink?: IAutoMovieMotionHumanBase.IFootwork<string>["sink"];

    /** Swing clearance in metres. Omit only if no swing or a sourced step clearance is available. */
    lift?: number;

    /** Optional balance pole already held in both hands at entry. */
    pole?: string;
  }

  /** One footfall in the beam or line's material frame. */
  export interface IFootfall extends Omit<
    IAutoMovieMotionHumanBase.IFootfall<string>,
    "target"
  > {
    /** Landing cue on the shared clock, such as footfall1. */
    event: string;

    /** Bearing point, with +Y the surface normal and +Z the foot's heading. */
    target: IAutoMovieRigidTransform;
  }

  /** Fit a pause or a deliberate transfer through specified body poses. */
  export interface IKeyed extends ILine {
    /** Selects the whole-body support fit at contact boundaries and keys. */
    type: "keyed";

    /** Foot contact windows on a stationary beam or line. */
    contacts: readonly IContact[];

    /** Preferred body poses at named phases, in order. */
    keys: readonly IAutoMovieMotionHumanBase.ISupportKey<string>[];
  }

  /** One foot contact in the beam or line's material frame. */
  export interface IContact
    extends Omit<
      IAutoMovieMotionHumanBase.ISupportContact<string>,
      "effector" | "target" | "kind" | "friction"
    > {
    /** The foot and the sole point that bears. */
    effector: Extract<IAutoMovieMotionHumanBase.ISupportEffector, { type: "foot" }>;

    /** Bearing point, with +Y the surface normal. */
    target: IAutoMovieRigidTransform;
  }

  /**
   * Walk or correct the stance on a prepared narrow support (`balanceWalk`).
   *
   * Stage the entry feet on the support. Author each footprint on its usable
   * span, including the height at each contact on a line staged with sag.
   * For walking, place alternate footprints along the line and time each
   * swing after the other foot has landed. The first landing is decisive.
   * The upper body keeps its entry pose, including both grips on a held pole.
   *
   * For a keyed correction, keep at least one foot contact open throughout
   * and author the weight shift in the keys.
   *
   * Finish with a planted stance. Terminal cuts into another balance walk
   * retain the stance foot and, when specified, the pole grip.
   *
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC8960253/
   * @param props The support, footholds and phase cues.
   */
  export function lineWalk(props: Params): IAutoMovieMotionHumanPlay {
    const { on, phases } = props;
    function station(
      transform: IAutoMovieRigidTransform,
    ): IAutoMovieMotionFrameTargetOffset {
      return { type: "offset", of: { type: "root", entity: on }, transform };
    }
    const feet = props.type === "keyed"
      ? AutoMovieMotionHumanBase.support<string>({
          contacts: props.contacts.map(({ target, ...contact }) => ({
            ...contact,
            target: station(target),
            kind: "bear",
          })),
          keys: props.keys,
          ends: "standing",
        })
      : AutoMovieMotionHumanBase.footwork<string>({
          on,
          start: "start",
          end: "end",
          steps: props.steps.map(({ target, event: _event, ...step }) => ({
            ...step,
            target: station(target),
          })),
          ...(props.sink === undefined ? {} : { sink: props.sink }),
          ...(props.lift === undefined ? {} : { lift: props.lift }),
        });
    const pole: string | undefined = props.type === "footwork"
      ? props.pole
      : undefined;
    return {
      name: "lineWalk",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "feet", operation: feet.type },
        parts: pole === undefined ? [] : [
          { type: "input", name: "pole", operation: "custodyCarry", over: ["base"] },
        ],
        policy: {
          ...(props.type === "footwork" ? { decisive: props.steps[0].event } : {}),
          interrupts: {
            balanceWalk: [{
              window: { start: 1, end: 1 }, kind: "inertialize", entry: 0,
              keep: pole === undefined ? ["stanceFoot"] : ["stanceFoot", "grip"],
            }],
          },
        },
      },
      binding: {
        family: "balanceWalk",
        timing: {
          phases,
          ...(props.type === "footwork" ? {
            names: Object.fromEntries(props.steps.map(({ time, event }) => [
              time, event,
            ])),
          } : {}),
        },
        operands: {
          feet,
          ...(pole === undefined ? {} : {
            pole: AutoMovieMotionHumanCustody.prepareCarry({ prop: pole, sides: ["left", "right"] as const, start: "start", end: "end" }),
          }),
        },
      },
    };
  }
}
