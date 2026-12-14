import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IAimed } from "./IAimed";
import type { ISide } from "./ISide";
import type { ISupportContactForm } from "./ISupportContactForm";

/**
 * A hand's form.
 */
export function prepareHand(
  body: IAutoMovieMotionHumanBody,
  side: ISide,
  c: IAutoMovieMotionHumanSupport.IContact,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  // A palm-to-palm clasp fixes the exposed palm surface on both bodies.
  const clasp: boolean =
    c.target !== "on" &&
    c.target?.kind === "person" &&
    (c.target.region === "palmLeft" || c.target.region === "palmRight");
  const surface: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side.hand === "leftHand" ? "left" : "right",
    c.kind === "grip" && !clasp ? "grip" : "palm",
    c.kind === "bear" && c.target !== "on" && c.target?.kind === "prop" ? "flat" : "relaxed",
  )();
  const bears: boolean = normals && c.kind === "bear";
  return ({ point, floor, axes }) => ({
    target: {
      bone: side.hand,
      ...(floor ? {} : { point: surface.point }),
      goal: point,
      axes,
      ...(bears
        ? { normal: { local: surface.normal, world: { x: 0, y: -1, z: 0 } } }
        : {}),
      // A grip that states its turn holds the hand at it.
      ...(c.kind === "grip" && c.rotation !== undefined
        ? { rotation: c.rotation }
        : {}),
    },
    ...(floor ? { bearing: side.handBearing } : {}),
  });
}
