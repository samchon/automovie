/**
 * Upper and lower inner lip landmarks at the same place along the mouth, from
 * the inner contours 78-191-80-81-82-13-312-311-310-415-308 and
 * 78-95-88-178-87-14-317-402-318-324-308 of `FACEMESH_LIPS` in
 * mediapipe/python/solutions/face_mesh_connections.py at google-ai-edge/mediapipe
 * c2dfc22bda174386a193cb22a4db8145df602454. The shared corners 78 and 308
 * pair with themselves and are left out.
 */
export const PHOTO_LIP_PAIRS: readonly (readonly [number, number])[] = [
  [191, 95],
  [80, 88],
  [81, 178],
  [82, 87],
  [13, 14],
  [312, 317],
  [311, 402],
  [310, 318],
  [415, 324],
];
