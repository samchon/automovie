import type {
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { approached } from "../../internal/statement/approached";
import { brought } from "../../internal/statement/brought";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { follows } from "../../internal/statement/follows";
import { joined } from "../../internal/statement/joined";
import { labelled } from "../../internal/statement/labelled";
import { presented } from "../../internal/statement/presented";
import { returned } from "../../internal/statement/returned";
import { sharedDirections } from "../../internal/statement/sharedDirections";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedMoment } from "../../internal/statement/sharedMoment";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { stated } from "../../internal/statement/stated";
import { stood } from "../../internal/statement/stood";
import { windowOf } from "../../internal/statement/windowOf";
import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionYield } from "../../primitives/outside/AutoMovieMotionYield";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "../../primitives/target/AutoMovieMotionStrike";
import type { AutoMovieMotionFace } from "../everyday/tasks/AutoMovieMotionFace";

const own = labelled("Shooting");
const { act, at, borne } = own;
// The approach and the continuing relation both use the outer group's inputs.
const bow = labelled("Shooting", "ShootingWay");

/**
 * Weapons and engines that send something off, whether a string or a charge drives it.
 *
 * To bring one to its place and keep it on a mark is `AutoMovieMotionFace.present`. To take an
 * arrow, lay it on a string, load and holster are acts of `AutoMovieMotionHandling`. The grips
 * of a held weapon are statements of the author. What the shot does where it arrives is the
 * law of its meeting, and `AutoMovieMotionStrike.outcomes` answers it.
 */
export namespace AutoMovieMotionShooting {
  /** A string that is drawn. */
  export interface IDrawBow extends IAutoMovieMotionStart {
    /**
     * What draws, `a`, and the place on the string, `b`. One end or several do it.
     *
     * The joint of the string is free before `contact` as well. Several ends that come to it share
     * the way between them and the string, so keep that joint until `contact` in a statement.
     *
     * @minItems 1
     */
    readonly draws: readonly [IDrawBow.IDraw, ...IDrawBow.IDraw[]];

    /** When they have the string, counted from the begin. */
    readonly meets: AutoMovieMotionWhen;

    /**
     * Where the drawing ends are at the full draw, such as a knuckle that is laid on the jaw, at
     * the corner of the mouth or at the ear. How far the string comes follows from them and
     * from where the weapon is.
     *
     * @minItems 1
     */
    readonly anchors: readonly [AutoMovieMotionFace.IPlaced | AutoMovieMotionFace.ILaid, ...(AutoMovieMotionFace.IPlaced | AutoMovieMotionFace.ILaid)[]];

    /** When the string is drawn, counted from `contact`, more than 0. */
    readonly pulls: AutoMovieMotionWhen;

    /** Where further ends are until `end`, each counted from the begin, such as the grip of a bow on the line to the mark. */
    readonly raises: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What points at something until `end`: eyes, head, the line of the arrow. */
    readonly aims: readonly Omit<AutoMovieMotionReach.ILook, keyof IAutoMovieMotionStart | "lasts">[];

    /** How long it is kept drawn and aimed, more than 0. An archer keeps the aim until `end` of the shot. */
    readonly lasts: AutoMovieMotionWhen;

    /** Until when the string is held, such as `break` of the shot or the moment at which a nut has it. `null`, to the end of the staging. */
    readonly holds: IAutoMovieInstantReference | null;

    /** How the body stands at the full draw. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IDrawBow {
    /** One drawing join, with an optional hold that applies from `contact` onward while drawing. */
    export interface IDraw extends IAutoMovieMotionJoin {
      /** Hold directions applied to the drawing relation from `contact` onward. `hold` when absent. */
      readonly drawn?: IAutoMovieDirections;
    }
  }

