precision highp float;
precision highp int;

in vec3 position;
in vec2 uv;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;

out vec3 vWorldPos;
out vec3 vNormal;
out vec2 vUv;

void wave(vec2 p, vec2 direction, float amplitude, float wavelength, float offset,
          inout vec3 displacement, inout vec3 dx, inout vec3 dz) {
    vec2 d = normalize(direction);
    float k = 6.2831853 / wavelength;
    float phase = k * dot(d, p) - sqrt(9.81 * k) * uTime + offset;
    float s = sin(phase);
    float c = cos(phase);
    vec3 horizontal = 0.62 * vec3(d.x, 0.0, d.y);
    vec3 up = vec3(0.0, 1.0, 0.0);
    displacement += amplitude * (horizontal * c + up * s);
    vec3 slope = amplitude * k * (up * c - horizontal * s);
    dx += slope * d.x;
    dz += slope * d.y;
}

void main() {
    vec3 base = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 displacement = vec3(0.0);
    vec3 dx = vec3(0.0);
    vec3 dz = vec3(0.0);
    wave(base.xz, vec2(-1.0, 0.36), 0.100, 18.0, 0.0, displacement, dx, dz);
    wave(base.xz, vec2(-0.74, -0.67), 0.055, 12.5, 2.1, displacement, dx, dz);
    wave(base.xz, vec2(-0.83, 0.56), 0.025, 8.0, 4.7, displacement, dx, dz);

    // U starts at the seawall. Differentiate the fade as well as the waves.
    float t = clamp(uv.x * 340.0 / 5.0, 0.0, 1.0);
    float fade = t * t * (3.0 - 2.0 * t);
    float fadeDx = 6.0 * t * (1.0 - t) / 5.0;
    vec3 tangentX = vec3(1.0, 0.0, 0.0) + fade * dx + fadeDx * displacement;
    vec3 tangentZ = vec3(0.0, 0.0, 1.0) + fade * dz;
    vNormal = normalize(cross(tangentZ, tangentX));
    vWorldPos = base + fade * displacement;
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorldPos, 1.0);
}
