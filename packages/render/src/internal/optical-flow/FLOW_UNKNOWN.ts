/**
 * The value both flow components take where the flow is unknown.
 *
 * The Middlebury flow format's `flowIO.h` writes unknown flow as `1e10`
 * (`UNKNOWN_FLOW`) and reads any component above `1e9` as unknown
 * (`UNKNOWN_FLOW_THRESH`).
 */
export const FLOW_UNKNOWN: number = 1e10;
