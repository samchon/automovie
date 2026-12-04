import { test_viewer_transport_viewer_transport as verify } from "../../../../../packages/viewer/src/transport/test_viewer_transport_viewer_transport.test";

/**
 * `AutoMovieViewerTransport` plays a review interval on a wall clock, placing
 * the picture at the latest whole frame the elapsed wall time reaches.
 *
 * Scenarios, over [0, 4] s at 10 fps with a manual wall clock:
 *
 * 1. A transport opens paused at 0 s over the whole interval; an empty range is
 *    refused.
 * 2. Playing, then 1.5 s of wall time places frame 1.5 s; at speed 0.5, 1.5 s of
 *    wall time reaches 0.75 s and places the frame at 0.7 s.
 * 3. Wall time past the interval end places the end and pauses.
 * 4. Seeking places a second and pauses; seeking outside is refused.
 * 5. An interval [1, 2] seeks to 1; playing from 2 restarts at 1.
 * 6. A freeze pauses and its release resumes play; an unsupported speed is
 *    refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines review playback from wall seconds to whole frames, seeking, interval restart and scoped pause/release.
 * @evidence contracts/development/testing.md#behavioral-verification Advances a manual wall clock through play speeds, end pause, seek, range update and freeze/release, and submits invalid inputs.
 * @evidence contracts/development/testing.md#independent-expectations At 10 fps, half of 1.5 s is 0.75 s and its latest whole frame is 0.7 s. Boundary selection, pause state and subsequent restart are observable independently.
 */
export function test_viewer_transport_viewer_transport(): Promise<void> {
  return verify();
}
