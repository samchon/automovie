import type { IAutoMovieControlRecord } from "@automovie/interface";

import type { IControlChannelReport } from "./IControlChannelReport";
import type { IControlChannelWriter } from "./IControlChannelWriter";
import type { IControlChannelWriterProps } from "./IControlChannelWriterProps";

/**
 * Open the control channels of a render: one empty frame list per admitted
 * pass, and no report until its first frame gives one.
 */
export function createControlChannelWriter(
  props: IControlChannelWriterProps,
): IControlChannelWriter {
  return {
    ...props,
    frames: props.passes.map((): IAutoMovieControlRecord.IFrame[] => []),
    reports: props.passes.map(
      (): IControlChannelReport => ({
        mask: undefined,
        maskColors: new Map(),
        landmarkSet: undefined,
        undrawn: new Set(),
      }),
    ),
  };
}
