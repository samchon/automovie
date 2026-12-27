import type {
  AutoMovieExportFeature,
  IAutoMovieExportOutcome,
  IAutoMovieModel,
  IAutoMovieModelOutput,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";

/**
 * List what a motion does to the picture of one body and no channel of a file can hold: numbers
 * of its materials and lights, contents that pour, loose parts, dents, waves and the matter that
 * lies over it. Each stays in the file as the model has it at rest.
 *
 * @param source Address of the model in the delivery.
 * @param number Number of the body in the motion.
 */
export function listStagedLosses(
  source: AutoMovieRenderExport.IStaged["source"],
  { outputs = [], parts }: Pick<IAutoMovieModel, "outputs" | "parts">,
  motion: IAutoMovieStagedMotion,
  number: number,
): readonly IAutoMovieExportOutcome[] {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const { rig } = body;
  const losses: Map<string, IAutoMovieExportOutcome> = new Map();
  for (const { channel, to } of outputs) {
    if (!moves(channel)) continue;
    const loss: ReturnType<typeof lossOf> = lossOf(to);
    if (loss) lose(...loss);
  }
  for (const { id, type } of rig.rig.loose ?? [])
    if (type !== "joints")
      lose("animation", ["part", id], "The points of a loose part move one by one.");
  const pressed: ReadonlySet<string> = new Set(
    (rig.rig.materials ?? []).flatMap(
      ({ id, pressed: gives }): readonly string[] => gives ? [id] : [],
    ),
  );
  const shown: ReadonlySet<string> = new Set(parts.map(({ id }): string => id));
  for (const { solids } of rig.rig.links)
    for (const { id, material } of solids)
      if (material !== undefined && pressed.has(material) && shown.has(id))
        lose("animation", ["part", id, "dents"], "The dents of the other bodies change the form of the surface.");
  for (const { body: bearer, link } of motion.surfaces ?? [])
    if (bearer === number)
      lose("animation", ["joint", rig.links[link]!.id, "waves"], "The waves of a fluid change the form of its surface.");
  for (const { body: bearer, id } of motion.layers ?? [])
    if (bearer === number)
      lose("geometry", ["layer", id], "The matter that lies over the body is drawn from the motion alone.");
  return [...losses.values()];

  /** Whether the motion gives a channel another value than 0 at any time. */
  function moves(channel: string): boolean {
    const at: number = rig.coordinates.findIndex(
      ({ motion: kind, of }): boolean => kind === "channel" && of === channel,
    );
    if (at >= 0) return body.coordinates[at]! >= 0 || body.still[at] !== 0;
    return (rig.whole?.coordinates ?? []).some(
      ({ motion: kind, of }): boolean => kind === "channel" && of === channel,
    );
  }

  function lose(
    feature: AutoMovieExportFeature,
    path: readonly string[],
    reason: string,
  ): void {
    losses.set(JSON.stringify(path), {
      source: [...source, ...path],
      feature,
      status: "unsupported",
      destination: null,
      evidence: [{ type: "unknown", metric: null, reason }],
    });
  }
}

/** What of the picture an output changes that the file keeps at rest, or `null` where the file has a channel for it. */
function lossOf(
  to: IAutoMovieModelOutput["to"],
): readonly [AutoMovieExportFeature, readonly string[], string] | null {
  switch (to.type) {
    case "morph":
    case "scale":
      return null;
    case "material":
      return [
        "material",
        ["material", to.material, to.property],
        "The number of the material changes with the motion.",
      ];
    case "light":
      return [
        "light",
        ["light", to.light, to.property],
        "The number of the light changes with the motion.",
      ];
    case "fill":
    case "stream":
      return [
        "animation",
        ["part", to.part, to.type],
        "The contents change their form with the motion.",
      ];
  }
}
