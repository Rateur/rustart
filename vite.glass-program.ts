/**
 * The liquid glass's main program with fewer copies of the same code: Direct3D writes every function out wherever it is
 * called and every loop turn by turn, so it takes seconds to prepare the program as upstream wrote it, and about a third
 * of that this way. The pixels are the same. The library's file stays as copied: these passages are replaced as the page
 * is built (vite.glass.ts), and vite.glass.test.ts fails when an update of the library moves one of them.
 */

/** Added to a loop's count. `uUnit` is a length, so this is always 0, but the compiler can't know it: the loop stays one. */
const KEPT = ' + int(min(uUnit, 0.0))'

const PASSAGES: [written: string, shorter: string][] = [
  // The shape in one function, told how far to go: the body alone, with its blob, or melted into its neighbours too.
  [
    `float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}`,
    '',
  ],
  [
    `float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}`,
    `float shapeOf(vec2 p, bool blob, float near) {
  float s = bodyShape(p);
  if (blob && uBlobShape.y > 0.0) s = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= near) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
float shape(vec2 p) { return shapeOf(p, true, uNearCount); }`,
  ],
  ['mine = selfShape(local);', 'mine = shapeOf(local, true, 0.0);'],
  // The four other points main() wants the whole shape at, two for the shadow and two for the relief: one loop.
  [
    `  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));`,
    `  float e = 1.25 * scale;
  bool castAlone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
  vec2 spots[4] = vec2[4](local + vec2(e, 0.0), local + vec2(0.0, e), local - vec2(0.0, shadowOffset), local - vec2(0.0, shadowOffset * 1.6));
  float shapes[4] = float[4](0.0, 0.0, 0.0, 0.0);
  for (int i = 0; i < 4${KEPT}; i++) {
    bool whole = i < 2 || !castAlone;
    shapes[i] = shapeOf(spots[i], whole, whole ? uNearCount : 0.0);
  }
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, shapes[2]);
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, shapes[3]);`,
  ],
  [
    `float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);`,
    `float height(float d, float bevel) {
  float t = pow(clamp(-d / bevel, 0.0, 1.0), 1.0 / 1.4);`,
  ],
  [
    `  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;`,
    `  float h = height(dist, bevel);
  vec2 grad = vec2(height(shapes[0], bevel) - h, height(shapes[1], bevel) - h) / e;`,
  ],
  [
    'vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);',
    'vec2 dir = normalize(vec2(shapes[0] - dist, shapes[1] - dist) + 1e-6);',
  ],
  // The same for the glass's own shape under a neighbour's shadow, and for the shape the bend follows.
  [
    `      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));`,
    `      vec2 owns = vec2(0.0);
      for (int i = 0; i < 2${KEPT}; i++) owns[i] = shapeOf(i == 0 ? nearAt : farAt, !alone, 0.0);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, owns.x);
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, owns.y);`,
  ],
  [
    `      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);`,
    `      vec3 fields = vec3(0.0);
      for (int i = 0; i < 3${KEPT}; i++) fields[i] = field(local + (i == 1 ? vec2(e, 0.0) : i == 2 ? vec2(0.0, e) : vec2(0.0)));
      float fd = fields.x;
      bendDir = normalize(vec2(fields.y - fd, fields.z - fd) + 1e-6);`,
  ],
  // The frost's 32 taps, plain and radial.
  [
    `  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w =`,
    `  for (int i = 0; i < 32${KEPT}; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w =`,
  ],
  [
    `  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t =`,
    `  for (int i = 0; i < 32${KEPT}; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t =`,
  ],
  // What neither the app nor the site draws, a row of droplets (GlassSearch) and a bezel (`bendMode: 'bezel'`): off for
  // good, so their code goes. To use one, take its line out.
  ['uniform float uDropCount;', 'const float uDropCount = 0.0;'],
  ['uniform vec4 uBezel;', 'const vec4 uBezel = vec4(0.0, 0.0, 1.0, 0.0);'],
  ['uniform float uBezelShine;', 'const float uBezelShine = 0.0;'],
]

/** The program with every passage replaced, or nothing when one isn't there exactly once: the library changed. */
export function lighter(program: string): string | undefined {
  for (const [written, shorter] of PASSAGES) {
    const around = program.split(written)
    if (around.length !== 2) return
    program = around.join(shorter)
  }
  return program
}
