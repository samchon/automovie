/**
 * The path the site is served under, with no trailing slash. GitHub Pages
 * serves the site at the root of `automovie.dev`, so the path is empty.
 * `next.config.ts` makes it Next's `basePath`, which `Link` and the router
 * prefix by themselves; a plain anchor that asks for a full navigation, and
 * a fetch of a file under `public/`, prefix it themselves from here.
 */
export const SITE_BASE: string = "";
