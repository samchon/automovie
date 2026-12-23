/**
 * What a subject of an inspection is. Any name is a kind; those written out are
 * the ones a built scene uses. A kind carries no shot or delivery identity.
 */
export type AutoMovieRenderViewerSubjectKind =
  | "built-environment"
  | "building"
  | "storey"
  | "space"
  | "element"
  | "part"
  | "model"
  | "prototype"
  | "mesh"
  | "primitive"
  | "formation"
  | "slot"
  | "instance-set"
  | "instance"
  | (string & {});
