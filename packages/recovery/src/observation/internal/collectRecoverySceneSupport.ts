import type {
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoverySceneCandidate,
  IAutoMovieRecoveryTrackLinkage,
} from "@automovie/interface";

/*
 * Collect each target's distinct existing-map support once per accepted
 * revision.
 */
export function collectRecoverySceneSupport(
  landmarks: readonly IAutoMovieRecoveryMapLandmark[],
  tracks: ReadonlyMap<number, IAutoMovieRecoveryTrackLinkage["tracks"][number]>,
  viewCount: number,
): IAutoMovieRecoverySceneCandidate[][] {
  const support: IAutoMovieRecoverySceneCandidate[][] = Array.from(
    { length: viewCount },
    (): IAutoMovieRecoverySceneCandidate[] => [],
  );
  for (let at: number = 0; at < landmarks.length; at++) {
    const track: IAutoMovieRecoveryTrackLinkage["tracks"][number] | undefined =
      tracks.get(landmarks[at]!.id);
    if (!track)
      throw new Error(
        "camera-scene: accepted point lacks global track identity",
      );
    for (const observation of track.observations)
      support[observation.viewIndex]!.push({ landmark: at, observation });
  }
  return support;
}
