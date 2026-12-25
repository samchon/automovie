import type {
  IAutoMovieInstantNamed,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { leading } from "../../../internal/statement/leading";
import { returned } from "../../../internal/statement/returned";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/**
 * Signs that a body gives in the air, with any of its ends.
 *
 * An end that touches somebody, a thing or its own body is an act of `AutoMovieMotionTouch`,
 * and a thing that is shown is one of `AutoMovieMotionFace`.
 */
export namespace AutoMovieMotionGesture {
  /** One stroke: what the body shows at one moment, and how long. */
  export interface IStroke {
    /**
     * When it is there, counted from `left` of the stroke before, the first one from the begin. A
     * moment of the text, such as a stressed word, may give it.
     */
    readonly arrives: AutoMovieMotionWhen;

    /** Where ends are then. Empty, only joints tell it, as in a nod. */
    readonly places: readonly Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">[];

    /** Joints that tell it, such as raised fingers, a tilted head or the channels of a face. */
    readonly shape: readonly IAutoMovieMotionBend[];

    /**
     * What lies over it while it stands, such as the shake of a wave or of a fist. It moves only
     * what `places` and `shape` leave open. Empty, it stands still.
     */
    readonly shakes: readonly Omit<AutoMovieMotionPosture.ILayOver, keyof IAutoMovieMotionStart | "lasts">[];

    /** How long it stands. 0, it only passes, and then nothing can lie over it. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /** Strokes in turn, and the way back. */
  export interface IGesture extends IAutoMovieMotionStart {
    /**
     * The strokes in order.
     *
     * @minItems 1
     */
    readonly strokes: readonly [IStroke, ...IStroke[]];

    /** What points at something, from its own `arrives` until the last stroke is left, such as eyes and head at the listener. */
    readonly aims: readonly Omit<AutoMovieMotionReach.ILook, keyof IAutoMovieMotionStart | "lasts">[];

    /** Where ends go then, counted from there. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the body stands at the first stroke. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Show strokes in turn: ends, joints and what points reach each one together, stay together
   * and leave it together.
   *
   * A wave, a salute, a beckoning, a raised hand, a shrug, a nod, a thumb up, a V of two
   * fingers, a clenched fist that goes up, a shape drawn in the air, points counted on the
   * fingers, a beat on a stressed word, a round of rock, paper and scissors, the signs of a sign
   * language and hands thrown before the face in a fright are this act with other strokes.
   *
   * @returns The act with the moments `begin` and `end`, and `stroke0` and `left0` and so on for
   *   each stroke.
   */
  export function gesture(props: IGesture): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ strokes, aims, returns, stance }) => {
      const before = (index: number): IAutoMovieInstantNamed => at(index === 0 ? "begin" : `left${index - 1}`);
      const left: IAutoMovieInstantNamed = before(strokes.length);
      const back = returned(location, left, returns);
      return {
        moments: [
          ...strokes.flatMap((
            { arrives, lasts }: IStroke,
            index: number,
          ): readonly StatementDraft[] => [
            comes(`stroke${index}`, before(index), arrives),
            lasts === 0 ? after(`left${index}`, at(`stroke${index}`), 0) : comes(`left${index}`, at(`stroke${index}`), lasts),
          ]),
          back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...strokes.flatMap((
            stroke: IStroke,
            index: number,
          ): readonly StatementDraft[] => shown(props, stroke, index, before(index))),
          ...aims.map((
            aim: IGesture["aims"][number],
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...aim, id: `aims${index}`, location, from: at("begin"), lasts: left })),
          ...stood(leading("stroke0", strokes[0].arrives, at("left0")), at("stroke0"), stance),
          ...back.way,
        ],
      };
    });
  }

  /** What one stroke states. */
  function shown(
    { location }: IAutoMovieMotionStart,
    { places, shape, shakes, lasts }: IStroke,
    index: number,
    from: IAutoMovieInstantNamed,
  ): readonly StatementDraft[] {
    const arrives: IAutoMovieInstantNamed = at(`stroke${index}`);
    // An interval has a length, so what only passes is asked for at its moment.
    const stays: AutoMovieMotionWhen = lasts === 0 ? 0 : at(`left${index}`);
    const [first, ...others] = shape;
    return [
      ...places.map((
        place: IStroke["places"][number],
        order: number,
      ): StatementDraft => brought(`places${index}x${order}`, location, from, { ...place, arrives }, stays)),
      ...(first === undefined ? [] : [AutoMovieMotionPosture.show({ id: `shape${index}`, location, from, bends: [first, ...others], arrives, lasts: stays })]),
      ...shakes.map((
        shake: IStroke["shakes"][number],
        order: number,
      ): StatementDraft =>
        AutoMovieMotionPosture.layOver({ ...shake, id: `shakes${index}x${order}`, location, from: arrives, lasts: at(`left${index}`) })),
    ];
  }
}
