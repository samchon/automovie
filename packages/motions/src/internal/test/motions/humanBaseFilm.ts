import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionFeatureCase } from "../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../executable/cases/feature/playMotionFeatureCase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { humanBasePlay } from "./humanBasePlay";
import { playHumanOperand } from "./playHumanOperand";

/**
 * Play operations that carry the whole body, each after the plays that bring the body
 * to its entry.
 *
 * @param family The first word of every case's name.
 * @param location The declaration that owns the cases.
 * @param session Opens a separate declaration entry for each play.
 * @returns The ways to play and judge one operation.
 */
export function humanBaseFilm(
  family: string, location: IAutoMovieCompilerLocation | undefined, session: () => AutoMovieCompiler,
) {
  function stage(
    name: string,
    body: string,
    operation: humanBasePlay.Base,
    phases: humanBaseFilm.Phases,
    promises: readonly IMotionFeaturePromise[],
    { before = [], fitted, others = [], performer, ...more }: humanBaseFilm.IStage = {},
  ): IMotionFeatureCase {
    const track = [...before, humanBasePlay(operation, phases)].reduce(
      (chain, play, i) => chain.play({ ...play, location, id: i === before.length ? "act" : `before${i}` }),
      AutoMovieMotionHumanChain.subject("a", location),
    );
    return {
      name: `${family}-${name}-${body}`, location, promises,
      performers: [performer ?? { subject: "a", body }, ...others.map(({ performer: other }) => other)],
      ...more,
      ...(fitted === undefined ? {} : { fitted: (measure: IAutoMovieBodyMeasure) => ({ props: fitted(measure) }) }),
      composition: [
        track,
        ...others.map(({ performer: { subject }, plays }) => plays.reduce(
          (chain, play, i) => chain.play({ ...play, location, id: `other${i}` }),
          AutoMovieMotionHumanChain.subject(subject, location),
        )),
      ],
    };
  }
  type Stage = Parameters<typeof stage>;

  /** Play it twice and list every broken promise. */
  const carried = (...props: Stage): string[] => playHumanOperand.feature(stage(...props), session);

  /** Whether the compiler refuses it. */
  function refused(name: Stage[0], body: Stage[1], operation: Stage[2], phases: Stage[3], more?: Stage[5]): boolean {
    return !playMotionFeatureCase(session(), stage(name, body, operation, phases, [], more)).success;
  }

  /** The film of it, for what no promise reads. */
  function filmed(
    name: Stage[0], body: Stage[1], operation: Stage[2], phases: Stage[3], more?: Stage[5],
  ): IAutoMoviePerformanceReader {
    const prepared = playMotionFeatureCase(session(), stage(name, body, operation, phases, [], more));
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    return prepared.value;
  }
  return { carried, filmed, refused, stage };
}

export namespace humanBaseFilm {
  /** The clock of the operation, each phase an event of its own name. */
  export type Phases = readonly IAutoMovieMotionHumanPhases.IPhase<string>[];

  /** What the operation meets on its stage. */
  export interface IStage extends Partial<Pick<IMotionFeatureCase, "props" | "placement" | "performers">> {
    /** The plays that bring the body to its entry. */
    before?: readonly IAutoMovieMotionHumanPlay[];

    /** The performer, when they do not stand at the origin. */
    performer?: IMotionFeatureCase.IPerformer;

    /** Props of the performer's own size. */
    fitted?: (measure: IAutoMovieBodyMeasure) => readonly IAutoMovieMotionPerformance.IProp[];

    /** The others, each with what they do from the first second. */
    others?: readonly { performer: IMotionFeatureCase.IPerformer; plays: readonly IAutoMovieMotionHumanPlay[] }[];
  }
}
