import type { IAutoMovieCaptureSubject } from "@automovie/interface";

/** A shed raised in three stages over ground that stands throughout. */
export const captureStageSubject: IAutoMovieCaptureSubject = {
  name: "shed",
  durationSeconds: 2,
  fps: 30,
  width: 32,
  height: 18,
  views: [],
  drawables: [
    {
      path: "site/ground",
      min: { x: -5, y: -0.1, z: -5 },
      max: { x: 5, y: 0, z: 5 },
    },
    {
      path: "shed/slab",
      min: { x: -1, y: 0, z: -1 },
      max: { x: 1, y: 0.2, z: 1 },
    },
    {
      path: "shed/post",
      min: { x: -1, y: 0.2, z: -1 },
      max: { x: -0.9, y: 2, z: -0.9 },
    },
    {
      path: "shed/roof",
      min: { x: -1.2, y: 2, z: -1.2 },
      max: { x: 1.2, y: 2.4, z: 1.2 },
    },
    {
      path: "shed/brace",
      min: { x: -1, y: 0.2, z: -1 },
      max: { x: 1, y: 2, z: -0.9 },
    },
  ],
  marks: [],
  buildup: {
    stages: [
      { id: "foundation", label: "foundation" },
      { id: "frame", label: "frame" },
      { id: "roof", label: "roof" },
    ],
    parts: [
      { pattern: "ground", enters: null, leaves: null },
      { pattern: "slab", enters: "foundation", leaves: null },
      { pattern: "post", enters: "frame", leaves: null },
      { pattern: "brace", enters: "frame", leaves: "roof" },
      { pattern: "roof", enters: "roof", leaves: null },
    ],
  },
};
