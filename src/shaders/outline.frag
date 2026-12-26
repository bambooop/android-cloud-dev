precision highp float;
precision highp int;

in float vCamDist;

uniform vec3 uOutlineColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

out vec4 fragColor;

void main() {
    float fog = clamp((vCamDist - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
    fragColor = vec4(mix(uOutlineColor, uFogColor, fog), 1.0);
}
