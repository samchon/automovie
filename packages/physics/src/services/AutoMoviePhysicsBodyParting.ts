import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { comparePieces } from "../internal/parting/comparePieces";
import { partBody } from "../internal/parting/partBody";

/** Tell how the pieces of a body move at the second at which it comes apart. */
export namespace AutoMoviePhysicsBodyParting {
  /** What is asked. All of it is in the axes of the world. */
  export interface IProps extends IComparison {
    /** The body just before. */
    readonly whole: IWhole;

    /** What becomes of it. */
    readonly pieces: readonly IPiece[];
  }

  /** What is compared. All of it is in the axes of the world. */
  export interface IComparison {
    /** The body just before. */
    readonly whole: IMass;

    /** What becomes of it. */
    readonly pieces: readonly IMass[];

    /**
     * Relative tolerance for comparing the pieces' mass, centre, and inertia
     * against the whole. Absent, `1 / 1000`.
     *
     * @minimum 0
     */
    readonly tolerance?: number;
  }

  /** Something with a mass. */
  export interface IMass {
    /**
     * Kilograms.
     *
     * @minimum 0
     */
    readonly mass: number;

    /** Centre of mass, metres. */
    readonly centre: IAutoMovieVector3;

    /** Inertia `xx`, `yy`, `zz`, `yz`, `zx`, `xy` about that centre, kg m squared. */
    readonly inertia: Float64Array;
  }

  /** The body that moves as one. */
  export interface IWhole extends IMass {
    /** Speed of its centre of mass, metres per second. */
    readonly linear: IAutoMovieVector3;

    /** Its turning speed, degrees per second. */
    readonly angular: IAutoMovieVector3;
  }

  /** One piece. */
  export interface IPiece extends IMass {
    /** The place whose speed is asked, such as its origin, metres. */
    readonly origin: IAutoMovieVector3;
  }

  /** What follows. */
  export interface IParted {
    /** The pieces, in the order in which they were given. */
    readonly pieces: readonly IMoved[];

    /** Kilograms of the body that no piece has. Below 0 the pieces have more. */
    readonly mass: number;

    /** Momentum that no piece has, kilogram metres per second. */
    readonly momentum: IAutoMovieVector3;

    /** Angular momentum about the centre of the whole that no piece has, kg m squared per second. */
    readonly moment: IAutoMovieVector3;
  }

  /** How one piece goes on. */
  export interface IMoved {
    /** Speed of its `origin`, metres per second. */
    readonly linear: IAutoMovieVector3;

    /** Its turning speed, degrees per second. */
    readonly angular: IAutoMovieVector3;

    /** Its momentum, kilogram metres per second. */
    readonly momentum: IAutoMovieVector3;

    /** Its angular momentum about its own centre, kg m squared per second. */
    readonly moment: IAutoMovieVector3;
  }

  /**
   * Give each piece the speed that its place had in the whole.
   *
   * A body that comes apart changes no speed: every place goes on as it went. So a piece
   * gets `v + ω × r` and the same turning speed. A push that drives the pieces apart is
   * another cause and is added by whoever states it.
   *
   * Pieces that together are the whole keep its momentum and its angular momentum by
   * themselves. Where mass, centre or inertia of all pieces differ from those of the
   * whole, the difference is told and is not spread over the pieces, because nobody knows
   * which of them is wrong. What is asked is a formula for each piece.
   */
  export function part(
    props: IProps,
  ): IAutoMovieStagingResult<IParted, IParted> {
    return partBody(props);
  }

  /**
   * Compare the pieces of a body with the whole, without the movement of either.
   *
   * It tells what `part` tells of their masses, centres and inertias, for a caller that knows how
   * the pieces go on.
   *
   * @returns Kilograms of the body that no piece has. Below 0 the pieces have more.
   */
  export function compare(props: IComparison): IAutoMovieStagingResult<number, number> {
    return comparePieces(props, "AutoMoviePhysicsBodyParting.compare");
  }
}
