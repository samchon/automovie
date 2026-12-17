import type { RestInstant } from "./RestInstant";

export type RestLayerPhase = Exclude<RestInstant, "start" | "end">;
