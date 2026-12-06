import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";

describe("pauseViewerTransport", (): void => {
  function stateOf(audio?: AutoMovieViewerTransport.IAudio): IViewerTransportState {
    return {
      options: {
        place: (): void => {},
        available: { start: 0, end: 4 },
        fps: 10,
        ...(audio === undefined ? {} : { audio }),
      },
      rate: 1,
      wall: 0,
      origin: 0,
      generation: 3,
    };
  }

  function playing(): IViewerTransportView {
    return {
      seconds: 1.5,
      playing: true,
      sound: true,
      error: null,
      interval: { start: 0, end: 4 },
      available: { start: 0, end: 4 },
    };
  }

  test("stops the clock and sound, cancels a pending start and keeps the second", (): void => {
    let paused: number = 0;
    const state: IViewerTransportState = stateOf({
      play: async (): Promise<void> => {},
      pause: (): void => {
        ++paused;
      },
    });
    const transport: IViewerTransportView = playing();
    pauseViewerTransport(state, transport);
    assert.equal(transport.playing, false);
    assert.equal(transport.seconds, 1.5);
    assert.equal(state.generation, 4);
    assert.equal(paused, 1);
  });

  test("pauses without a sound source", (): void => {
    const state: IViewerTransportState = stateOf();
    const transport: IViewerTransportView = playing();
    pauseViewerTransport(state, transport);
    assert.equal(transport.playing, false);
    assert.equal(state.generation, 4);
  });
});
