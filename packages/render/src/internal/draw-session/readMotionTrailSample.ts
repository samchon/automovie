import * as THREE from "three";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import type { IInspectionTrailRead } from "../diagnostic-overlays/IInspectionTrailRead";
import type { ITrailChannelRead } from "../diagnostic-overlays/ITrailChannelRead";
import type { IReadMotionTrailSampleSubject } from "./IReadMotionTrailSampleSubject";
import { observeSupport } from "./observeSupport";
import { pointOf } from "./pointOf";
import { projectDrawPoint } from "./projectDrawPoint";
import { readTrailChannel } from "./readTrailChannel";

/** Read the selected native node and its channels without another pose solve. */
export function readMotionTrailSample(
  subject: IReadMotionTrailSampleSubject,
  query: IAutoMovieRenderMotionTrailSource.ISample,
  origin: THREE.Vector3,
  channels: readonly IAutoMovieRenderTrailChannel[],
  continuity: IAutoMovieRenderMotionTrailSource.IContinuity | undefined,
): IInspectionTrailRead {
  const binding = continuity?.support;
  const compatibleRemount = continuity?.compatibleRemount;
  return {
    sample: {
      time: query.time,
      entry: query.entry,
      projection: projectDrawPoint(subject.camera, origin),
    },
    channels: channels.map(
      (channel: IAutoMovieRenderTrailChannel): ITrailChannelRead =>
        readTrailChannel(channel, query),
    ),
    segment: continuity?.segment,
    supportFrame: binding?.support,
    ...(compatibleRemount === undefined || compatibleRemount.role.trim() === ""
      ? {}
      : {
          compatibleRemount,
          ...(binding === undefined
            ? {}
            : {
                support: observeSupport(subject.scene, binding),
                supportAnchor: pointOf(binding.anchor),
              }),
        }),
  };
}
