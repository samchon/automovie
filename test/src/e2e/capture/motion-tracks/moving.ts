import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput, IAutoMovieModelDeclaration, IAutoMovieStaging } from "@automovie/interface";

import { SDK_MISS } from "../../../fixtures/e2e-template-sdk/internal/SDK_MISS";
import { exportSedan } from "../../../fixtures/e2e-template-sdk/internal/exportSedan";
import { sdkBody } from "../../../fixtures/e2e-template-sdk/internal/sdkBody";
import { sdkCruise } from "../../../fixtures/e2e-template-sdk/internal/sdkCruise";
import { sdkDrive } from "../../../fixtures/e2e-template-sdk/internal/sdkDrive";
import { sdkFrames } from "../../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkStage } from "../../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkStand } from "../../../fixtures/e2e-template-sdk/internal/sdkStand";
import { sdkWalk } from "../../../fixtures/e2e-template-sdk/internal/sdkWalk";
import { throwBall } from "../throwBall";

/** Seconds of the staging. The person stands again before they are over. */
const SECONDS: number = 4;

/** A ball flies, a person walks and a car rolls on its wheels, each beside the others. */
function move(): readonly [IAutoMovieStaging, IAutoMovieHumanInput, IAutoMovieModelDeclaration] {
  const { moment } = sdkFrames;
  const human: IAutoMovieHumanInput = sdkBody("walker");
  const model: IAutoMovieModelDeclaration = exportSedan();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const staging: IAutoMovieStaging = sdkCruise(sdkStage(compiler, {
      id: "moving", end: moment("start", SECONDS),
      people: [{ human, at: { x: 0, z: 0 } }],
      things: [{ id: "car", model, at: { x: 5, y: 0, z: 0 } }],
      statements: [
        sdkStand("walker", moment("walks/begin")),
        sdkWalk({ id: "walks", person: "walker", from: moment("start", 0.5), at: { x: 0, z: 0 }, metres: 2, steps: 4, seconds: 0.6, within: SDK_MISS }),
        ...sdkDrive(compiler, model, "car").rolls,
      ],
    }), [{ body: "car", speed: 1, seconds: SECONDS }]);
    const flies = throwBall.bodies.map((ball) => ({
      ...ball,
      start: {
        in: { type: "world" }, place: { position: { x: -3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        // It turns, and is still in the air when the staging ends.
        velocity: { linear: { x: 0.3, y: 21, z: 0.7 }, angular: { x: 200, y: 90, z: 40 } },
      },
    } as const));
    return [{ ...staging, bodies: [...staging.bodies, ...flies] }, human, model];
  } finally {
    compiler.close();
  }
}

const [staging, ...declared] = move();
/** The staging with everything that it needs, and its id. */
const moving = { declarations: [staging, ...declared], staging: staging.id };
export default moving;
