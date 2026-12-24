import { FILM_FPS } from "@automovie/gallery";

import { ProfileEntityRefusal, type IProfileEntityPlan } from "./profileEntityFixtures";
import { serveProfile } from "./profileServe";

// The runner is checked on work nobody published: half a second that is read, and an entry that is refused.
serveProfile([
  {
    id: "invented:still",
    motions: ["still"],
    fps: FILM_FPS,
    composition: null,
    prepare: (): IProfileEntityPlan => ({ duration: 0.5, read: (seconds: number): number => seconds }),
  },
  {
    id: "invented:whirl",
    motions: ["whirl"],
    fps: FILM_FPS,
    composition: null,
    prepare: (): IProfileEntityPlan => {
      throw new ProfileEntityRefusal([{
        domain: "motion", kind: "base", severity: "error",
        path: "$.performers[0].actions[0]", axis: "$.performers[0].actions[0]",
        performer: "invented", act: "whirl", instance: 1, value: "standing", feasible: null,
        expected: "an entry in the air", reason: "The whirl starts on the ground.", fix: "Jump first.",
      }]);
    },
  },
]);
