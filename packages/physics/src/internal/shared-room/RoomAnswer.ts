import type { IRoomPlace } from "./IRoomPlace";

/** What a search tells of the common room of two bodies. */
export type RoomAnswer =
  | { readonly type: "none" | "open" | "budget" }
  | { readonly type: "beyond" | "admitted"; readonly place: IRoomPlace };
