set -eu
for vertex in src/shaders/*.vert; do
  glslangValidator -l "$vertex" "${vertex%.vert}.frag"
done
{
  echo 'precision highp float;'
  cat src/shaders/rim.glsl
  echo 'void main() { gl_FragColor = vec4(sunlightRim(vec3(1.),vec3(1.),vec3(1.),vec3(1.)),1.); }'
} | glslangValidator --stdin -S frag
