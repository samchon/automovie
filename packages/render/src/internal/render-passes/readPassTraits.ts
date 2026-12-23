import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";

/**
 * What a pass states of its picture, each trait it leaves out by its default.
 *
 * A gap of the film shows its own colour in a picture that mixes shots and is
 * opaque. In a transparent picture, and in one of values, where a colour would
 * read as a value, it is black and transparent.
 */
export function readPassTraits(
  pass: Pick<IAutoMovieRenderPass, "traits" | "transparent">,
): IAutoMovieRenderPass.ISettledTraits {
  const {
    layers = "topmost",
    response = false,
    samples = false,
    overlay = false,
  }: IAutoMovieRenderPass.ITraits = pass.traits ?? {};
  return {
    layers,
    response,
    samples,
    overlay,
    filler: layers === "blend" && pass.transparent !== true,
  };
}
