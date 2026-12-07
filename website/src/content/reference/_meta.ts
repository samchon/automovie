import type { MetaRecord } from "nextra";

/**
 * The reference's pages, for a developer or a coding agent that writes against
 * the packages, in the order its sidebar lists them: the pages, then the API
 * documents and the example productions. The catalogues of what a film is
 * composed from are in the gallery, a tree of its own.
 */
const meta: MetaRecord = {
  index: "Overview",
  packages: "Packages",
  cli: "CLI",
  evidence: "Evidence configuration",
  motion: "Motion API",

  "-- appendix": { type: "separator", title: "Appendix" },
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
