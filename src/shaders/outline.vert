precision highp float;
precision highp int;

in vec3 position;
in vec3 normal;

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uThickness;
uniform float uMaxDistance;

out float vCamDist;

void main() {
    mat4 modelView = viewMatrix * modelMatrix;
    vec4 viewPos = modelView * vec4(position, 1.0);
    vCamDist = length(viewPos.xyz);
    // Part hierarchies may contain non-uniform scales.
    vec3 viewNormal = normalize(transpose(inverse(mat3(modelView))) * normal);
    // uThickness is the hull width in world units at a 4 m reference distance.
    float depth = clamp(-viewPos.z, 0.0, uMaxDistance);
    viewPos.xyz += viewNormal * uThickness * (0.10 + 0.225 * depth);
    gl_Position = projectionMatrix * viewPos;
}
