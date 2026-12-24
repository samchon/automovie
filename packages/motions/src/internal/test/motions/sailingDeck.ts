import { AutoMovieArchetypeDeck } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { IMotionFeaturePoint } from "../../../executable/cases/feature/IMotionFeaturePoint";
import { socialActCase } from "../../../executable/cases/internal/socialActCase";
import { onRails } from "./onRails";

/** Metres of the deck along its way. */
const LENGTH: number = 2;

/**
 * A deck `deck` that moves straight ahead along +Z, with nobody at the helm.
 *
 * @param location The declaration that owns it.
 * @param start Metres from the origin to its middle at film second zero.
 * @param run How it moves along `metres` of a straight way.
 * @returns The model and its performer.
 */
export function sailingDeck(
  location: IAutoMovieCompilerLocation, start: number, { metres, ...run }: sailingDeck.IRun,
): onRails.IStage {
  return onRails(
    AutoMovieArchetypeDeck.create({ location, id: "deck", length: LENGTH, beam: 1.6, plate: 0.02 }, 1),
    location, socialActCase.at(0, 0, start),
    { type: "trajectory", trajectory: { start: { x: 0, z: start, heading: 0 }, legs: [{ kind: "straight", length: metres }], time: 0, ...run } },
  );
}

export namespace sailingDeck {
  /** Half the deck's length, from its middle to either end. */
  export const HALF: number = LENGTH / 2;

  /** The walking surface, at the middle of the deck. */
  export const POINT = { type: "site", prop: "deck", site: "deck" } as const satisfies IMotionFeaturePoint;

  /** How the deck moves along its way. */
  export interface IRun extends Omit<IAutoMovieMotionTrajectory.ITrajectory, "start" | "legs" | "time"> {
    metres: number;
  }
}
