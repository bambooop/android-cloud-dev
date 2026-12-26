precision highp float;
attribute vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
varying vec3 world;
void main() {
  world = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
}
