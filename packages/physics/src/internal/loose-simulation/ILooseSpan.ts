import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSearch } from "./ILooseSearch";
import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseWeave } from "./ILooseWeave";

/** What holds between two known seconds. */
export interface ILooseSpan {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** The unknowns with the holds that act, without any touch. */
  readonly system: ILooseSystem;

  /**
   * The unknowns when these things push each other too. The same list asked twice in a row
   * gives the same system, and its order depends on the list alone.
   */
  readonly arrange: (couplings: readonly ILooseCoupling[]) => ILooseSystem;

  /** End the live numeric solves of this span. */
  readonly release?: () => void;

  /** Every point and piece of a cord with every solid that it may meet. */
  readonly pairs: readonly ILoosePair[];

  /** Every solid of a rigid body with every solid that it may meet. */
  readonly meets: readonly ILooseMeet[];

  /** How cords meet each other and themselves. */
  readonly weave: ILooseWeave;

  /** What holds for sheets and volumes, or `null` without any. */
  readonly meshes: ILooseMeshSpan | null;

  /** Forces beside weight on each rigid body, without the ties that parted. */
  readonly outside: readonly (AutoMoviePhysicsInfluencePreparing.IReader | null)[];

  /** Pushes of the first second, which its first step takes in, with the rigid body of each. */
  readonly pushes: readonly { readonly rigid: number; readonly push: AutoMoviePhysicsInfluencePreparing.IPush }[];

  /** Rest places of all points at a second. */
  readonly base: (second: number) => Float64Array;

  /** Lengths of the pieces at a later second when a part gets another rest shape, else `null`. */
  readonly shape: ((
    from: number,
    second: number,
    lengths: Float64Array,
  ) => Float64Array) | null;

  /** Persistent refittable solid AABB tree reused by `listNearPairs` across substeps. */
  readonly solidTreeCache?: { tree: IBoxTree | null };

  /** What was found of the solids that lie on each other. The steps of the span follow it and bring it up to date. */
  readonly searched?: Map<ILooseMeet, ILooseSearch>;
}
