import type {
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanBindPartnerLink,
  IAutoMovieMotionPropWear,
  IAutoMovieMotionPropWearLink,
} from "@automovie/interface";

/*
 * The tagged links of a binding. Untagged links predate the tag; the types
 * give each saved form the other end as `never`, so its own end field tells
 * them apart.
 */
export namespace admitHumanBinding {
  /*
   * The tagged link of a partner binding, read before the receiving bone is
   * written.
   */
  export function partner(
    link: IAutoMovieMotionHumanBindPartner.ILink,
  ): IAutoMovieMotionHumanBindPartnerLink {
    if (link.type !== undefined) return link;
    return link.region === undefined
      ? { ...link, type: "target" }
      : { ...link, type: "region" };
  }

  /*
   * The tagged link of a worn binding, which registered laws and older plans
   * can supply directly.
   */
  export function wear(
    link: IAutoMovieMotionPropWear.ILink,
  ): IAutoMovieMotionPropWearLink {
    if (link.type !== undefined) return link;
    return link.bone === undefined
      ? { ...link, type: "target" }
      : { ...link, type: "bone" };
  }
}
