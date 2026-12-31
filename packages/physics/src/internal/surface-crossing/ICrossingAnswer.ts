import type { ICrossingDepth } from "./ICrossingDepth";

/** What is known of one pair. */
export type ICrossingAnswer =
  /** No place lies deeper than the tolerance. */
  | { readonly type: "clear" }
  /** A place lies deeper, and as deep is admitted. */
  | ({ readonly type: "admitted" } & ICrossingDepth)
  /** A place lies deeper than is admitted. */
  | ({
      readonly type: "beyond";

      /** Metres of the line along which the surfaces cross. */
      readonly line: number;
    } & ICrossingDepth)
  /** A place lies so near to the limit that the error decides, or places overflow. */
  | { readonly type: "open" };
