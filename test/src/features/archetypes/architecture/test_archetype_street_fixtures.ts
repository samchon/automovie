import { test_archetype_street_fixtures as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_street_fixtures.test";

/**
 * Traffic cones, bollards, hydrants and lamp posts stand at their sources'
 * sizes, with their contacts where a hand meets them.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds a cone stands exactly the MUTCD's 18 or 28 in, each drawn, its
 *    base 13.4 in for every 28 in of height as the Brimar cone's, lifted by a
 *    handle at its top.
 * 2. A bollard stands Reliance's 36 in, over 200 seeds exactly one of its R-1007
 *    pipes, 4.50, 6.625, 8.625 or 10.750 in across at 76, 133, 200 or 284 lb,
 *    pipe and mass together, each drawn, its post a bar the shaft's height and
 *    its top a face at the top.
 * 3. A hydrant stands AMERICAN-Darling's 30.5 in with its nozzles' centreline 18
 *    in up, the pumper's face 8.84 in out toward `+Z` and the hose nozzles'
 *    8.48 in toward `+X` and `-X`, each face a socket, its nut a knob on top.
 * 4. A lamp post's shaft stands Wave's 12 ft on a 9 1/4 in base under Sternberg's
 *    21 in by 40 in luminaire, its post a bar from the base's top to the
 *    shaft's top.
 * 5. A sign post holds a STOP sign, over 200 seeds exactly 30 or 36 in, each
 *    drawn, with its bottom edge at the MUTCD's 7 ft on Atkore's 2 in post, the
 *    post below the sign a bar.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies five street fixtures and their distinct handle, knob, top and sign contacts.
 * @evidence contracts/development/testing.md#behavioral-verification Measures public fixture models across seeded dimensions and whole catalogue entries. It reads actual contact placement and rejects conflating a bollard's size with another entry's mass.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's MUTCD and maker figures in metres and paired bollard sizes and masses. Measured component faces locate each corresponding contact.
 */
export function test_archetype_street_fixtures(): void {
  verify();
}
