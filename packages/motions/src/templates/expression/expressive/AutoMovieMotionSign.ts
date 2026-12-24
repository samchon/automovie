import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import type { IShown } from "../../../internal/expression/IShown";
import { still } from "../../../internal/expression/still";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { ISign as Sign } from "../../../internal/sign/ISign";
import { SIGNS } from "../../../internal/sign/SIGNS";
import { OPEN } from "../../../internal/statement/OPEN";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import type { IFingers } from "../../../internal/whole-body/IFingers";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionGrip } from "../../interaction/handling/AutoMovieMotionGrip";
import { AutoMovieMotionAttention } from "../../interaction/social/AutoMovieMotionAttention";
import { AutoMovieMotionGesture } from "./AutoMovieMotionGesture";

/**
 * The usual signs by their names, for every body with the arms and the head of a person.
 *
 * Strokes that an author places are `AutoMovieMotionGesture`, and the feet stand by
 * `AutoMovieMotionStance.still`, a walk or a seat beside the sign.
 */
export namespace AutoMovieMotionSign {
  /** A sign as data. */
  export type ISign = Sign;
  export namespace ISign {
    export type ITimes = Sign.ITimes;
    export type IPose = Sign.IPose;
    export type IHand = Sign.IHand;
    export type IPlace = Sign.IPlace;
    export type IMeet = Sign.IMeet;
  }

  /** A sign that has a name. */
  export type Name = keyof typeof SIGNS;

  /** Who gives which sign, and when. */
  export interface IGive extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Its name, or a sign of the author's own. */
    readonly sign: Name | ISign;

    /** The hand that leads, or the side to which the head goes first. The right one when absent. */
    readonly side?: AutoMovieHumanSide;

    /** Whether the other hand does the same. As the sign has it when absent. */
    readonly both?: boolean;

    /** Times that replace those of the sign, such as how often a hand waves. */
    readonly times?: Partial<ISign.ITimes>;

    /** Weights of the face that replace those of the sign. `null`, further statements or nobody say them. */
    readonly face?: IShown | null;

    /** What the eyes are on until it leaves, such as the one it is for. */
    readonly toward?: IAutoMovieFrameReference;

    /** When the hands were where they go back to. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /**
   * Give a sign once and go back.
   *
   * @returns The act with the moments `begin`, `shown`, `leaves` and `end`.
   */
  export function give(props: IGive): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, sign, side = "right", both, times, face, toward, stood = at("begin") }) => {
      const given: ISign = typeof sign === "string" ? SIGNS[sign] : sign;
      const { arrives, count = 0, cycle = 0.5, keep = 1, lasts, back = 0.5 }: ISign.ITimes = { ...given.times, ...times };
      const swings: number = given.far === undefined ? 0 : count;
      const near: ISign.IPose = mirrored(given.near, both ?? given.both ?? false);
      const far: ISign.IPose = mirrored(given.far ?? given.near, both ?? given.both ?? false);
      const poses: readonly ISign.IPose[] = [near, ...Array.from({ length: swings }, () => [far, near]).flat()];
      // What stands for a while is a touch, and what only passes is a place.
      const touches: boolean = swings === 0 && lasts !== 0;
      const used: readonly Role[] = ROLES.filter((role) => poses.some((pose) => pose[role] !== undefined || pose.meets?.some(({ end }) => end.startsWith(role))));
      const fingers = (role: Role, index: number): IFingers => poses.slice(0, index + 1).reduce<IFingers>((kept, pose) => pose[role]?.fingers ?? kept, {});
      const [first, ...others] = poses.map((pose, index): AutoMovieMotionGesture.IStroke => ({
        arrives: index === 0 ? at("shown") : cycle / 2, lasts: index < poses.length - 1 || lasts === 0 ? 0 : at("leaves"), shakes: [],
        places: [
          ...used.flatMap((role) => {
            const place: ISign.IPlace | undefined = pose[role]?.at;
            if (place === undefined) return [];
            const { from = "chest", out, up, ahead, ...directions } = place;
            const { arm } = limbsOf(body);
            return [{
              end: onPart(body, Sign.named(`${role}Palm`, side)), hold: NEARLY, stance: UNSTATED,
              target: AutoMovieMotionGrip.placeFor({ body, side: sideOf(role, side), from, out: arm(out), up: arm(up), ahead: arm(ahead), ...directions }),
            }];
          }),
          ...(touches ? [] : (pose.meets ?? []).map(({ end, hold = TURNED, ...meet }) => ({ end: onPart(body, Sign.named(end, side)), target: facing(skin(body, side, meet)), hold, stance: UNSTATED }))),
        ],
        shape: used.flatMap((role) => AutoMovieMotionGrip.bends({ body, side: sideOf(role, side) }, fingers(role, index))),
      }));
      return {
        moments: [
          comes("shown", at("begin"), arrives), lasts === 0 ? after("leaves", at("shown", swings * cycle), 0) : comes("leaves", at("shown", swings * cycle), lasts),
          back === null ? after("end", at("leaves"), 0) : comes("end", at("leaves"), back),
        ],
        way: [
          ...(used.length === 0 ? [] : [AutoMovieMotionGesture.gesture({
            id: "strokes", location, from: at("begin"), strokes: [first!, ...others], aims: [], stance: UNSTATED,
            returns: back === null ? [] : used.map((role) => AutoMovieMotionGrip.home({ body, side: sideOf(role, side), stood, arrives: back })),
          })]),
          ...(touches ? (near.meets ?? []) : []).map(({ end, hold = TURNED, ...meet }, index): StatementDraft => AutoMovieMotionContact.rest({
            id: `meets${index}`, location, from: at("begin"), a: skin(body, side, meet), b: onPart(body, Sign.named(end, side)), hold, arrives: at("shown"), lasts: at("leaves"), stance: UNSTATED,
          })),
          ...bent({ location, body, side, near, far, face: face === undefined ? given.face ?? {} : face ?? {}, times: { swings, cycle, keep, stays: lasts !== 0, back } }),
          ...looked({ location, body, toward: toward ?? (given.looks === undefined ? null : onPart(body, Sign.named(given.looks, side))), passes: swings === 0 && lasts === 0 }),
        ],
      };
    });
  }

  /** Seconds of a sign with its own times, or with those that replace them. */
  export function lasts(sign: Name | ISign, times: Partial<ISign.ITimes> = {}): number {
    const given: ISign = typeof sign === "string" ? SIGNS[sign] : sign;
    const { arrives, count = 0, cycle = 0.5, lasts: stays, back = 0.5 }: ISign.ITimes = { ...given.times, ...times };
    const seconds = (when: ISign.ITimes["arrives"]): number => (typeof when === "number" ? when : 0);
    return seconds(arrives) + (given.far === undefined ? 0 : count * cycle) + seconds(stays) + (back ?? 0);
  }
}

