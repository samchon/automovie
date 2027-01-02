import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieRigidTransform,
  IAutoMovieStagingAddition,
  IAutoMovieStagingApproach,
  IAutoMovieStagingBindings,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingKeys,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPace,
  IAutoMovieStagingPhasePose,
  IAutoMovieStagingTolerance,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { IActParts } from "../../internal/statement/IActParts";
import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { after } from "../../internal/statement/after";
import { clockNumber } from "../../internal/statement/clockNumber";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { labelled } from "../../internal/statement/labelled";
import { located } from "../../internal/statement/located";
import { sharedApproach } from "../../internal/statement/sharedApproach";
import { stated } from "../../internal/statement/stated";
import { valued } from "../../internal/statement/valued";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../act/IAutoMovieMotionBend";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

const { act, at, edge, keeping, label, lasts, meets, shareOf } =
  labelled("Posture");

/**
 * Values of joints that are themselves the act: a sign, a mask, a figure of a dance, a
 * rhythm, a tremor.
 *
 * Where a place, a contact or an axis says what is meant, a posture is the wrong
 * statement, because its angles put the end elsewhere on every other body.
 */
export namespace AutoMovieMotionPosture {
  /** A posture that is reached and shown. */
  export interface IShow extends IAutoMovieMotionStart {
    /**
     * The joints. Each gives way to those before it.
     *
     * @minItems 1
     */
    readonly bends: readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]];

    /** When it is reached, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it is shown. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** How the joints come there. Their begin is that of the act unless it states one. */
    readonly approach?: IAutoMovieStagingApproach;
  }

  /**
   * Take a posture and show it.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`.
   */
  export function show(props: IShow): IAutoMovieStagingGroup {
    return act(props, ({ bends, arrives, lasts: stays, approach }) => {
      const { moments, end } = meets("arrival", arrives, stays);
      const motion: IAutoMovieStagingApproach | undefined = approach === undefined || bends.length === 1
        ? approach : sharedApproach("@Posture/approach", approach);
      return {
        moments,
        way: bends.map(
          (bend: IAutoMovieMotionBend, index: number): StatementDraft => ({
            ...valued(`shows${index}`, keeping("arrival", stays, end), bend),
            approach: { from: at("begin"), ...motion },
          }),
        ),
      };
    });
  }

  /** A run of postures. */
  export interface IPlay
    extends
      IAutoMovieMotionStart,
      Pick<IAutoMovieStagingKeys, "body" | "pace" | "symmetry" | "rank"> {
    /**
     * The postures in order.
     *
     * @minItems 1
     */
    readonly keys: readonly [IPlay.IKey, ...IPlay.IKey[]];

    /** Greatest error of a joint. Absent, that of the staging. */
    readonly tolerance?: IAutoMovieStagingTolerance;
  }
  export namespace IPlay {
    /** One posture. */
    export interface IKey {
      /** When, counted from the one before, the first one from the begin. */
      readonly when: AutoMovieMotionWhen;

      /**
       * The joints that it names. The others are joined across it.
       *
       * @minItems 1
       */
      readonly values: readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]];
    }
  }

  /**
   * Go through stated postures, such as those of a sign, of speech or of a face.
   *
   * A smile, a frown, a blink, a wince, a yawn, a sob, eyes that roll and shoulders that slump
   * are values of the channels and joints of the rig.
   *
   * @returns The act with the moments `begin` and `end`, and `key0` and so on for each
   *   posture.
   */
  export function play(props: IPlay): IAutoMovieStagingGroup {
    return act(props, ({ body, keys, pace, symmetry, tolerance, rank }) => ({
      moments: [
        ...keys.map(({ when }: IPlay.IKey, index: number): StatementDraft => comes(`key${index}`, at(index === 0 ? "begin" : `key${index - 1}`), when)),
        after("end", at(`key${keys.length - 1}`), 0),
      ],
      way: [
        stated({
          type: "keys" as const,
          id: "plays",
          body,
          pace,
          symmetry,
          tolerance,
          rank,
          keys: keys.map(({ values }: IPlay.IKey, index: number) => ({
            at: at(`key${index}`),
            values,
          })),
        }),
      ],
    }));
  }

  /** A declarative phase-timed animation recipe resolved against the actual rig and support frame. */
  export interface IPhase
    extends
      IAutoMovieMotionStart,
      Omit<IAutoMovieStagingPhasePose, "from" | "end" | "into"> {}

  /**
   * Author a phase-timed animation recipe (repeated cycles, moving-support tracking, and
   * analytic limb chains) as pure declaration data. The general engine resolves stride scaling,
   * beat moments, support-frame tracking, and closed-form limb fitting against the actual rig.
   *
   * @returns The act with `begin`, all emitted beat key moments, and `end`.
   */
  export function phase(props: IPhase): IAutoMovieStagingGroup {
    const {
      id,
      location,
      from,
      until,
      body,
      support,
      duration,
      travel,
      chains,
      repeat,
      settle,
    } = props;
    return act({ id, location, from, ...(until === undefined ? {} : { until }) }, () => ({
      moments: [],
      way: [],
      phasePose: {
        body,
        from: "begin",
        end: "end",
        into: "way",
        ...(support !== undefined ? { support } : {}),
        duration,
        ...(travel !== undefined ? { travel } : {}),
        ...(chains !== undefined ? { chains } : {}),
        repeat,
        ...(settle !== undefined ? { settle } : {}),
      },
    }));
  }

  /** A keyed base for the root and joints, below any stronger wishes. */
  export interface IBase extends IAutoMovieMotionStart {
    readonly body: string;
    /** The joints at the begin, with the root at its starting frame. */
    readonly initial: IPlay.IKey["values"];
    /** Successive named poses, in time order. */
    readonly poses: readonly [...IBase.IPose[], IBase.IPose];
  }
  export namespace IBase {
    export interface IPose {
      /** Name of the moment within the act. */
      readonly name: string;
      /** Seconds since the preceding pose or the begin. */
      readonly seconds: number;
      /** Root transform relative to the carrying path or the initial root. */
      readonly place: IAutoMovieRigidTransform;
      readonly values: IPlay.IKey["values"];
    }
  }

  /** Join named poses by keyed curves on one clock, ending at the last pose. */
  export function base(props: IBase): IAutoMovieStagingGroup {
    return act(props, ({ body, initial, poses }) => {
      const first = { name: "begin", place: { position: ORIGIN, rotation: LEVEL }, values: initial };
      const keys = [first, ...poses];
      return {
        moments: [
          ...poses.map(({ name, seconds }, index) => after(name, at(keys[index]!.name), seconds)),
          after("end", at(keys.at(-1)!.name), 0),
        ],
        way: [{
          type: "base", id: "poses", body, pace: { type: "keyed" },
          during: during(at("begin"), at("end")),
          root: { keys: keys.map(({ name, place }) => ({ at: at(name), place })) },
          keys: keys.map(({ name, values }) => ({ at: at(name), values })),
        }],
      };
    });
  }

  /** A rhythm of joints. */
  export interface IGroove extends IAutoMovieMotionStart {
    /**
     * Joints of one body, or several groups of them that begin at other shares of a pass.
     *
     * @minItems 1
     */
    readonly voices: readonly [IGroove.IVoice, ...IGroove.IVoice[]];

    /** Seconds of one pass. */
    readonly period: IAutoMovieStagingCycle["period"];

    /**
     * How often it runs.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;
  }
  export namespace IGroove {
    /** Joints that move together. */
    export interface IVoice extends Pick<
      IAutoMovieStagingCycle.IMember,
      "phase" | "symmetries"
    > {
      /** The body. */
      readonly body: string;

      /**
       * Values at shares of a pass, from 0 to 1. Match the last value to the first.
       * Without a `ramp`, a difference within tolerance fades by the next key.
       * A larger difference produces a conflict at the pass boundary.
       *
       * @minItems 2
       */
      readonly keys: readonly [IGroove.IKey, IGroove.IKey, ...IGroove.IKey[]];

      /** How time runs between them. */
      readonly pace: IAutoMovieStagingPace;

      /**
       * Seconds over which it takes over from what the joints did before.
       *
       * @minimum 0
       */
      readonly ramp?: IAutoMovieStagingNumber;
    }

    /** Values at a share of the pass. */
    export interface IKey {
      /**
       * The share.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly share: IAutoMovieStagingNumber;

      /**
       * Total of which the share is a part, such as the seconds of the pass where it is stated
       * in seconds. It is at most this then. Absent, 1.
       *
       * @exclusiveMinimum 0
       */
      readonly of?: IAutoMovieStagingNumber;

      /**
       * The joints.
       *
       * @minItems 1
       */
      readonly values: readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]];
    }
  }

  /**
   * Repeat a movement of joints that no end leads, as a base below everything else.
   *
   * Contacts and targets win over it, so feet stay where they stand while the body moves
   * above them. Dancing on the spot, a head that bobs to music, arms that swing in a walk and a
   * neck that is rolled are such movements.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function groove(props: IGroove): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ voices, period, count }) => ({
      moments: [after("end", edge("way/pass", "end"), 0)],
      way: [
        {
          type: "cycle",
          id: "pass",
          label,
          from: at("begin"),
          until: { type: "passes", count },
          period,
          members: voices.map(
            (
              { phase, symmetries, body, keys, pace, ramp }: IGroove.IVoice,
              index: number,
            ) =>
              stated({
                phase,
                symmetries,
                statements: located(location, [
                  stated({
                    type: "base" as const,
                    id: `voice${index}`,
                    body,
                    pace,
                    ramp,
                    during: during(edge("pass", "begin"), edge("pass", "end")),
                    keys: keys.map(({ share, of, values }: IGroove.IKey, order: number) => ({
                      at: shareOf(
                        "pass",
                        clockNumber(`@Posture/key${order}.share`, share, true),
                        undefined,
                        of === undefined ? undefined : clockNumber(`@Posture/key${order}.of`, of, true),
                      ),
                      values,
                    })),
                  }),
                ]),
              }),
          ),
        },
      ],
    }));
  }

  /** A movement that lies over whatever else a body does. */
  export interface ILayOver
    extends
      IAutoMovieMotionStart,
      Pick<IAutoMovieStagingAddition, "on" | "law" | "size" | "follows" | "ramp"> {
    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Lay a movement over another one, such as breathing, panting, shivering, trembling, swaying
   * or a shake.
   *
   * It breaks no contact and no wish.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function layOver(props: ILayOver): IAutoMovieStagingGroup {
    return act(props, ({ on, law, size, follows, ramp, lasts: stays }) => {
      const { moments, end } = lasts("begin", stays);
      return {
        moments,
        way: [
          stated({
            type: "addition" as const,
            id: "lies",
            during: during(at("begin"), end),
            on,
            law,
            size,
            follows,
            ramp,
          }),
        ],
      };
    });
  }

  /** Joints that follow others by the couplings of the place in which they stand. */
  export interface IFollow extends IAutoMovieMotionStart {
    /**
     * The couplings, such as those that a lift gives for the doors of its landings.
     *
     * @minItems 1
     */
    readonly couplings: readonly IAutoMovieEnvironmentCoupling[];

    /**
     * What each joint of the place is in the staging: a coordinate of a body, or for the way of a
     * car past a stop a direction of the relation that keeps it on its rails.
     *
     * @minItems 1
     */
    readonly members: readonly [IFollow.IMember, ...IFollow.IMember[]];

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }
  export namespace IFollow {
    /** One joint of the place with its member in the staging. */
    export type IMember = IAutoMovieStagingBindings.IMember;
  }

  /**
   * Let joints follow others by the couplings that a place states, so that an act moves the
   * leaders alone, such as the car of a lift and its door but no door of a landing.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function follow(props: IFollow): IAutoMovieStagingGroup {
    return act(props, (
      { couplings, members, lasts: stays }: Omit<IFollow, "id" | "location">,
    ): IActParts & Pick<IAutoMovieStagingGroup, "bindings"> => {
      const { moments, end }: ReturnType<typeof lasts> = lasts("begin", stays);
      return {
        moments,
        way: [],
        bindings: { couplings, members, prefix: "follows", during: during(at("begin"), end) },
      };
    });
  }
}
