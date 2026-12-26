precision highp float;
precision highp int;

in vec3 position;
in vec2 uv;
in vec4 aInstPosScale;
in vec4 aInstColorAlpha;
in vec2 aInstRotPhase;

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

out vec2 vUv;
out vec4 vColorAlpha;
out float vPhase;

void main() {
    vec3 right = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x);
    vec3 up = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
    float c = cos(aInstRotPhase.x);
    float s = sin(aInstRotPhase.x);
    vec2 offset = mat2(c, s, -s, c) * position.xy * aInstPosScale.w;
    vec3 center = aInstPosScale.xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(center + right * offset.x + up * offset.y, 1.0);
    vUv = uv;
    vColorAlpha = aInstColorAlpha;
    vPhase = aInstRotPhase.y;
}
