import type {
  IAutoMovieDeliveryFormat,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import { DELIVERY_FORMATS } from "./DELIVERY_FORMATS";

/** The delivery format of a render: its own, or the H.264 film its fields state. */
export function readDeliveryFormat(
  spec: IAutoMovieRenderSpec,
): IAutoMovieDeliveryFormat {
  const film: IAutoMovieDeliveryFormat = DELIVERY_FORMATS.h264;
  return (
    spec.delivery ?? {
      ...film,
      video: {
        ...film.video,
        pixelFormat: spec.pixelFormat,
        rate: { type: "quality", crf: spec.crf },
      },
    }
  );
}
