import type { MetaRecord } from "nextra";

/** Filmmaking guides and the SDK reference share the same sidebar. */
const meta: MetaRecord = {
  index: "Introduction",
  setup: "Setup",
  "how-it-works": "How AutoMovie works",

  "-- making": { type: "separator", title: "Making a film" },
  "first-film": "Your first film",
  screenplay: "The screenplay",
  film: "The film",
  video: "The video",
  faq: "FAQ",

  "-- development": { type: "separator", title: "Development" },
  sdk: "SDK and packages",
};
export default meta;
