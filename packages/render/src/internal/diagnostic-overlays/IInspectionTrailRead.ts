import type {
  IAutoMovieInspectionTrail,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { ITrailChannelRead } from "./ITrailChannelRead";
import type { ITrailSupport } from "./ITrailSupport";

/** The result owns numeric evidence and borrows the current support identity. */
export interface IInspectionTrailRead {
  /** The clock and the picture of the sample. */
  sample: IAutoMovieInspectionTrail.ISample;

  /** One reading per channel of the path, in the channels' order. */
  channels: readonly ITrailChannelRead[];

  /** What the object does while one trail lasts, as its source says. */
  segment: string | undefined;

  /** The object the socket rests on, whose change ends a trail. */
  supportFrame: THREE.Object3D | undefined;

  /** Where the socket rests on it, measured only for a declared handoff. */
  support?: ITrailSupport;

  /** Where it was declared to rest, in the support's own metres. */
  supportAnchor?: IAutoMovieVector3;

  /** The declared handoff between two nodes of one role. */
  compatibleRemount?: IAutoMovieRenderMotionTrailSource.ICompatibleRemount;
}
