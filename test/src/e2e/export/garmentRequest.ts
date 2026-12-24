import type { IAutoMovieExportModel } from "@automovie/interface";
import { REVISION } from "three";

/** Snapshot the panels with explicit animation and physics losses. */
export const garmentRequest: IAutoMovieExportModel = {
  type: "model",
  model: "outfit",
  revision: "panels-midpoint",
  evaluation: { type: "rest" },
  target: {
    format: "glb",
    recipient: `Three r${REVISION}`,
    extensions: [],
    influences: 4,
  },
  limits: { captureBytes: 4096, outputBytes: 65536, samples: 8 },
  required: ["geometry"],
  budgets: [
    {
      feature: "geometry",
      metric: "position-m",
      maximum: 1e-6,
      coverage: "sampled",
    },
  ],
  allow: [
    { feature: "geometry", loss: "approximated", source: null },
    { feature: "animation", loss: "unsupported", source: null },
    { feature: "physics", loss: "unsupported", source: null },
  ],
};
