import type { IAutoMovieRecoveryError } from "../internal/contracts";

import type { IPhotoPartFit } from "./IPhotoPartFit";

/** Where the values of a parameter document came from, bound to that document. */
export interface IPhotoFitEvidence {
  /** Measured scale, assumed known length or no usable scale. */
  scale: "measured" | "assumed" | null;

  /** Measured fields, then omitted ones. */
  fields: IPhotoFitEvidence.IField[];

  /** Save separately from the parameters. Contains no picture, marks, pose or pixel scale. */
  document: string;

  /** Fields of an earlier form that the present parameters no longer have. */
  findings?: IAutoMovieRecoveryError.IAdmission[];
}

export namespace IPhotoFitEvidence {
  export interface IField {
    /** Path in the parameters. */
    field: string;

    /** `projection`, `corrected` or the reason of an omission. */
    source: string;

    /** Paths whose values the field was derived from, such as an assumed length. */
    dependsOn: string[];
  }

  /** The parameters that the paths lead into and the identity of their document. */
  export interface ISubject {
    readonly parameters: unknown;
    readonly identity: string;
  }

  /** A fit and the parameters it left. */
  export interface IFit {
    readonly fit: IPhotoPartFit;
    readonly parameters: unknown;
  }
}
