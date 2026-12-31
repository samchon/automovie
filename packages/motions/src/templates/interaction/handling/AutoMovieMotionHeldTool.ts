import type {
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { approached } from "../../../internal/statement/approached";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { during } from "../../../internal/statement/during";
import { labelled } from "../../../internal/statement/labelled";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { standing } from "../../../internal/statement/standing";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

const { act, at, borne } = labelled("HeldTool");

/** Work with a tool that a statement of the author already holds. */
export namespace AutoMovieMotionHeldTool {
  /** A mark that is drawn with the tip of a tool. */
  export interface IWrite extends IAutoMovieMotionStart {
    /** The tip. */
    readonly tip: IAutoMovieFrameReference;

    /** The surface, with `+Y` out of it. The mark is stated in its `x` and `z`. */
    readonly surface: IAutoMovieFrameReference;

    /** How the tool stands to the surface while it draws. An absent turn is held at 0. */
    readonly hold: Pick<IAutoMovieDirections, "turnX" | "turnY" | "turnZ">;

    /** Where the mark begins, and when, counted from the begin. */
    readonly first: IWrite.IVertex;

    /**
     * The further points of the mark in order, each counted from the one before.
     *
     * @minItems 1
     */
    readonly further: readonly [IWrite.IVertex, ...IWrite.IVertex[]];

    /** How the body stands when the mark begins. */
    readonly stance: IAutoMovieMotionStance;

    /** Where the tip is lifted then. `null`, further statements or nobody say it. */
    readonly lifts: AutoMovieMotionReach.IThrough.IPlace | null;
  }
  export namespace IWrite {
    /** One point of a mark, metres. */
    export interface IVertex extends Pick<
      IAutoMovieStagingCoursePoints.IPoint,
      "corner"
    > {
      /** Along `+X` of the surface. */
      readonly x: IAutoMovieStagingNumber;

      /** Along `+Z` of the surface. */
      readonly z: IAutoMovieStagingNumber;

      /** When the tip is there. */
      readonly when: AutoMovieMotionWhen;
    }
  }

  /**
   * Draw one mark on a surface without lifting the tip.
   *
   * It serves a pen, a brush, a chalk and a needle alike. Several marks are several acts.
   *
   * @returns The act with the moments `begin`, `vertex0` and so on for each point,
   *   `strokeEnd` and `end`.
   */
  export function write(props: IWrite): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { tip, surface, hold, first, further, stance, lifts },
    ) => {
      const vertices: readonly IWrite.IVertex[] = [first, ...further];
      return {
        moments: [
          ...vertices.map((
            { when }: IWrite.IVertex,
            index: number,
          ): StatementDraft => comes(`vertex${index}`, at(index === 0 ? "begin" : `vertex${index - 1}`), when)),
          after("strokeEnd", at(`vertex${further.length}`), 0),
          after("end", lifts === null ? at("strokeEnd") : at("way/lifts/arrival"), 0),
        ],
        lasting: borne(stance, at("end")),
        way: [
          AutoMovieMotionContact.slide({
            id: "draws", location, from: at("begin"), a: surface, b: tip, arrives: at("vertex0"), lasts: at("strokeEnd"), stance: standing(stance),
            hold: { ...hold, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
            way: {
              attitude: { type: "free" }, pace: { type: "keyed" },
              points: vertices.map((
                { x, z, corner }: IWrite.IVertex,
                index: number,
              ): IAutoMovieStagingCoursePoints.IPoint =>
                ({
                  ...(typeof x === "number" && typeof z === "number"
                    ? { place: { x, y: 0, z } }
                    : { place: { x: 0, y: 0, z: 0 }, shift: { x, z } }),
                  at: at(`vertex${index}`),
                  ...(corner === undefined ? {} : { corner }),
                })),
            },
          }),
          ...(lifts === null ? [] : [brought("lifts", location, at("strokeEnd"), lifts)]),
        ],
      };
    });
  }

  /** A tool with a joint that a member of its holder works. */
  export interface IWorkHeld extends IAutoMovieMotionStart {
    /** Where a frame of the tool is brought before. It stays there while the tool works. `null`, it works where it is. */
    readonly position: AutoMovieMotionReach.IThrough.IPlace | null;

    /** The member `a`, such as the pad of a digit, and the place `b` on the moving part of the tool. */
    readonly by: IAutoMovieMotionJoin;

    /** The joint of the tool: a trigger, a blade, a button, a spray head. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /** Degrees or metres held from the end of the squeeze through the dwell. */
    readonly worked: IAutoMovieStagingNumber;

    /** Its value when it is let go, degrees or metres. */
    readonly released: IAutoMovieStagingNumber;

    /** How time runs from the first to the second. What comes before is an approach from the value that the joint has. */
    readonly pace: AutoMovieMotionContact.IDrive["pace"];

    /** When the member is at the joint, counted from the begin or from the moment at which the tool is in place. */
    readonly meets: AutoMovieMotionWhen;

    /** When the joint is worked, counted from then. */
    readonly squeezes: AutoMovieMotionWhen;

    /** How long it stays so. */
    readonly dwell: AutoMovieMotionWhen;

    /** When it is back, counted from the end of that. */
    readonly releases: AutoMovieMotionWhen;

    /** How the body stands when the member is at the joint. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Work the joint of a held tool once and let it come back.
   *
   * @returns The act with the moments `begin`, `placed`, `squeeze`, `worked`, `release`
   *   and `end`.
   */
  export function workHeld(props: IWorkHeld): IAutoMovieStagingGroup {
    const { location } = props;
    const worked: IAutoMovieStagingNumber = sharedNumber("@HeldTool/worked", props.worked);
    return act(
      props,
      (
        { position, by, coordinate, released, pace, meets, squeezes, dwell, releases, stance },
      ) => ({
        moments: [
          after(
            "placed",
            position === null ? at("begin") : at("way/places/arrival"),
            0,
          ),
          comes("squeeze", at("placed"), meets),
          after("worked", at("way/works/value0"), 0),
          after("release", at("way/works/value1"), 0),
          after("end", at("way/works/end"), 0),
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...(position === null ? [] : [brought("places", location, at("begin"), position, at("works/end"))]),
          // It drives from the begin on, so the joint waits while the tool is placed. The member sets out behind that.
          AutoMovieMotionContact.drive({
            ...by,
            id: "works",
            location,
            from: at("begin"),
            begin: approached(by.begin, at("placed")),
            arrives: at("squeeze"),
            coordinate,
            pace,
            lasts: 0,
            stance: UNSTATED,
            values: [
              { value: worked, when: squeezes },
              { value: worked, when: dwell },
              { value: released, when: releases },
            ],
          }),
          ...stood(
            meets === 0
              ? during(at("squeeze"), at("works/end"))
              : { ...during(at("placed"), at("squeeze")), ...(typeof meets === "number" ? {} : { atCoincidence: { to: at("works/end") } }) },
            at("squeeze"),
            standing(stance),
          ),
        ],
      }),
    );
  }
}
