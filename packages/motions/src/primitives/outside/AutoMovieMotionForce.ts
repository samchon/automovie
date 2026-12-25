import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingInfluenceField,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingInfluenceForce,
  IAutoMovieStagingInfluenceImpulse,
  IAutoMovieStagingInfluenceLaw,
  IAutoMovieStagingInfluenceTie,
} from "@automovie/interface";

import { act } from "../../internal/statement/act";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { lasts } from "../../internal/statement/lasts";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

/**
 * What acts on bodies from outside.
 *
 * How a body answers is not stated here. It follows from its masses, its strength and its
 * contacts.
 */
export namespace AutoMovieMotionForce {
  /** How long an influence acts. */
  export interface ISpan extends IAutoMovieMotionStart {
    /** `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /** A force at a frame. */
  export interface IPush
    extends ISpan, Omit<IAutoMovieStagingInfluenceForce, "type"> {}

  /**
   * Press or pull with a force at one place.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function push(
    { at: place, in: axes, force, moment, size, ...span }: IPush,
  ): IAutoMovieStagingGroup {
    return acts({
      ...span,
      law: {
        type: "force",
        at: place,
        in: axes,
        force,
        ...(moment === undefined ? {} : { moment }),
        ...(size === undefined ? {} : { size }),
      },
    });
  }

  /** A momentum that arrives at once. */
  export interface IJolt
    extends
      IAutoMovieMotionStart,
      Omit<IAutoMovieStagingInfluenceImpulse, "type"> {}

  /**
   * Hand a momentum to a body at one moment, such as that of something that is not shown.
   *
   * @returns The act with the moments `begin` and `end`, which are the same.
   */
  export function jolt(props: IJolt): IAutoMovieStagingGroup {
    return act(props, ({ at: place, in: axes, impulse, moment }) => ({
      moments: [after("end", at("begin"), 0)],
      way: [
        {
          type: "influence",
          id: "acts",
          when: { type: "moment", at: at("begin") },
          law: {
            type: "impulse",
            at: place,
            in: axes,
            impulse,
            ...(moment === undefined ? {} : { moment }),
          },
        },
      ],
    }));
  }

  /** A line between two frames. */
  export interface IPull
    extends ISpan, Omit<IAutoMovieStagingInfluenceTie, "type"> {}

  /**
   * Tie two frames by something that only pulls, such as a rope, a leash or a rein.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function pull(
    { a, b, over, length, stretch, damping, breaks, ...span }: IPull,
  ): IAutoMovieStagingGroup {
    return acts({
      ...span,
      law: {
        type: "tie",
        a,
        b,
        length,
        stretch,
        ...(over === undefined ? {} : { over }),
        ...(damping === undefined ? {} : { damping }),
        ...(breaks === undefined ? {} : { breaks }),
      },
    });
  }

  /** Water or air around bodies. */
  export interface IImmerse extends ISpan {
    /** The fluid. */
    readonly fluid: Omit<IAutoMovieStagingInfluenceFluid, "type">;
  }

  /**
   * Surround bodies with a fluid that bears and resists them.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function immerse(
    { fluid, ...span }: IImmerse,
  ): IAutoMovieStagingGroup {
    return acts({ ...span, law: { type: "fluid", ...fluid } });
  }

  /** An acceleration of everything in a group. */
  export interface IDraw extends ISpan {
    /** The field. */
    readonly field: Omit<IAutoMovieStagingInfluenceField, "type">;
  }

  /**
   * Accelerate bodies in one direction or toward a place, whatever their mass is.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function draw({ field, ...span }: IDraw): IAutoMovieStagingGroup {
    return acts({ ...span, law: { type: "field", ...field } });
  }

  function acts(
    props: ISpan & { readonly law: IAutoMovieStagingInfluenceLaw },
  ): IAutoMovieStagingGroup {
    return act(props, ({ law, lasts: stays }) => {
      const { moments, end } = lasts("begin", stays);
      return {
        moments,
        way: [
          { type: "influence", id: "acts", when: during(at("begin"), end), law },
        ],
      };
    });
  }
}