  /**
   * Take a string and draw it to its place, while the weapon points at the mark.
   *
   * A bow is held out by one hand and drawn by the other one. A crossbow that is spanned by hand
   * has a foot in its stirrup as a bearing, and both hands draw. A crank or a windlass is
   * `AutoMovieMotionContact.drive`, and the rig couples it to the string.
   *
   * The drawing ends lead the string only where its joint is free. Nobody states its travel.
   *
   * @returns The act with the moments `begin`, `contact`, `drawn` and `end`.
   */
  export function drawBow(props: IDrawBow): IAutoMovieStagingGroup {
    const { location } = props;
    return bow.act(props, ({ draws: pairs, meets, anchors, pulls, raises, aims, lasts, holds: release, stance }) => {
      const holds = release === null ? null : sharedMoment("@Shooting/holds", release);
      const relations: StatementDraft[] = [];
      const approaches: StatementDraft[] = [];
      for (const [index, pair] of pairs.entries()) {
        const { a: hand, b: nock, begin, drawn, hold: grasp, tolerance: limits, ...join } = pair;
        const interval = during(at("contact"), holds);
        const id = `draws${index}`;
        // The join alone can lead the hand to the string when the same hold continues.
        if (join.lead === 0 && drawn === undefined) {
          relations.push(joined(id, interval, hand, nock, {
            ...join, hold: grasp, tolerance: limits, begin: approached(begin, at("begin")),
          }));
          continue;
        }
        const name = `@Shooting/draw${index}`;
        const a = sharedFrame(`${name}.a`, hand);
        const b = sharedFrame(`${name}.b`, nock);
        const hold = grasp === undefined || drawn !== undefined
          ? grasp : sharedDirections(`${name}.hold`, grasp);
        const tolerance = limits === undefined ? undefined : Object.fromEntries(
          Object.entries(limits).flatMap(([field, value]) =>
            value === undefined ? [] : [[field, sharedNumber(`${name}.${field}`, value)]]),
        );
        // The frame goal owns the approach. The contact still owns its physical edge.
        approaches.push({
          type: "goal",
          id: `meets${index}`,
          when: windowOf(at("contact")),
          aim: stated({ type: "frame" as const, in: b, frame: a, hold, tolerance }),
          approach: { from: at("begin"), ...begin?.approach },
        });
        relations.push(joined(id, interval, a, b, {
          ...join,
          hold: drawn === undefined ? hold : drawn,
          tolerance,
          begin: begin === undefined ? undefined : stated({ ...begin, approach: undefined }),
        }));
      }
      return {
        moments: [comes("contact", at("begin"), meets), comes("drawn", at("contact"), pulls), comes("end", at("drawn"), lasts)],
        lasting: [...relations, ...borne(stance, at("end"))],
        way: [
          ...approaches,
          ...anchors.map((
            anchor: IDrawBow["anchors"][number],
            index: number,
          ): StatementDraft =>
            presented(`anchors${index}`, location, at("contact"), anchor, at("drawn"), at("end"))),
          ...raises.map((
            place: AutoMovieMotionReach.IThrough.IPlace,
            index: number,
          ): StatementDraft => brought(`raises${index}`, location, at("begin"), place, at("end"))),
          ...aims.map((
            aim: IDrawBow["aims"][number],
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...aim, id: `aims${index}`, location, from: at("begin"), lasts: at("end") })),
          ...stood(during(at("begin"), at("drawn")), at("drawn"), stance),
        ],
      };
    });
  }

  /** Something that is sent off. */
  export interface IShoot extends IAutoMovieMotionStart {
    /**
     * Where frames are until `launch`, each counted from the begin, such as the sights on the
     * line to the mark. Empty, further statements or nobody say it.
     */
    readonly keeps: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /**
     * What frees the shot: a finger at a trigger, a hand at a lanyard or a match at a vent.
     * `null`, what held it is let go at `break`, as a string by the fingers.
     */
    readonly trigger: IShoot.ITrigger | null;

    /** When the trigger gives, counted from the begin, more than 0. */
    readonly breaks: AutoMovieMotionWhen;

    /**
     * How long after that the shot leaves, such as the fall of a hammer, the burning of a
     * priming or the way of a string. 0, at once. Seconds hold exactly.
     */
    readonly lock: AutoMovieMotionWhen;

    /**
     * Joints that send it off from `break` to `launch`, with their values at `launch`, such as
     * a string or a throwing beam. What is held by them goes with them and leaves with their
     * speed. Empty, none, as for a charge.
     */
    readonly drives: readonly IAutoMovieMotionBend[];

    /** What leaves at `launch`. Empty for a misfire or an empty weapon. */
    readonly shots: readonly IShoot.IShot[];

    /**
     * How weapon, hands, shoulder and trunk give way from `launch` on, each by a stated size,
     * whether the shot is shown or only heard. Empty, nothing does.
     */
    readonly kicks: readonly Omit<AutoMovieMotionYield.IYield, keyof IAutoMovieMotionStart>[];

    /** Joints that go on from `launch`, such as a slide that comes back or a string that comes to rest. */
    readonly springs: readonly Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives">[];

    /**
     * Where ends go then, counted from `launch`: the sights back on the mark, or the open hand
     * behind the ear. Empty, further statements or nobody say it.
     */
    readonly recovers: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the body stands when the trigger gives. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IShoot {
    /** A part that is moved until it gives. */
    export interface ITrigger {
      /** The member `a`, and the place `b` on the part. */
      readonly by: IAutoMovieMotionJoin;

      /** When the member is there, counted from the begin, before the trigger gives. */
      readonly meets: AutoMovieMotionWhen;

      /** The joint of the part. */
      readonly coordinate: IAutoMovieCoordinateReference;

      /** Its value at `break`, degrees or metres. */
      readonly pulled: IAutoMovieStagingNumber;

      /** Its value afterwards, degrees or metres. A toggle that comes out keeps `pulled`. */
      readonly released: IAutoMovieStagingNumber;

      /** When it has that, counted from `break`. */
      readonly releases: AutoMovieMotionWhen;

      /** How time runs between them. */
      readonly pace: AutoMovieMotionContact.IDrive["pace"];
    }

    /** One thing that leaves. */
    export interface IShot {
      /**
       * What holds it until then, such as the string at the nock or the barrel, `a`. `null`, a
       * statement of the author that ends at `launch`.
       *
       * A charge parts both by the `speed` of its `end`, along the normal of `a`, and a rider's
       * own speed stays in it. A weapon that lies loose goes back by its mass. How one in the
       * hands goes back is stated in `kicks`.
       */
      readonly grip: IAutoMovieMotionJoin | null;

      /** The frame of the thing that flies. */
      readonly thing: IAutoMovieFrameReference;

      /**
       * Its speed, or the place that it reaches. What holds it then has to move with that speed,
       * so `drives` get it. `null` for a charge, and where `drives` alone decide.
       */
      readonly leaves: AutoMovieMotionStrike.ILeavesSpeed | AutoMovieMotionStrike.ILeavesPlace | null;
    }
  }

  /**
   * Free a shot, answer its kick and come back.
   *
   * It fires a pistol, a rifle, a crossbow or a gun whose lanyard is pulled, looses an arrow and
   * lets a beam throw. The one who stands behind an engine and the engine itself are bodies of
   * the same act. A shot at one shoulder or the other, by a left or a right hand, has other
   * frames.
   *
   * @returns The act with the moments `begin`, `break`, `launch` and `end`, which comes with the
   *   last end that has recovered.
   */
  export function shoot(props: IShoot): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { keeps, trigger, breaks, lock, drives: inputs, shots, kicks, springs, recovers, stance },
    ) => {
      const back = returned(location, at("launch"), recovers, own);
      // Consecutive literal bends share one clock. A varied bend keeps its own statement
      // and coordinate path so it draws exactly as it would in a separate posture.
      const postures: StatementDraft[] = [];
      const drives = inputs.map((bend) => ({ ...bend }));
      for (let index = 0; index < drives.length;) {
        const id = `drives${index}`;
        const first = drives[index++]!;
        const bends: [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] = [first];
        if (literalBend(first))
          while (index < drives.length && literalBend(drives[index]!)) bends.push(drives[index++]!);
        postures.push(AutoMovieMotionPosture.show({
          id, location, from: at("break"), bends, arrives: at("launch"), lasts: 0,
        }));
      }
      return {
        moments: [comes("break", at("begin"), breaks), follows("launch", at("break"), lock), back.end],
        lasting: borne(stance, at("end")),
        way: [
          ...keeps.map((
            place: AutoMovieMotionReach.IThrough.IPlace,
            index: number,
          ): StatementDraft => brought(`keeps${index}`, location, at("begin"), place, at("launch"))),
          ...(trigger === null ? [] : [AutoMovieMotionContact.drive({
            ...trigger.by, id: "pulls", location, from: at("begin"), arrives: trigger.meets, coordinate: trigger.coordinate, pace: trigger.pace, lasts: 0, stance: UNSTATED,
            values: [{ value: trigger.pulled, when: at("break") }, { value: trigger.released, when: trigger.releases }],
          })]),
          ...postures,
          ...shots.flatMap((
            { grip, thing, leaves }: IShoot.IShot,
            index: number,
          ): readonly StatementDraft[] => [
            ...(grip === null ? [] : [joined(`grips${index}`, during(at("begin"), at("launch")), grip.a, grip.b, grip)]),
            ...(leaves === null ? [] : [AutoMovieMotionStrike.send({ id: `shots${index}`, location, from: at("launch"), thing, leaves })]),
          ]),
          ...kicks.map((
            kick: IShoot["kicks"][number],
            index: number,
          ): StatementDraft => AutoMovieMotionYield.give({ ...kick, id: `kicks${index}`, location, from: at("launch") })),
          ...springs.map((
            spring: IShoot["springs"][number],
            index: number,
          ): StatementDraft =>
            AutoMovieMotionPosture.show({ ...spring, id: `springs${index}`, location, from: at("launch"), lasts: 0 })),
          ...stood(during(at("begin"), at("break")), at("break"), stance),
          ...back.way,
        ],
      };
    });
  }
}

function literalBend(bend: IAutoMovieMotionBend): boolean {
  return typeof bend.value === "number" && typeof bend.spread !== "object";
}
