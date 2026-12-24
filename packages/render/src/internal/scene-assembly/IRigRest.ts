import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The links of a rig as a drawn model has them while nothing is asked of it. */
export interface IRigRest {
  /** Every link after the one that it hangs on. */
  readonly links: readonly IRigRest.ILink[];

  /** The same links in the frame of the model, as skins read them. */
  readonly bones: readonly IAutoMovieResolvedBone[];
}
export namespace IRigRest {
  /** One link at rest. */
  export interface ILink {
    readonly id: string;

    /** Id of the link that it hangs on, or `null` for the root. */
    readonly parent: string | null;

    /** Where it stands in the frame of that link, or of the model for the root. */
    readonly local: IAutoMovieRigidTransform;
  }
}
