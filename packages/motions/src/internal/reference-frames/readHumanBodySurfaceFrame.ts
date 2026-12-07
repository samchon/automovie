import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/** Read a body region or socket and report an absent name. */
export function readHumanBodySurfaceFrame(
  body: IAutoMovieMotionHumanBody,
  site: string,
): IAutoMovieHumanoidSurfaces.IFrame {
  const found: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    (
      body.surfaces.regions as Partial<
        Record<string, IAutoMovieHumanoidSurfaces.IFrame>
      >
    )[site] ??
    (
      body.surfaces.sockets as Partial<
        Record<string, IAutoMovieHumanoidSurfaces.IFrame>
      >
    )[site];
  if (found === undefined)
    throw new Error(`The body has no region or socket ${site}`);
  return found;
}
