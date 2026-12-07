import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { testAffordance } from "../../../../../test/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePutDownSocketTarget } from "./preparePutDownSocketTarget";

function makeReader(prop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanPropReader {
  return {
    prop,
    frame: (): IAutoMovieRigidTransform => prop.frame,
  };
}

describe("preparePutDownSocketTarget", () => {
  test("returns the world destination socket directly without via, aligns source socket via onto destination socket when given, and refuses unknown socket names", () => {
    const yaw90 = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(90);
    const shelf: IAutoMovieMotionHumanProp = {
      subject: "shelf",
      frame: {
        position: { x: 1.0, y: 0.8, z: -0.5 },
        rotation: yaw90,
      },
      points: {},
      affordances: [
        testAffordance("slot", "surface", { x: 0.2, y: 0.1, z: 0 }),
      ],
    };
    const mug: IAutoMovieMotionHumanProp = {
      subject: "mug",
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      affordances: [
        testAffordance("base", "surface", { x: 0, y: -0.06, z: 0.04 }),
      ],
    };
    const readers: Record<string, IAutoMovieMotionHumanPropReader> = {
      shelf: makeReader(shelf),
      mug: makeReader(mug),
    };
    const context = {
      params: { prop: "mug", onto: { prop: "shelf", point: "slot" } },
      offset: 0,
      prop: (name: string): IAutoMovieMotionHumanPropReader => readers[name]!,
    };

    const direct: IAutoMovieRigidTransform = preparePutDownSocketTarget(
      context,
      { prop: "shelf", point: "slot" },
    );
    assert.ok(vclose(direct.position, { x: 1.0, y: 0.9, z: -0.7 }, 1e-9));
    assert.ok(qclose(direct.rotation, yaw90, 1e-9));

    const viaBase: IAutoMovieRigidTransform = preparePutDownSocketTarget(
      context,
      { prop: "shelf", point: "slot", via: "base" },
    );
    assert.ok(qclose(viaBase.rotation, yaw90, 1e-9));
    assert.ok(vclose(viaBase.position, { x: 0.96, y: 0.96, z: -0.7 }, 1e-9));

    assert.throws(
      (): IAutoMovieRigidTransform =>
        preparePutDownSocketTarget(context, {
          prop: "shelf",
          point: "slot",
          via: "missing",
        }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "affordance" &&
        err.axis === "onto" &&
        err.value === "mug.missing",
    );
  });
});
