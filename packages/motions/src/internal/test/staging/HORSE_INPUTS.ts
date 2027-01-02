import { AutoMovieArchetypeEquid, AutoMovieArchetypeHorse } from "@automovie/archetypes";

// Deliberately coarse test rigs, matching the archetype EQUID_INPUTS cases.
// Only the bare adult uses the Jensen et al. warmblood cohort weight.
const horse: AutoMovieArchetypeHorse.IPartParams = {
  body: AutoMovieArchetypeHorse.BODY,
  withersHeight: AutoMovieArchetypeEquid.JENSEN.withers,
  girth: AutoMovieArchetypeEquid.JENSEN.girth,
  massKg: AutoMovieArchetypeEquid.JENSEN.mass,
  saddleBehind: 0.45,
};

/** Distinguish unladen, nursing, newborn and fitted subjects at declaration time. */
export const HORSE_INPUTS: Readonly<Record<
  "horse" | "cob" | "mare" | "foal" | "harness",
  AutoMovieArchetypeHorse.IPartParams
>> = {
  horse,
  // Independent synthetic input: shorter in the leg and rounder than the cohort.
  cob: { ...horse, withersHeight: 1.42, girth: 1.84, massKg: 480 },
  mare: { ...horse, udder: { station: 0.3, drop: 0.15 } },
  // Semina Ciências Agrárias 47(1), Table 6, colts at birth.
  // https://ojs.uel.br/revistas/uel/index.php/semagrarias/article/download/52486/53369/305878#page=12
  foal: { ...horse, withersHeight: 0.9235, girth: 0.7504, massKg: 34.31 },
  // Independent synthetic fitted total in kg, as in tack.test.ts.
  // No equipped animal was weighed in the bare cohort.
  harness: {
    body: AutoMovieArchetypeHorse.BODY,
    withersHeight: 1.72, girth: 2.04, massKg: 640, saddleBehind: 0.45,
    tack: {
      harness: {
        breechingDrop: 0.0762, strap: 0.012, segments: 6,
        pad: { width: 0.24, thickness: 0.04, length: 0.3 },
        terret: { x: 0.08, rise: 0.06 }, ring: 0.02,
        blinker: { height: 0.08, length: 0.1, along: 0.3 },
      },
    },
  },
};
