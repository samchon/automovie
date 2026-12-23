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
    invalid: boolean = false,
  ): ITrailChannelRead => ({ channel, value, invalid });

  test("writes one value per sample with what the owner declared of it", (): void => {
    const still = { x: 0, y: 0, z: 0 };
    assert.deepEqual(
      collectTrailChannels(
        [
          [read(angle, 0), read(speed, null)],
          [read(angle, 45), read(speed, still)],
          [read(angle, 90), read(speed, null)],
        ],
        [0, 0.5, 1],
      ),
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
      collectTrailChannels(
        [[read(angle, 1), read(speed, null)]],
        [0],
      ).map(({ id }): string => id),
      ["angle"],
    );
    assert.deepEqual(collectTrailChannels([], []), []);
    assert.deepEqual(collectTrailChannels([[]], [0]), []);
  });

  test("keeps a channel that was never finite and says at which seconds", (): void => {
    const [channel] = collectTrailChannels(
      [[read(angle, null)], [read(angle, null, true)]],
      [2, 2.5],
    );
    assert.deepEqual(channel?.values, [null, null]);
    assert.deepEqual(channel?.invalid, [2.5]);
  });
});
