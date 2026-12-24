/** Rate of the display that playback has to keep up with. */
const DISPLAY_RATE: number = 60;

/** Share of a frame left to the checks; the rest poses and draws the picture. */
const INSPECTION_SHARE: number = 1 / 4;

/** Time one inspection of the interactive viewer may take. */
export const VIEWER_INSPECTION_MILLISECONDS: number =
  (1000 / DISPLAY_RATE) * INSPECTION_SHARE;
