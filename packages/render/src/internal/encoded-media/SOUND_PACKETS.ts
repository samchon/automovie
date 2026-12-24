/**
 * Samples in one packet of the sound codecs that write whole packets only, so
 * that a film's sound may last up to one packet less a sample past its end.
 *
 * @reference ISO/IEC 14496-3, 4.5.1.1, for AAC-LC; ETSI TS 102 366, 4.3 and
 *   E.1.2, for AC-3 and E-AC-3; RFC 6716, section 2.1.4, for the 20 ms of Opus
 *   at 48 kHz that FFmpeg writes.
 */
export const SOUND_PACKETS: Readonly<Record<string, number>> = {
  aac: 1_024,
  ac3: 1_536,
  eac3: 1_536,
  opus: 960,
};
