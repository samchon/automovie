import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { resolveInspectionView } from "./resolveInspectionView";

/**
 * Turn an inspection view into the camera that draws it and the record that
 * repeats it, for a picture of `width` by `height` pixels at film second
 * `seconds`.
 *
 * | View                                  | Camera                                                                                                                                                                                                      |
 * | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
 * | `film`                                | The subject's own `camera`, returned unchanged                                                                                                                                                              |
 * | Fixed                                 | A perspective camera at the position looking at the target, with the subject camera's field of view and clips, rolled to the view's up when it states one                                                   |
 * | Fixed with a scale                    | An orthographic camera at the position looking at the target, the picture's height spanning the scale times its pixels, with its stated clips, or those of a fitted orthographic view                                                       |
 * | A name the subject's `views` holds    | A perspective camera where that view places it at `seconds`, with the subject camera's field of view and clips                                                                                              |
 * | A named viewpoint                     | A perspective camera from the viewpoint's direction fitted to `bounds` by `frameViewerSubject`, with the subject camera's field of view                                                                     |
 * | A named viewpoint with `orthographic` | An orthographic camera from the same direction whose frame holds every corner of `bounds`, by the same margin                                                                                               |
 *
 * A view that takes the subject camera's field of view takes its height in
 * metres when that camera is parallel, and is then drawn in parallel too, with
 * the clips of a fixed view with a scale.
 *
 * `bounds` is what the view frames: the host measures it on what is drawn, or
 * on the focus the view names through the inspection handle's `bounds`. A
 * subject's view wins a name over a named viewpoint, because the subject
 * knows its own staging. A vertical named view takes the up direction its
 * viewpoint documents, `-Z` from the top and `+Z` from the bottom; every
 * other view takes `+Y`. The record's `metresPerPixel` is the orthographic
 * frame's height over `height`. A box that is one point is framed with the
 * neighbourhood the subject's camera shows around it.
 *
 * `@follow` changes only which seconds a host measures `bounds` over, the
 * drawn second alone, so it resolves as the fit it modifies. A fixed camera
 * with a scale repeats a fitted orthographic view exactly, because both take
 * their clips from the eye's distance to the target.
 *
 * It throws for a size that is not positive, an unknown name with the
 * accepted names listed, a subject view asked to be orthographic, followed or
 * focused, and a fitted view without bounds, which means nothing is drawn to
 * frame. The record includes exact projection identity when its active
 * matrices are invertible.
 *
 * ```ts
 * const { camera, record } = AutoMovieRenderInspectionCamera.resolveView(
 *   {
 *     view: parseInspectionView("front@ortho"),
 *     text: "front@ortho",
 *     bounds: inspection.bounds(),
 *     camera: production.camera,
 *     views: production.views,
 *     seconds,
 *     width: 960,
 *     height: 540,
 *   },
 * );
 * ```
 */
export function resolveInspectionCameraView(
  props: AutoMovieRenderInspectionCamera.IResolveViewProps,
): AutoMovieRenderInspectionCamera.IResolveViewResult {
  return resolveInspectionView(props, {});
}
