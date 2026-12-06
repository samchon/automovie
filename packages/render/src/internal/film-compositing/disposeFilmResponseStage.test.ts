import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmResponseStage } from "./createFilmResponseStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";

describe("disposeFilmResponseStage", (): void => {
  test("releases the targets, then the three programs and the quad", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const targets: IFilmTargets = prepareFilmResponseTargets(stage, 8, 8, { ev100: 0, toneMapping: "none" });
    const released: string[] = [];
    targets.linear.addEventListener("dispose", (): void => void released.push("linear"));
    stage.downsample.addEventListener("dispose", (): void => void released.push("downsample"));
    stage.blur.addEventListener("dispose", (): void => void released.push("blur"));
    stage.final.addEventListener("dispose", (): void => void released.push("final"));
    stage.quad.geometry.addEventListener("dispose", (): void => void released.push("quad"));
    disposeFilmResponseStage(stage);
    assert.deepEqual(released, ["linear", "downsample", "blur", "final", "quad"]);
    assert.equal(stage.targets, null);
  });
});
