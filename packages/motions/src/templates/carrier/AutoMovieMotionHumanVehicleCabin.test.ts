import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanVehicleCabin as Cabin } from "./AutoMovieMotionHumanVehicleCabin";

for (const entity of ["car", "aircraft"] as const) {
  test(`the ${entity} cabin keeps the primary grip through the lever stroke and requires its carrier`, () => {
    const site = (id: string) => ({ type: "site", entity, site: id } as const);
    const cabin: Cabin.ICabin = {
      seat: { site: site("seat"), share: 0 },
      feet: { left: site("leftPedal"), right: site("rightPedal") },
      primaryHand: "left", approach: 0.2, scan: 0.2, stroke: 0.2, recover: 0.2,
    };
    const play = entity === "car"
      ? Cabin.drive({ ...cabin, wheel: site("wheel"), mirror: site("mirror"), selector: { target: site("selector"), angle: 20 } })
      : Cabin.pilot({ ...cabin, yoke: site("yoke"), instrument: site("instrument"), throttle: { target: site("throttle"), angle: 15 } });
    const [control, look, lever] = play.binding?.groups?.controls ?? [];
    assert.ok(control?.type === "gripOn" && look?.type === "lookAt" && lever?.type === "gripDrive");
    assert.equal(control.props.release, undefined);
    assert.equal(control.props.time, look.props.start);
    assert.equal(look.props.end, lever.props.time);
    assert.equal(lever.props.effector.side, "right");
    assert.equal(lever.props.release, "recover");
    const location = {
      file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts", line: 30, column: 20,
    };
    const result = motionSession().motion.author.prepare({
      type: "performance", location, id: "missing-cabin",
      performers: [humanPerformer(location, "driver", [play])],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some((finding) =>
      finding.path.length > 0 && JSON.stringify(finding).includes(entity),
    ), JSON.stringify(result.errors));
  });
}
