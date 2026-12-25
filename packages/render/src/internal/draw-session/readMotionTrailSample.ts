import * as THREE from "three";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import type { IInspectionTrailRead } from "../diagnostic-overlays/IInspectionTrailRead";
import type { ITrailChannelRead } from "../diagnostic-overlays/ITrailChannelRead";
import type { ITrailSupport } from "../diagnostic-overlays/ITrailSupport";
import type { IReadMotionTrailSampleSubject } from "./IReadMotionTrailSampleSubject";
import { listSupportChannels } from "./listSupportChannels";
import { observeSupport } from "./observeSupport";
import { pointOf } from "./pointOf";
import { projectDrawPoint } from "./projectDrawPoint";
import { readTrailChannel } from "./readTrailChannel";
import { selectTrailChannels } from "./selectTrailChannels";

/**
 * Read the selected native node and its channels without another pose solve. A
 * bound support is measured in the same pose and adds its own channels.
 */
export function readMotionTrailSample(
  subject: IReadMotionTrailSampleSubject,
  query: IAutoMovieRenderMotionTrailSource.ISample,
  origin: THREE.Vector3,
  channels: readonly IAutoMovieRenderTrailChannel[],
  continuity: IAutoMovieRenderMotionTrailSource.IContinuity | undefined,
): IInspectionTrailRead {
  const binding = continuity?.support;
  const compatibleRemount = continuity?.compatibleRemount;
  const support: ITrailSupport | undefined =
    binding === undefined ? undefined : observeSupport(subject.scene, binding);
  // An owner's channel goes before a support's of the same id.
  const read: readonly IAutoMovieRenderTrailChannel[] =
    support === undefined
      ? channels
      : selectTrailChannels(
          subject.scene,
          [...channels, ...listSupportChannels(query.path, support)],
          query.path,
        );
  return {
    sample: {
      time: query.time,
      entry: query.entry,
      projection: projectDrawPoint(subject.camera, origin),
    },
    channels: read.map(
      (channel: IAutoMovieRenderTrailChannel): ITrailChannelRead =>
        readTrailChannel(channel, query),
    ),
    segment: continuity?.segment,
    supportFrame: binding?.support,
    ...(compatibleRemount === undefined || compatibleRemount.role.trim() === ""
      ? {}
      : {
          compatibleRemount,
          ...(binding === undefined || support === undefined
            ? {}
            : { support, supportAnchor: pointOf(binding.anchor) }),
        }),
  };
}
