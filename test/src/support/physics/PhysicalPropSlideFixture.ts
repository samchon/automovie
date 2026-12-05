import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../numeric/nclose";
import { assert } from "../unit";

/** Shared release frames and observations for prop slide scenarios. */
export namespace PhysicalPropSlideFixture {
  /** Run a slide with the release frame at the world origin. */
  export function slide(
    normal: IAutoMovieVector3,
    friction: number,
    velocity: IAutoMovieVector3,
    end: number,
    start: number = 0,
  ): ReturnType<typeof AutoMovieEnginePhysicalProp.slide> {
    return AutoMovieEnginePhysicalProp.slide({
      from: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      velocity,
      surface: {
        point: { x: 0, y: 0, z: 0 },
        normal,
        friction,
        resistance: 0,
      },
      start,
      end,
    });
  }

  /** Read the plan or report the operation's refusal. */
  export function admitted(
    result: ReturnType<typeof AutoMovieEnginePhysicalProp.slide>,
  ): AutoMovieEnginePhysicalProp.ISlidePlan {
    if (result.success === false)
      throw new Error(`refused ${result.type} at ${result.axis}`);
    return result.value;
  }

  /** Check the expected refusal and its axis. */
  export function refused(
    result: ReturnType<typeof AutoMovieEnginePhysicalProp.slide>,
    type: AutoMovieEnginePhysicalProp.RefusalKind,
    axis: string,
  ): void {
    assert.ok(
      result.success === false && result.type === type && result.axis === axis,
      `refused ${type} at ${axis}: ${JSON.stringify(result)}`,
    );
  }

  /** Compare a position or rate componentwise to 1e-9 in its unit. */
  export function near(
    label: string,
    actual: IAutoMovieVector3,
    expected: IAutoMovieVector3,
  ): void {
    assert.ok(
      nclose(actual.x, expected.x, 1e-9) &&
        nclose(actual.y, expected.y, 1e-9) &&
        nclose(actual.z, expected.z, 1e-9),
      `${label}: ${JSON.stringify(actual)}`,
    );
  }
}
