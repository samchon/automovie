import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { requestGarment } from "../garment-wear/requestGarment";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseSwept } from "./ILooseSwept";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { nameRestHindrance } from "./nameRestHindrance";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";

test("each thing that a potential does not tell keeps a rest from being sought by its own name", (): void => {
  const sheet: IAutoMovieRigLooseSheet = {
    type: "sheet", id: "cloth", material: "cloth", thickness: 0.001, density: 0.2,
    stretch: 400, across: 220, shear: 40, bend: 0.00002, damping: 0, fixed: [],
    triangles: Uint32Array.of(0, 1, 2),
    rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0),
  };
  const longest: number = 1 / 2;
  function read(
    declared: IAutoMovieRigLooseSheet,
    change?: (own: IOwn) => Partial<IOwn>,
  ): string | null {
    const props: AutoMoviePhysicsLooseSimulation.IProps =
      requestGarment(declared, declared.thickness, [], [], [], { x: 0, y: -9.81, z: 0 }, 0.5);
    const one: ILooseCase = prepareLoose(createFindingReport("hindrance"), props);
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const own: IOwn = { one, span: prepareSpan(one, 0, longest, state).meshes!, swept: state.swept! };
    const { one: asked, span, swept }: IOwn = { ...own, ...change?.(own) };
    return nameRestHindrance(asked, span, swept, 0, longest);
  }

  assert.equal(read(sheet), null);
  assert.equal(read({ ...sheet, fixed: [{ link: "root", points: Uint32Array.of(0) }] }), null);
  assert.equal(
    read(sheet, ({ swept }) => ({ swept: { ...swept, wear: Float64Array.of(1) } })),
    "a place that sticks, has opened or is worn",
  );
  assert.equal(
    read(sheet, ({ span }) => ({ span: { ...span, holds: [0] } })),
    "a hold that does not act on its points alone",
  );
  assert.equal(
    read(sheet, ({ one }) => ({ one: { ...one, props: { ...one.props, bodies: one.props.bodies.map((body) => ({ ...body, pieces: null })) } } })),
    "a body that moves",
  );
  // A contact has to last for as long as the sheet may settle, its last second included.
  for (const end of [longest / 2, longest])
    assert.equal(
      read(sheet, ({ one }) => ({ one: { ...one, props: { ...one.props, contacts: one.props.contacts.map((row) => ({ ...row, during: { start: 0, end } })) } } })),
      end < longest ? "a contact that breaks or does not last" : null,
    );
  assert.equal(
    read({ ...sheet, breaks: 100 }),
    "a cloth that tears, yields, holds a pressure or carries something",
  );
  assert.equal(
    read(sheet, ({ one }) => ({ one: { ...one, masses: Float64Array.of(1, 1, 0) } })),
    "a part of the cloth without an area or a mass",
  );
  assert.equal(
    read({ ...sheet, stretch: null }),
    "a fabric that does not stretch, or draws in across its stretch",
  );
});

/** What the search is asked about. */
interface IOwn {
  readonly one: ILooseCase;
  readonly span: ILooseMeshSpan;
  readonly swept: ILooseSwept;
}
