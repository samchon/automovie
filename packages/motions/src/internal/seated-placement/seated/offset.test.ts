import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IRest } from "./IRest";
import { offset } from "./offset";

describe("offset", () => {
  test("places the seat socket at the rest hips plus the socket's hip-local point", () => {
    const rest: IAutoMovieVector3[] = [];
    rest[AutoMovieEngineBoneIndex.hips] = { x: 0.01, y: 0.95, z: -0.02 };
    const body: IRest = {
      rest,
      surfaces: {
        sockets: { seat: { point: { x: 0, y: -0.12, z: -0.06 } } },
      } as unknown as IRest["surfaces"],
    };
    const socket: IAutoMovieVector3 = offset(body);
    assert.ok(Math.abs(socket.x - 0.01) < 1e-12);
    assert.ok(Math.abs(socket.y - 0.83) < 1e-12);
    assert.ok(Math.abs(socket.z + 0.08) < 1e-12);
  });
});
