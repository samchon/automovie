import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

/** List the coordinates that a coupling binds, whether it binds now or not. What only tells when it binds is none of them. */
export function coordinatesOfTie(
  coupling: AutoMovieGeometryRigRoomOperations.RigCoupling,
): readonly number[] {
  switch (coupling.type) {
    case "loop":
      return [];
    case "latch":
      return [coupling.locked];
    case "sum":
      return AutoMovieGeometryRigRoomOperations.coordinatesOf(coupling);
    case "swing":
      return [coupling.follower, coupling.ball, coupling.ball + 1];
    case "rod":
    case "table":
      return [coupling.follower, coupling.leader];
  }
}
