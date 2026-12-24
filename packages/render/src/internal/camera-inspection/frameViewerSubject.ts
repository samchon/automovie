import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import type { IAutoMovieRenderViewerSubjectPose } from "../../scene/skeletal/IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import type { IAutoMovieRenderViewerSubjectLens } from "../../scene/viewer/IAutoMovieRenderViewerSubjectLens";
import type { IBoxFit } from "./IBoxFit";
import { fitBoxView } from "./fitBoxView";
import { upOf } from "./upOf";
import { viewpointDirection } from "./viewpointDirection";

/**
 * Frame a world box from a viewpoint so that its corners fit the perspective
 * picture, multiplied by the viewpoint's margin.
 *
 * The box has a size, and `far` is the depth that is to stay drawn behind it.
 */
export function frameViewerSubject(
  bounds: IAutoMovieRenderViewerSubjectBounds,
  viewpoint: IAutoMovieRenderViewerViewpoint,
  lens: IAutoMovieRenderViewerSubjectLens,
  far: number,
): IAutoMovieRenderViewerSubjectPose {
  if (lens.fovDeg <= 0 || lens.fovDeg >= 180)
    throw new RangeError(
      `inspection lens field of view must be within (0, 180) degrees, not ${lens.fovDeg}`,
    );
  if (lens.aspect <= 0)
    throw new RangeError(
      `inspection lens aspect must be positive, not ${lens.aspect}`,
    );
  const center: IAutoMovieVector3 = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2,
  };
  const back: IAutoMovieVector3 = viewpointDirection(viewpoint);
  const up: IAutoMovieVector3 = upOf(viewpoint);
  const fit: IBoxFit = fitBoxView({
    halfExtent: {
      x: (bounds.max.x - bounds.min.x) / 2,
      y: (bounds.max.y - bounds.min.y) / 2,
      z: (bounds.max.z - bounds.min.z) / 2,
    },
    ...{ back, up, far },
    margin: viewpoint.distanceFactor,
    ...lens,
  });
  return {
    position: {
      x: center.x + back.x * fit.distance,
      y: center.y + back.y * fit.distance,
      z: center.z + back.z * fit.distance,
    },
    target: center,
    up,
    lens,
    near: fit.near,
    far: fit.far,
  };
}
