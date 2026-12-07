import type { MetaRecord } from "nextra";

/**
 * The guide's pages, for the person who makes a film with a coding agent, in
 * the order its sidebar lists them: what AutoMovie is and how to install it,
 * then the making of a film from the conversation to the video. The commands,
 * formats and APIs are in the reference, and the catalogues in the gallery,
 * each a tree of its own.
 */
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

  "-- appendix": { type: "separator", title: "Appendix" },
  reference: { title: "⇲ Reference", href: "/reference/" },
  // Static TypeDoc pages, not a route of this app: a full address, which
  // Next does not prefetch as a route.
  api: {
    title: "⇲ API documents",
    href: "https://samchon.github.io/automovie/api/",
  },
  examples: {
    title: "⇲ Example productions",
    href: "https://github.com/samchon/automovie-examples",
  },
};
export default meta;
