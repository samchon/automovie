import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import type { ITrailChannelRead } from "./ITrailChannelRead";
import { collectTrailChannels } from "./collectTrailChannels";

describe("collectTrailChannels", (): void => {
  const angle: IAutoMovieRenderTrailChannel = {
    owner: "hinge",
    path: "door",
    id: "angle",
    label: "Opening",
    unit: "deg",
    resolution: 0.1,
    type: "scalar",
    read: (): number => 0,
  };
  const speed: IAutoMovieRenderTrailChannel = {
    owner: "hinge",
    path: "door",
    id: "velocity",
    label: "Handle velocity",
    unit: "m/s",
    type: "vector",
    space: "local",
    read: (): null => null,
  };
  const read = (
    channel: IAutoMovieRenderTrailChannel,
    value: ITrailChannelRead["value"],
  ): ITrailChannelRead => ({ channel, value });

  test("writes one value per sample with what the owner declared of it", (): void => {
    const still = { x: 0, y: 0, z: 0 };
    assert.deepEqual(
      collectTrailChannels([
        [read(angle, 0), read(speed, null)],
        [read(angle, 45), read(speed, still)],
        [read(angle, 90), read(speed, null)],
      ]),
      [
        {
          type: "scalar",
          id: "angle",
          label: "Opening",
          unit: "deg",
          resolution: 0.1,
          values: [0, 45, 90],
        },
        {
          type: "vector",
          id: "velocity",
          label: "Handle velocity",
          unit: "m/s",
          space: "local",
          values: [null, still, null],
        },
      ],
    );
  });

  test("leaves out a channel its owner had nowhere on the trail", (): void => {
    assert.deepEqual(
      collectTrailChannels([[read(angle, 1), read(speed, null)]]).map(
        ({ id }): string => id,
      ),
      ["angle"],
    );
    assert.deepEqual(collectTrailChannels([]), []);
    assert.deepEqual(collectTrailChannels([[]]), []);
  });
});
