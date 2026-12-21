import { FILM_FPS, type IPlaygroundComposition } from "@automovie/gallery";

import { MotionUsage } from "../src/motions/MotionUsage";
import { serveProfile } from "./profileServe";

// A shift that starts standing has no seat to leave, so its preparation refuses the base.
const { objects: seats, ...seated }: IPlaygroundComposition = MotionUsage.trial("shift")!.composition;
const standing: IPlaygroundComposition = {
  ...seated,
  performers: seated.performers.map((performer) => {
    const actions = performer.actions.filter(({ params }) => {
      const seat = params.seat;
      return typeof seat !== "object" || seat === null || !("$seat" in seat) ||
        !seats?.some(({ subject }) => subject === seat.$seat);
    });
    if (actions.length !== performer.actions.length - 1)
      throw new Error("The standing control must remove exactly one seated entry.");
    return { ...performer, actions };
  }),
};
serveProfile([{ id: "trial:standing-shift", motions: ["shift"], fps: FILM_FPS, composition: standing }]);
