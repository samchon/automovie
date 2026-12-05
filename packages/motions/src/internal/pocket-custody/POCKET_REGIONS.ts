import type { AutoMovieHumanoidRegion } from "@automovie/interface";
import type { PocketSite } from "./PocketSite";

/**
 * The body region each site's opening lies on.
 */
export const POCKET_REGIONS: Readonly<Record<PocketSite, AutoMovieHumanoidRegion>> = {
  frontLeft: "pocketFrontLeft",
  frontRight: "pocketFrontRight",
  back: "seat",
  jacketLeft: "hipLeft",
  jacketRight: "hipRight",
  breastLeft: "chestLeft",
  breastRight: "chestRight",
};
