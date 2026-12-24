import type { AutoMovieHumanSide } from "@automovie/interface";

import type { PERSON_PARTS } from "./PERSON_PARTS";

/**
 * A body that a builder moves: its id, or its id with the names that its own rig has for the parts
 * of a person.
 *
 * So a robot or an ape walks, sits and takes hold with its own ids. A part that is not named has the
 * name of the list.
 */
export type IAutoMovieMotionBody = string | IAutoMovieMotionBody.INamed;
export namespace IAutoMovieMotionBody {
  /** The parts by the names that a person has for them. */
  export type Part =
    | (typeof PERSON_PARTS.middle)[number]
    | `${AutoMovieHumanSide}${(typeof PERSON_PARTS.sided)[number]}`
    | `${AutoMovieHumanSide}Thumb${(typeof PERSON_PARTS.thumb)[number]}`
    | `${AutoMovieHumanSide}${(typeof PERSON_PARTS.digits)[number]}${(typeof PERSON_PARTS.segments)[number]}`;

  /** A body with other names. */
  export interface INamed {
    readonly id: string;

    /** The links, joints and sites that take the place of those of a person. */
    readonly names: Readonly<Partial<Record<Part, string>>>;
  }
}
