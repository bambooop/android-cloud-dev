precision highp float;
precision highp int;

in vec3 position;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

out vec3 vDir;

void main() {
    vDir = normalize(mat3(modelMatrix) * position);
    vec4 clip = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
    // Keep the camera-centered sphere at the far plane on every quality tier.
    gl_Position = clip.xyww;
}
