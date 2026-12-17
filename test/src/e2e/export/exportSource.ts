import type { IAutoMovieExportSource } from "@automovie/interface";

/** A non-dyadic dimension exercises conversion evidence as well as file bytes. */
export const exportSource: IAutoMovieExportSource = {
  acquire: (): IAutoMovieExportSource.IGeneration => ({
    revision: "immutable-tile",
    basis: "right-handed-y-up",
    metersPerUnit: 1,
    captureBytes: 0,
    production: null,
    clips: [],
    scenes: [],
    resources: [],
    outcomes: [],
    models: [
      {
        id: "tile",
        origin: "generated",
        name: null,
        body: null,
        asset: null,
        skeleton: null,
        materials: [],
        parts: [
          {
            id: "plate",
            name: null,
            material: null,
            attachedBone: null,
            transform: null,
            geometry: {
              type: "primitive",
              shape: { type: "box", width: 0.1, height: 1, depth: 0.25 },
            },
          },
        ],
      },
    ],
    release(): void {},
  }),
};
