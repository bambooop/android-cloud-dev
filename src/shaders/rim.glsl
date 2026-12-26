vec3 sunlightRim(vec3 normalDir, vec3 viewDir, vec3 lightDir, vec3 lightTint) {
  float edge = 1.0 - clamp(dot(viewDir, normalDir), 0.0, 1.0);
  float wrap = smoothstep(-0.45, 0.76, dot(normalDir, lightDir));
  return lightTint * (0.023 + 0.29 * wrap) * edge * edge * edge;
}
