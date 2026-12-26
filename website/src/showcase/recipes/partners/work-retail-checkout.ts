import { AutoMovieArchetypeBag, AutoMovieArchetypeBox, AutoMovieArchetypeRetailCheckout } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, level, offset, rest, withdraw } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const belt = frame("counter", "belt");
  const scanner = frame("counter", "scannerTop");
  const bag = frame("bag", "inside");
  const counter = AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter;
  const tote = AutoMovieArchetypeBag.REFERENCE.tote;
  return {
    actors: [{ id: "cashier", x: 0, z: 0, facing: 0 }],
    props: satin([
      {
        model: AutoMovieArchetypeRetailCheckout.create({ id: "counter", kind: "checkoutCounter", ...counter }, seed),
        fixed: true, start: place(0, 0, counter.depth / 2 + 0.12),
      },
      {
        model: AutoMovieArchetypeBag.create({ id: "bag", kind: "tote", ...tote }, seed),
        fixed: true, start: { in: scanner, place: place(0.37, 0, 0).place },
      },
      {
        model: AutoMovieArchetypeBox.create({
          id: "carton", width: 0.11, height: 0.15, depth: 0.07, mass: 0.21,
        }, seed),
        start: { in: belt, place: place(0, 0, 0).place },
      },
    ]),
    statements: [
      stand("cashier"),
      AutoMovieMotionHandling.pickUp({
        id: "scan", from: START, support: rest("carton", belt),
        grip: grip("cashier", "right", frame("carton", "top")), closes: null,
        arrives: 0.53, loads: 0.19, holds: mark("pack/leaves"),
        carry: level("carton", offset(scanner, 0, 0.08, 0), 0.73), stays: 0.12, stance: FREE,
      }),
      AutoMovieMotionHandling.putDownAperture({
        id: "pack", from: mark("scan/end"), grip: null, place: rest("carton", bag),
        through: [
          level("carton", offset(scanner, 0, 0.4, 0), 0.52),
          level("carton", offset(bag, 0, 0.4, 0), 0.48),
        ],
        arrives: 0.56, releases: 0.19, opens: null, returns: withdraw("cashier", "right"),
        stays: null, stance: FREE,
      }),
    ],
    end: mark("pack/end", 0.22),
    events: [
      { id: "scan/lifts", label: "Take the carton off the belt" },
      { id: "scan/end", label: "Pass over the scanner" },
      { id: "pack/contact", label: "Lower it into the bag" },
    ],
    checks: ["Watch the base clear the scanner and both handles on the way into the tote."],
  };
}
