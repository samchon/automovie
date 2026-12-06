import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/IAutoMovieRenderObservePlacedSceneCheck";
import { withReceivedContact } from "./withReceivedContact";

const witness: IAutoMovieInspectionDiagnostics.IWitness = {
  measurements: [{ name: "gap", value: 0.1, unit: "m" }],
};

function rule(observedContact: IAutoMovieRenderObservePlacedSceneCheck["observedContact"]): IAutoMovieRenderObservePlacedSceneCheck {
  return { key: "cup", required: true, input: { kind: "track", path: "cup" }, ...(observedContact === undefined ? {} : { observedContact }) };
}

test("adds the received separation and a touching contact's normal impulse", () => {
  const touched: IAutoMovieInspectionDiagnostics.IWitness = withReceivedContact(
    witness,
    rule({ success: true, type: "measured", seconds: 1, separation: -0.002, impulse: 0.5 }),
    { filmTime: 1 },
  );
  assert.deepEqual(touched.measurements, [
    { name: "gap", value: 0.1, unit: "m" },
    { name: "received-separation", value: -0.002, unit: "m" },
    { name: "received-normal-impulse", value: 0.5, unit: "N s" },
  ]);
  const apart: IAutoMovieInspectionDiagnostics.IWitness = withReceivedContact(
    {},
    rule({ success: true, type: "measured", seconds: 1, separation: 0.01, impulse: 0.5 }),
    { filmTime: 1 },
  );
  assert.deepEqual(apart.measurements, [{ name: "received-separation", value: 0.01, unit: "m" }]);
});

test("counts an absent contact as zero received contacts", () => {
  assert.deepEqual(withReceivedContact({}, rule({ success: true, type: "absent", seconds: 1 }), { filmTime: 1 }).measurements, [
    { name: "received-contacts", value: 0, unit: "count" },
  ]);
});

test("keeps the witness for no contact, another second or an unavailable contact", () => {
  assert.equal(withReceivedContact(witness, rule(undefined), { filmTime: 1 }), witness);
  assert.equal(withReceivedContact(witness, rule({ success: true, type: "absent", seconds: 2 }), { filmTime: 1 }), witness);
  assert.equal(withReceivedContact(witness, rule({ success: false, seconds: 1, reason: "no physics" }), { filmTime: 1 }), witness);
});
