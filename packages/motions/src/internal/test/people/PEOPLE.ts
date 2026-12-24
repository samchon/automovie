import type { IAutoMovieHumanInput } from "@automovie/interface";

/**
 * People of unlike size and build, each by the few measures that make them so.
 *
 * Millimetres and kilograms of the ANSUR 1988 survey (Gordon et al. 1989, NATICK/TR-89/044):
 * the average person of each sex, or a measure at its 1st or 99th percentile, given the stature
 * and the mass stated beside it. The Human estimates every other measure from these.
 */
export const PEOPLE = {
  "f-average": { massKg: 62, parameters: { body: { anatomy: { sex: "female", stature: 1629.4 } } } },
  "f-small": { massKg: 37.7, parameters: { body: { anatomy: { sex: "female", stature: 1481.4, chestCircumference: 778.7, waistCircumference: 599.1, hipCircumference: 829.5 } } } },
  "m-average": { massKg: 78.4, parameters: { body: { anatomy: { sex: "male", stature: 1755.8 } } } },
  "m-large": { massKg: 118.3, parameters: { body: { anatomy: { sex: "male", stature: 1911.2, chestCircumference: 1205.7, waistCircumference: 1029.8, hipCircumference: 1177 } } } },
  "m-tall": { massKg: 92.6, parameters: { body: { anatomy: { sex: "male", stature: 1911.2 } } } },
  "m-short-legged": { massKg: 78.4, parameters: { body: { anatomy: { sex: "male", stature: 1755.8, inseam: 714.7 } } } },
  "m-long-armed": { massKg: 78.4, parameters: { body: { anatomy: { sex: "male", stature: 1755.8, upperArmLength: 364.5 } } } },
  "m-short-armed": { massKg: 78.4, parameters: { body: { anatomy: { sex: "male", stature: 1755.8, upperArmLength: 317.1 } } } },
  "m-broad": { massKg: 78.4, parameters: { body: { anatomy: { sex: "male", stature: 1755.8, biacromialBreadth: 431.5 } } } },
  "m-narrow": { massKg: 78.4, parameters: { body: { anatomy: { sex: "male", stature: 1755.8, biacromialBreadth: 362.3 } } } },
} as const satisfies Readonly<Record<string, { readonly massKg: number; readonly parameters: IAutoMovieHumanInput.IParameters }>>;
