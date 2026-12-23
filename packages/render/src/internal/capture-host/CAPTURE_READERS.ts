import type { ICaptureReader } from "./ICaptureReader";

/**
 * The readers a capture request can name with `reader`.
 *
 * The first is taken when none is named. It has the tightest limits, so its
 * sheets reach every other reader whole as well. A reader that is not listed
 * states its limits by `longest`, `pixels` and `smallest`.
 *
 * A vision model counts visual tokens of 28 by 28 pixels, an incomplete one at
 * an edge in full; 750 pixels per token leave room for those edges.
 */
export const CAPTURE_READERS: Readonly<Record<string, ICaptureReader>> = {
  model: {
    longest: 1568,
    pixels: 1568 * 750,
    smallest: 200,
    source:
      "https://platform.claude.com/docs/en/build-with-claude/vision, standard resolution",
    read: "2026-12-24",
  },
  "model-high": {
    longest: 2576,
    pixels: 4784 * 750,
    smallest: 200,
    source:
      "https://platform.claude.com/docs/en/build-with-claude/vision, high resolution",
    read: "2026-12-24",
  },
  screen: {
    longest: 3840,
    pixels: 3840 * 2160,
    smallest: 200,
    source: "A person at a display of 3840 by 2160 pixels",
    read: "2026-12-24",
  },
};
