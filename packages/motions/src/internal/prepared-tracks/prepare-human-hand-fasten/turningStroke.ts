import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import type { IHumanTurningButton as IPrepareHumanHandTurningButtonHumanTurningButton } from "../../fastening/prepare-human-hand-turning-button/IHumanTurningButton";
import type { IHumanFastenGeometry as IPrepareHumanFastenGeometryHumanFastenGeometry } from "../../fastening/prepare-human-fasten-geometry/IHumanFastenGeometry";

/** The common pinch geometry at the beginning of a turning stroke. */
export function turningStroke(turning: IPrepareHumanHandTurningButtonHumanTurningButton): IPrepareHumanFastenGeometryHumanFastenGeometry {
  return {
    subject: turning.subject,
    articulation: turning.slider,
    from: turning.from,
    to: turning.to,
    thumb: turning.first.position,
    index: AutoMovieEngineRigidTransform.preparePoint(turning.first)(
      turning.indexLocal,
    ),
    delta: AutoMovieEngineVector3.subtract(
      turning.last.position,
      turning.first.position,
    ),
    forward: AutoMovieEngineRigidTransform.prepareDirection(turning.first)({
      x: 1,
      y: 0,
      z: 0,
    }),
    thumbSite: turning.thumb.site,
    indexSite: turning.index.site,
  };
}
