import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { relayFramePlaces } from "./relayFramePlaces";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Place a frame at the origin (and linear velocity) of `place` with the
 * attitude (and angular velocity) of `attitude`, handing the full load share
 * to `place`.
 */
export function placeAlignedFrame(
  place: Rule.IFramePlace,
  attitude: Rule.IFramePlace,
): Rule.IRuledFrame {
  const value: Rule.IFramePlace = relayFramePlaces(
    {
      position: place.at.position,
      rotation: attitude.at.rotation,
    },
    [
      {
        of: place,
        rule: ({ linear }) => ({ linear, angular: ZERO }),
      },
      {
        of: attitude,
        rule: ({ angular }) => ({ linear: ZERO, angular }),
      },
    ],
  );
  return { value, shares: [1, 0], doubt: null };
}
