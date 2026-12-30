import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { IPresented } from "../../../internal/statement/IPresented";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { follows } from "../../../internal/statement/follows";
import { labelled } from "../../../internal/statement/labelled";
import { presented } from "../../../internal/statement/presented";
import { returned } from "../../../internal/statement/returned";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";

const own = labelled("Face");
const { act, at, borne, leading } = own;

/**
 * Things that are brought before a face and worked there.
 *
 * An end that comes to the face itself, such as a finger, a cup or a comb, is an act of
 * `AutoMovieMotionTouch`. The grip of a held thing is an act of its own, which lasts on.
 */
export namespace AutoMovieMotionFace {
  /** A thing that stands at a place and touches nothing there, such as a screen before the eyes. */
  export interface IPlaced extends IPresented.IPlaced {}

  /** A thing that is laid on a site, such as a camera at the bridge of the nose. */
  export interface ILaid extends IPresented.ILaid {}

  /** What every work on the thing states. */
  export interface IWaits {
    /** When it begins, counted from the end of the work before, the first one from `shown`. */
    readonly waits: AutoMovieMotionWhen;
  }

  /** An end touches places in turn, such as a button or the glass of a display. */
  export interface IPresses extends IWaits {
    /** The variant. */
    readonly type: "presses";

    /** The end and the places. */
    readonly presses: Omit<AutoMovieMotionContact.IPress, keyof IAutoMovieMotionStart>;
  }

  /** An end is drawn over a place, such as a thumb over a display or a hand that pushes a sleeve back. */
  export interface ISlides extends IWaits {
    /** The variant. */
    readonly type: "slides";

    /** The touch and its way. Both sites face each other. */
    readonly slides: Omit<AutoMovieMotionContact.ISlide, keyof IAutoMovieMotionStart | "stance">;
  }

  /** An end moves a joint of the thing, such as the wheel and the lever of a lighter. */
  export interface IDrives extends IWaits {
    /** The variant. */
    readonly type: "drives";

    /** The end, the joint and its values. */
    readonly drives: Omit<AutoMovieMotionContact.IDrive, keyof IAutoMovieMotionStart | "stance">;
  }

  /** Ends go through places again and again, such as a finger that taps ash off or a thumb that scrolls. */
  export interface IRepeats extends IWaits {
    /** The variant. */
    readonly type: "repeats";

    /** The places, the touches and the passes. */
    readonly repeats: Omit<AutoMovieMotionReach.IRepeat, keyof IAutoMovieMotionStart>;
  }

  /** What is done with the thing while it is there. */
  export type IWork = IPresses | ISlides | IDrives | IRepeats;

  /** A thing that is brought to a place and worked there. */
  export interface IPresent extends IAutoMovieMotionStart {
    /** Where the thing is, from `shown` until `leaves`. */
    readonly shows: IPlaced | ILaid;

    /** When it is there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** Further ends that hold it meanwhile, such as the second hand at a camera. */
    readonly helps: readonly IAutoMovieMotionJoin[];

    /**
     * What points at something, from its own `arrives` until `leaves`: eyes and head at the
     * thing, a lens at what it films.
     */
    readonly aims: readonly Omit<AutoMovieMotionReach.ILook, keyof IAutoMovieMotionStart | "lasts">[];

    /** What is done there, one after another. Empty, it is only shown. */
    readonly works: readonly IWork[];

    /** How long it stays, counted from the end of the last work, or from `shown` without one. */
    readonly lasts: AutoMovieMotionWhen;

