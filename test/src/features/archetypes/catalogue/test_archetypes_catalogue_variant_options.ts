import {
  AutoMovieArchetypeBag as Bag,
  AutoMovieArchetypeBin as Bin,
  AutoMovieArchetypeCar as Car,
  type AutoMovieArchetypeClub as Club,
  AutoMovieArchetypeControl as Control,
  AutoMovieArchetypeDoor as Door,
  type AutoMovieArchetypeFood as Food,
  type AutoMovieArchetypeHandgun as Handgun,
  type AutoMovieArchetypeHolster as Holster,
  AutoMovieArchetypeMotorcycle as Motorcycle,
  AutoMovieArchetypeSeat as Seat,
  type AutoMovieArchetypeSword as Sword,
  type AutoMovieArchetypeTable as Table,
  type AutoMovieArchetypeWheelchair as Wheelchair,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Keeps selecting fields on the asset modes that can admit them.
 *
 * Scenarios:
 *
 * 1. Dial lever, sliding door hardware, dining places, motorcycle scooter model,
 *    wrong class or tyres, bin model and non-suitcase pull are not assignable
 *    to the typed inputs.
 * 2. The accepted inputs still draw the actual hinges or slider, fitting models,
 *    seated widths, bin handle and vehicle contact geometry.
 * 3. A kind cannot take another kind's read model, size or blade, while a kind's
 *    own name stays accepted.
 */
export function test_archetypes_catalogue_variant_options(): void {
  // Each field belongs to another mode of its producer.
  const misplaced: readonly [
    { kind: "dial"; lever: "80" } extends Control.IParams ? true : false,
    { kind: "sliding"; hardware: "knob" } extends Door.IParams ? true : false,
    { kind: "dining"; places: 3 } extends Seat.IParams ? true : false,
    { kind: "motorcycle"; model: "pcx125" } extends Motorcycle.IParams
      ? true
      : false,
    { kind: "sedan"; model: "transitL1" } extends Car.IParams ? true : false,
    { kind: "van"; model: "transitL1"; tyre: "r18" } extends Car.IParams
      ? true
      : false,
    { kind: "wheelieBin"; model: "2yd" } extends Bin.IParams ? true : false,
    { kind: "tote"; pull: "pull100" } extends Bag.IParams ? true : false,
  ] = [false, false, false, false, false, false, false, false];
  TestValidator.equals("a mode cannot take another mode's field", misplaced, [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]);

  const lever: ReturnType<typeof Control.create> = Control.create(
    { kind: "lever", lever: "80" },
    31,
  );
  TestValidator.equals(
    "lever retains its turning shaft and carried grip",
    [lever.affordance("shaft").kind, lever.affordance("knob").rides],
    ["knob", "shaft"],
  );

  const sliding: ReturnType<typeof Door.create> = Door.create(
    { kind: "sliding", latchBackset: "2-3/4in" },
    31,
  );
  TestValidator.equals(
    "sliding leaf",
    sliding.affordance("slide").kind,
    "slider",
  );
  TestValidator.equals(
    "hinged knob retains its hinge",
    Door.create({ hardware: "knob" }, 31).affordance("hinge").kind,
    "hinge",
  );

  const dining: ReturnType<typeof Seat.create> = Seat.create(
    { kind: "dining", places: 1 },
    31,
  );
  const bench: ReturnType<typeof Seat.create> = Seat.create(
    { kind: "bench", places: 3 },
    31,
  );
  TestValidator.predicate(
    "single seat and three-place bench widths",
    nclose(
      dining.affordance("seat").width!,
      dining.dimensions.seatWidth!,
      1e-12,
    ) &&
      nclose(
        bench.affordance("seat").width!,
        3 * bench.dimensions.seatWidth!,
        1e-12,
      ),
  );
  TestValidator.equals(
    "PCX125 riding pose has both feet forward",
    Motorcycle.create({ kind: "scooter", model: "pcx125" }, 31).affordance(
      "seat",
    ).astride,
    false,
  );
  TestValidator.equals(
    "Transit uses the requested tyre",
    Car.create({ kind: "van", model: "transitL1", tyre: "r17c" }, 31).provenance
      .models.tyre,
    "r17c",
  );
  TestValidator.equals(
    "wheelie bin retains its handle",
    Bin.create({ kind: "wheelieBin", model: "240L" }, 31).affordance("handle")
      .kind,
    "bar",
  );
  TestValidator.predicate(
    "suitcase uses its named pull height",
    nclose(
      Bag.create({ kind: "suitcase", model: "iata", pull: "pull110" }, 31)
        .dimensions.pullHeight!,
      1.1,
      1e-12,
    ),
  );

  // Each pair was accepted when every kind shared one model union.
  const borrowed: readonly [
    { kind: "bread"; model: "large" } extends Food.IParams ? true : false,
    { kind: "sabre"; model: "crecy" } extends Sword.IParams ? true : false,
    { kind: "baton"; model: "s154" } extends Club.IParams ? true : false,
    { kind: "pupilDesk"; size: "length30" } extends Table.IParams
      ? true
      : false,
    { frame: "fullSize"; model: "saa75" } extends Handgun.IParams
      ? true
      : false,
    { kind: "scabbard"; blade: "dagger" } extends Holster.IParams
      ? true
      : false,
    { kind: "transport"; model: "ergo3-410-6" } extends Wheelchair.IParams
      ? true
      : false,
  ] = [false, false, false, false, false, false, true];
  TestValidator.equals(
    "a kind cannot borrow another kind's catalogue name",
    borrowed,
    [false, false, false, false, false, false, true],
  );
}
