// The landing page's background: a field of dots behind everything, with waves that roll out from the brain.

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size, middle, pointer;
uniform vec4 words;
uniform float ratio, reach, time, ripple, near, scrolled;
const float GAP = 20.0;
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  // The field moves slower than the page, so it seems further away.
  vec2 moved = vec2(at.x, at.y + scrolled);
  // Every other row is moved by half, like the dots of a printed picture.
  float row = floor(moved.y / (GAP * 0.87));
  float shift = mod(row, 2.0) * GAP * 0.5;
  vec2 cell = vec2((floor((moved.x - shift) / GAP) + 0.5) * GAP + shift, (row + 0.5) * GAP * 0.87);
  vec2 dot = vec2(cell.x, cell.y - scrolled);

  float far = distance(dot, middle) / reach;
  float wave = pow(0.5 + 0.5 * sin(far * 5.0 - time * 0.9 + sin(dot.x * 0.004 + time * 0.13) * 1.4), 3.0) * exp(-far * 0.38);
  float cloud = smoothstep(0.35, 1.0, 0.5 + 0.25 * sin(cell.x * 0.0061 + time * 0.11) + 0.25 * sin(cell.y * 0.0083 - time * 0.09 + cell.x * 0.003));
  float ring = (far - ripple * 4.5) * 4.0;
  float passing = ripple < 1.0 ? exp(-ring * ring) * (1.0 - ripple) : 0.0;
  float touch = exp(-pow(distance(dot, pointer) / 120.0, 2.0)) * near;
  float bright = clamp(wave * 0.85 + cloud * 0.4 + passing * 0.8 + touch * 0.7, 0.0, 1.0);

  // Quieter behind what there is to read.
  vec2 outside = max(max(words.xy - dot, dot - words.zw), 0.0);
  float calm = smoothstep(0.0, 90.0, length(outside));
  bright *= 0.12 + 0.88 * calm;

  float radius = 0.8 + 2.6 * bright;
  float ink = 1.0 - smoothstep(radius - 0.5, radius + 0.5, distance(at, dot));
  vec3 color = mix(vec3(0.36, 0.43, 0.62), vec3(0.64, 0.71, 1.0), bright);
  float alpha = ink * (0.08 + 0.12 * calm + 0.5 * bright);

  // A deep blue light around the brain. The grain keeps it from showing as bands.
  float away = distance(at, middle) / reach;
  float grain = fract(sin(mod(gl_FragCoord.x * 12.9898 + gl_FragCoord.y * 78.233, 6.2831)) * 43758.5453) - 0.5;
  float light = exp(-away * away * 0.9) * 0.55 + grain / 90.0;
  gl_FragColor = vec4(mix(vec3(0.051, 0.063, 0.09), vec3(0.125, 0.19, 0.5), clamp(light, 0.0, 1.0)) * (1.0 - alpha) + color * alpha, 1.0);
}`;

/** Where the brain is on the screen, how far its light reaches, where the mouse is, and the box with words in it. All in pixels. */
export type FieldView = { x: number; y: number; reach: number; scrolled: number; pointer: { x: number; y: number; near: number }; words: { left: number; top: number; right: number; bottom: number } };

export function createField(gl: WebGLRenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(["size", "middle", "pointer", "ratio", "reach", "time", "ripple", "near", "scrolled", "words"].map((name) => [name, gl.getUniformLocation(program, name)]));
  let time = 20;
  let ripple = 1;

  return {
    /** Sends a ring out from the brain. */
    ripple() {
      ripple = 0;
    },
    step(milliseconds: number) {
      time += Math.min(64, milliseconds) / 1000;
      ripple = Math.min(1, ripple + Math.min(64, milliseconds) / 2600);
    },
    draw({ x, y, reach, scrolled, pointer, words }: FieldView) {
      const canvas = gl.canvas as HTMLCanvasElement;
      const ratio = Math.min(devicePixelRatio, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, width, height);
      gl.uniform2f(at.middle, x, y);
      gl.uniform2f(at.pointer, pointer.x, pointer.y);
      gl.uniform4f(at.words, words.left, words.top, words.right, words.bottom);
      gl.uniform1f(at.near, pointer.near);
      gl.uniform1f(at.ratio, ratio);
      gl.uniform1f(at.reach, reach);
      gl.uniform1f(at.time, time);
      gl.uniform1f(at.ripple, ripple);
      gl.uniform1f(at.scrolled, scrolled);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
