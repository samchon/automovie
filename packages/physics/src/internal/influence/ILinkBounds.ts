import type { IFrameBound } from "./IFrameBound";

/** Give the bound of a link of a body over the time that is asked. */
export type ILinkBounds = (body: number, link: number) => IFrameBound;
