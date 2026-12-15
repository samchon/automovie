import { FILM_FPS, type IPlaygroundComposition } from "@automovie/gallery";

import { MotionUsage } from "../src/motions/MotionUsage";
import { serveProfile } from "./profileServe";

// A shift that starts standing has no seat to leave, so its preparation refuses the base.
const { objects: _chair, ...seated }: IPlaygroundComposition = MotionUsage.trial("shift")!.composition;
const standing: IPlaygroundComposition = {
  ...seated,
  performers: seated.performers.map((performer: IPlaygroundComposition.IPerformer): IPlaygroundComposition.IPerformer => ({
    ...performer,
    actions: performer.actions.filter((action: IPlaygroundComposition.IAction): boolean => action.name !== "seatedTransitionsSit"),
  })),
};
serveProfile([{ id: "trial:standing-shift", motions: ["shift"], fps: FILM_FPS, composition: standing }]);