    /** Where ends go then, counted from `leaves`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the body stands when the thing is there, such as how far the head bows to it. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Bring a thing to a place, point what looks or films, work the thing there and take it back.
   *
   * Reading a watch, a phone or a sheet, a selfie, a photograph, a film, a lighter that is
   * sparked and held to a cigarette, and ash that is tapped off are this act with other sites.
   * What the performer then shows, such as relief at the time, is an act that begins at
   * `leaves`.
   *
   * @returns The act with the moments `begin`, `shown`, `leaves` and `end`. The works are the
   *   acts `way/works0` and so on.
   */
  export function present(props: IPresent): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { shows, arrives, helps, aims, works, lasts, returns, stance },
    ) => {
      const back = returned(location, at("leaves"), returns, own);
      const done = (count: number, scope: string): IAutoMovieInstantReference => {
        if (count === 0) return at("shown");
        const previous: IWork = works[count - 1]!;
        // A drive can finish its travel while the driving contact stays closed.
        const finish: string = previous.type === "drives" && previous.drives.lasts === null
          ? `value${previous.drives.values.length - 1}`
          : "end";
        return at(`${scope}works${count - 1}/${finish}`);
      };
      return {
        moments: [comes("shown", at("begin"), arrives), comes("leaves", done(works.length, "way/"), lasts), back.end],
        lasting: borne(stance, at("end")),
        way: [
          presented("shows", location, at("begin"), shows, at("shown"), at("leaves")),
          ...helps.map((
            join: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionContact.hold({ ...join, id: `helps${index}`, location, from: at("begin"), arrives: at("shown"), lasts: at("leaves"), stance: UNSTATED })),
          ...aims.map((
            aim: IPresent["aims"][number],
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...aim, id: `aims${index}`, location, from: at("begin"), lasts: at("leaves") })),
          ...works.flatMap((
            work: IWork,
            index: number,
          ): readonly StatementDraft[] => [
            comes(`starts${index}`, done(index, ""), work.waits), worked(props, work, index),
          ]),
          ...stood(leading("shown", arrives, at("leaves")), at("shown"), stance),
          ...back.way,
        ],
      };
    });
  }

  /** A head that is drawn over a rough strip, burns at a place and is put out. */
  export interface IStrikeMatch extends IAutoMovieMotionStart {
    /** The strip, `a`, the head, `b`, and the way of the head along the strip. Both sites face each other. */
    readonly strikes: Omit<AutoMovieMotionContact.ISlide, keyof IAutoMovieMotionStart | "arrives" | "lasts" | "stance">;

    /** When the head touches the strip, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it is drawn. */
    readonly takes: AutoMovieMotionWhen;

    /** Where further ends are from the touch until the head leaves the strip, such as the box. */
    readonly holds: readonly Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">[];

    /** Where the burning head is brought, counted from `struck`. */
    readonly carries: AutoMovieMotionReach.IThrough.IPlace;

    /** How long it stays there. */
    readonly burns: AutoMovieMotionWhen;

    /** The shake that puts it out, and how long. `null`, it is not shaken. */
    readonly shakes: (Pick<AutoMovieMotionPosture.ILayOver, "on" | "law" | "ramp"> & { readonly lasts: AutoMovieMotionWhen }) | null;

    /** Where ends go then, counted from `out`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the body stands at the touch. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Draw a match over its strip, hold its flame to a place and shake it out.
   *
   * It stages the hands and the match. Nothing of the flame is stated. A hand that shields it
   * is an act between `lit` and `leaves`.
   *
   * @returns The act with the moments `begin`, `contact`, `struck`, at which the head leaves the
   *   strip, `lit`, `leaves`, `out` and `end`.
   */
  export function strikeMatch(props: IStrikeMatch): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { strikes, arrives, takes, holds, carries, burns, shakes, returns, stance },
    ) => {
      const back = returned(location, at("out"), returns, own);
      return {
        moments: [
          comes("contact", at("begin"), arrives), follows("struck", at("contact"), takes), comes("lit", at("struck"), carries.arrives),
          comes("leaves", at("lit"), burns), follows("out", at("leaves"), shakes === null ? 0 : shakes.lasts), back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          AutoMovieMotionContact.slide({
            ...strikes, b: AutoMovieMotionFrame.facing(strikes.b), id: "strikes", location, from: at("begin"), arrives: at("contact"), lasts: at("struck"), stance: UNSTATED,
          }),
          ...holds.map((
            place: IStrikeMatch["holds"][number],
            index: number,
          ): StatementDraft =>
            brought(`holds${index}`, location, at("begin"), { ...place, arrives: at("contact") }, at("struck"))),
          brought("carries", location, at("struck"), { ...carries, arrives: at("lit") }, at("leaves")),
          ...(shakes === null ? [] : [AutoMovieMotionPosture.layOver({ ...shakes, id: "shakes", location, from: at("leaves"), lasts: at("out") })]),
          ...stood(leading("contact", arrives, at("struck")), at("contact"), stance),
          ...back.way,
        ],
      };
    });
  }

  /** One work at the thing. */
  function worked(
    { location }: IAutoMovieMotionStart,
    work: IWork,
    index: number,
  ): StatementDraft {
    const start: IAutoMovieMotionStart = {
      id: `works${index}`,
      location,
      from: at(`starts${index}`),
    };
    switch (work.type) {
      case "presses":
        return AutoMovieMotionContact.press({ ...work.presses, ...start });
      case "slides":
        return AutoMovieMotionContact.slide({
          ...work.slides,
          ...start,
          b: AutoMovieMotionFrame.facing(work.slides.b),
          stance: UNSTATED,
        });
      case "drives":
        return AutoMovieMotionContact.drive({
          ...work.drives,
          ...start,
          stance: UNSTATED,
        });
      case "repeats":
        return AutoMovieMotionReach.repeat({ ...work.repeats, ...start });
    }
  }
}
