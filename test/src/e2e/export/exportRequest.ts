import type { IAutoMovieExportModel } from "@automovie/interface";

/** The same authored module is loaded by the CLI and both SDK hosts. */
export const exportRequest: IAutoMovieExportModel = {
  type: "model",
  model: "tile",
  revision: "immutable-tile",
  evaluation: { type: "rest" },
  target: {
    format: "glb",
    recipient: "glTF 2.0",
    influences: 4,
    extensions: [],
  },
  limits: { captureBytes: 4096, outputBytes: 65536, samples: 1 },
  required: ["geometry", "material"],
  budgets: [],
  allow: [{ source: null, feature: "geometry", loss: "approximated" }],
};
