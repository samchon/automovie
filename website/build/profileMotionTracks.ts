import { FILM_FPS, SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import { AutoMovieMotionHumanPerformance, AutoMovieMotionTracks } from "@automovie/motions";
import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { admitted, origin, type IProfileEntityPlan } from "./profile-entities/plan";

/** Bake a moving actor once and read the indexed archive at every film frame. */
export function profileMotionTracks(): IProfileEntityPlan {
  const { act, person, to } = SceneBuild;
  const seed: string = "archive-walk";
  const performance = admitted(AutoMovieMotionHumanPerformance.prepare({
    seed,
    performers: [{
      subject: "actor",
      body: PlaygroundBodies.get("m1").body,
      at: origin.position,
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: admitted(PlaygroundChain.build({
      version: 3,
      seed,
      performers: [person("actor", "m1", 0, 0, 0, [act("walk", { to: to(0, 1.5) })])],
      mutuals: [],
    })),
  }));
  const duration: number = performance.end;
  const times: number[] = Array.from(
    { length: AutoMovieRenderFrameGrid.last(duration, FILM_FPS) + 1 },
    (_, frame) => AutoMovieRenderFrameGrid.time(frame, duration, FILM_FPS),
  );
  const archive = AutoMovieMotionTracks.bake({
    source: { performance, paths: { actor: "cast/actor" }, start: 0, end: duration },
    times,
    props: [],
  });
  const playback = AutoMovieMotionTracks.hydrate(archive);
  return { duration, read: (time: number) => playback.time(time) };
}