type Role = "lead" | "other";
const ROLES = ["lead", "other"] as const;

/** The other hand does what the leading one does, where a sign is one of both hands. */
function mirrored(pose: Sign.IPose, both: boolean): Sign.IPose {
  return both && pose.lead !== undefined && pose.other === undefined ? { ...pose, other: pose.lead } : pose;
}

/** Where an end meets the skin, or so far off it along its normal. */
function skin(body: IAutoMovieMotionBody, side: AutoMovieHumanSide, { on, clear }: Pick<Sign.IMeet, "on" | "clear">): IAutoMovieFrameReference {
  const site: IAutoMovieFrameReference = onPart(body, Sign.named(on, side));
  return clear === undefined ? site : shifted(site, { y: limbsOf(body).arm(clear) });
}

function sideOf(role: Role, side: AutoMovieHumanSide): AutoMovieHumanSide {
  return role === "lead" ? side : side === "left" ? "right" : "left";
}

/** The joints and the face through the strokes and back to rest. */
function bent({ location, body, side, near, far, face, times: { swings, cycle, keep, stays, back } }: IBent): readonly StatementDraft[] {
  const posed = (pose: Sign.IPose, share: number): IShown => ({ ...face, ...bends({ ...near.bends, ...pose.bends }, side, share) });
  const standing: IShown = posed(near, keep ** swings);
  if (Object.keys(standing).length === 0) return [];
  const key = (when: AutoMovieMotionPosture.IPlay.IKey["when"], shown: IShown): AutoMovieMotionPosture.IPlay.IKey => ({ when, values: valuesOf(body, shown) });
  return [AutoMovieMotionPosture.play({
    id: "shows", location, from: at("begin"), body: bodyOf.id(body), pace: { type: "keyed" },
    keys: [
      key(0, still(standing)), key(at("shown"), posed(near, 1)),
      ...Array.from({ length: swings }, (_, index) => [key(cycle / 2, posed(far, keep ** index)), key(cycle / 2, posed(near, keep ** (index + 1)))]).flat(),
      ...(stays ? [key(at("leaves"), standing)] : []), ...(back === null ? [] : [key(back, still(standing))]),
    ],
  })];
}

interface IBent extends Pick<IAutoMovieMotionStart, "location"> {
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieHumanSide;
  readonly near: Sign.IPose;
  readonly far: Sign.IPose;
  readonly face: IShown;
  readonly times: { readonly swings: number; readonly cycle: number; readonly keep: number; readonly stays: boolean; readonly back: number | null };
}

/** Bends for the side that leads. What the trunk and the head turn or lean is mirrored for a right one. */
function bends(shown: IShown, side: AutoMovieHumanSide, share: number): IShown {
  return Object.fromEntries(Object.entries(shown).map(([key, degrees]) => {
    const sided: boolean = /^(lead|other)[A-Z]/.test(key) || !/\.(twist|abduction)$/.test(key);
    return [Sign.named(key, side), degrees * share * (sided || side === "left" ? 1 : -1)];
  }));
}

/** The eyes on what the sign is for or about. */
function looked({ location, body, toward, passes }: { readonly body: IAutoMovieMotionBody; readonly toward: IAutoMovieFrameReference | null; readonly passes: boolean } & Pick<IAutoMovieMotionStart, "location">): readonly StatementDraft[] {
  return toward === null ? [] : [AutoMovieMotionAttention.eyes({ id: "eyes", location, from: at("begin"), body, toward, arrives: at("shown"), lasts: passes ? 0 : at("leaves") })];
}

/** A hand in the air says the same within ten degrees. */
const TEN = { type: "bounded", least: -10, most: 10 } as const;
const NEARLY: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };

/** A tip on a tip may turn every way. */
const TURNED: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };
