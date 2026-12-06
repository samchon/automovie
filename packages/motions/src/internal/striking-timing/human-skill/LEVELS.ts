import type { IAutoMovieProficiency } from "@automovie/interface";

/**
 * The named levels' values: the scale is Fitts and Posner's (1967, Human
 * Performance) three stages of skill learning, cognitive, associative and
 * autonomous, laid end to end. A novice begins the cognitive stage (0), an
 * amateur has reached the associative stage, a trained performer the
 * autonomous one, and an elite performer has completed it (1). The stages are
 * ordinal: no study measures their spans on one scale (practice hours do not,
 * since the best and the good violinists of Ericsson, Krampe and Tesch-Römer
 * 1993 did not differ in accumulated practice on Macnamara and Maitra's 2019
 * replication), so each stage takes an equal third and the two inner levels
 * sit at its boundaries.
 */
export const LEVELS: Readonly<Record<IAutoMovieProficiency.Level, number>> = {
  novice: 0,
  amateur: 1 / 3,
  trained: 2 / 3,
  elite: 1,
};
