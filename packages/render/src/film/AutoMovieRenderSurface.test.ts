import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderSurface } from "./AutoMovieRenderSurface";

test("opens the records of a level on demand and tells what the picture lacks", (): void => {
  let opened: number = 0;
  const layer = (subject: string, end: number): AutoMovieRenderSurface.ILayer => ({
    finish: { id: "canvas", baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 0, roughness: 1 },
    history: {
      subject, material: "canvas",
      sample: (time: number) => time > end ? null : { time, surface: {
        domain: subject, step: 0, bounds: null,
        mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null },
      } },
    },
  });
  const level = AutoMovieRenderSurface.level({
    id: "coarse", drift: 0.01,
    layers: () => {
      ++opened;
      return [layer("sail", 8), layer("flag", 1), layer("sail", 8)];
    },
  });
  assert.deepEqual([level.id, level.drift, opened], ["coarse", 0.01, 0]);
  const told: string[] = [];
  const read = level.open(({ code, about }): void => void told.push(`${code} ${about}`));
  assert.deepEqual([told, opened], [["surface-doubled sail"], 1]);
  const lacked: string[] = [];
  const at = (time: number): string[] =>
    read(time, ({ code, about }): void => void lacked.push(`${code} ${about}`)).map(({ subject }) => subject);
  assert.deepEqual([at(0.5), at(2), lacked, opened], [["sail", "flag"], ["sail"], ["surface-undrawn flag"], 1]);
});
