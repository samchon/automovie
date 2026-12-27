import type { IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { UNSTATED } from "../../statement/UNSTATED";
import { STAGE_START } from "../staging/STAGE_START";

const START = { id: "act", from: STAGE_START } as const;

/** What any body does with any garment, stated by the frames of both alone. */
export const MATRIX_MOTIONS = {
  brings: ({ end, site }) => AutoMovieMotionReach.bring({ ...START, end, target: site, arrives: 1, stance: UNSTATED }),
  holds: ({ end, site }) => AutoMovieMotionContact.hold({ ...START, a: end, b: site, arrives: 1, lasts: 0.5, stance: UNSTATED }),
  putsOn: ({ limb, site }) => AutoMovieMotionReach.bring({ ...START, end: site, target: limb, arrives: 1, stays: null, stance: UNSTATED }),
  pointsAt: ({ end, site }) => AutoMovieMotionReach.look({ ...START, frame: end, axis: { x: 0, y: 1, z: 0 }, toward: site, within: 5, arrives: 1, lasts: 0.5 }),
} as const satisfies Readonly<Record<string, (frames: IFrames) => IAutoMovieStagingGroup>>;

interface IFrames {
  /** By which the body takes hold. */
  readonly end: IAutoMovieFrameReference;

  /** By which the garment is taken. */
  readonly site: IAutoMovieFrameReference;

  /** What the garment goes round. */
  readonly limb: IAutoMovieFrameReference;
}
