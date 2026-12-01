import { AutoMovieEngineRigidTransform } from "@automovie/engine";

/*
 * Rigid frames of position and rotation, composed and taken relative: a prop
 * kept in a bone's frame while it rides the bone, a hand kept in the chest's
 * frame while the trunk carries it, a stuck arrow kept in the frame of what it
 * struck. The algebra is the engine's (`AutoMovieEngineRigidTransform`); a law
 * reads it there, and these names remain for the performance's own callers.
 */
export namespace HumanPropFrame {
  export const compose: typeof AutoMovieEngineRigidTransform.compose =
    AutoMovieEngineRigidTransform.compose;
  export const relative: typeof AutoMovieEngineRigidTransform.relative =
    AutoMovieEngineRigidTransform.relative;
  export const parent: typeof AutoMovieEngineRigidTransform.parent =
    AutoMovieEngineRigidTransform.parent;
  export const bone: typeof AutoMovieEngineRigidTransform.bone =
    AutoMovieEngineRigidTransform.bone;
}
