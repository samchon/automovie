import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read the staged glove placement from its current face and shoulder landmarks. */
export function readStrikingGuardFist(at: IStrikingGuardFist): IAutoMovieVector3 {
  const near: number = 2 * at.forearmRadius + 0.25 * at.forearm;
  const outsideEar: number =
    at.boxing || at.leading < 1
      ? Math.max(
          0,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(at.ear, at.jaw),
            at.outward,
          ),
        )
      : 0;
  const inFrontOfShoulder: number =
    !at.boxing && at.leading > 0
      ? AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(at.shoulder, at.jaw),
          at.outward,
        )
      : 0;
  const beside: number = at.boxing
    ? outsideEar + at.forearmRadius * (0.5 - at.leading)
    : inFrontOfShoulder * at.leading +
      (outsideEar + at.forearmRadius) * (1 - at.leading);
  const fistAt: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      {
        ...at.jaw,
        y: at.boxing ? 0.5 * (at.ear.y + at.jaw.y) : at.ear.y,
      },
      AutoMovieEngineVector3.scale(at.outward, beside),
    ),
    AutoMovieEngineVector3.scale(
      at.forward,
      at.boxing ? near - 0.5 * at.forearmRadius : near,
    ),
  );
  return { ...fistAt, y: fistAt.y - at.drop };
}

interface IStrikingGuardFist {
  /**
   * The jaw's point on this side, world metres.
   */
  jaw: IAutoMovieVector3;

  /**
   * The jaw's horizontal outward, unit.
   */
  outward: IAutoMovieVector3;

  /**
   * The ear's point on this side, world metres.
   */
  ear: IAutoMovieVector3;

  /**
   * The shoulder, world metres.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The face's horizontal forward, unit.
   */
  forward: IAutoMovieVector3;

  /**
   * The forearm's radius, metres.
   */
  forearmRadius: number;

  /**
   * The forearm, metres.
   */
  forearm: number;

  /**
   * How far this is the leading hand, 0 (rear) to 1 (lead).
   */
  leading: number;

  /**
   * Whether the guard is a boxing guard.
   */
  boxing: boolean;

  /**
   * How far the fist drops, metres.
   */
  drop: number;
}
