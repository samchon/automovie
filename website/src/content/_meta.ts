import type { MetaRecord } from "nextra";

/** The theme options of a page that lays itself out across the whole window. */
const APPLICATION: {
  copyPage: false;
  layout: "full";
  footer: boolean;
  sidebar: false;
  toc: false;
  breadcrumb: false;
  pagination: false;
  timestamp: false;
} = {
  copyPage: false,
  layout: "full",
  footer: true,
  sidebar: false,
  toc: false,
  breadcrumb: false,
  pagination: false,
  timestamp: false,
};

/**
 * The site's top-level pages, in the order the navigation bar lists them. The
 * logo links to the landing page. The bar lists the guide, archetypes and
 * motions. Former addresses stay as hidden pages that forward.
 */
const meta: MetaRecord = {
  index: {
    title: "AutoMovie",
    type: "page",
    display: "hidden",
    theme: APPLICATION,
  },
  docs: {
    title: "Docs",
    type: "page",
  },
  archetypes: {
    title: "Archetypes",
    type: "page",
    theme: APPLICATION,
  },
  motions: {
    title: "Motions",
    type: "page",
    theme: APPLICATION,
  },
  objects: {
    title: "Archetypes",
    type: "page",
    display: "hidden",
    theme: APPLICATION,
  },
  human: {
    title: "AutoMovie",
    type: "page",
    display: "hidden",
    theme: APPLICATION,
  },
};
export default meta;
