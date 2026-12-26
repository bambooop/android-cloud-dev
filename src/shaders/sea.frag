precision highp float;
uniform float clockTime;
uniform float evening;
uniform vec3 cameraPosition;
uniform float farClip;
uniform sampler2D grain;
varying vec3 world;
void main() {
  vec2 point = world.xz;
  vec3 eye = normalize(cameraPosition - world);
  float dist = length(cameraPosition - world);
  float tick = clockTime * 0.63;
  vec2 drift = vec2(tick * 0.007, tick * 0.003);
  vec2 noise = vec2(texture2D(grain, point * 0.003 + drift).r,
                    texture2D(grain, point.yx * 0.005 - drift).r);
  vec2 wave = vec2(sin(dot(point,vec2(1.63,2.1)) + tick + noise.x * 2.0),
                   sin(dot(point,vec2(-0.74,3.8)) - tick * 1.7 + noise.y * 3.0));
  vec2 slope = 0.064 * wave + (noise - 0.5) * 0.23;
  slope.y += 0.052 * sin(point.y * 10.1 + noise.x * 7.0 + tick * 2.4) * (1.0-smoothstep(30.0,98.0,dist));
  vec3 normal = normalize(vec3(slope.x,1.0,slope.y));
  vec3 sun = normalize(mix(vec3(0.48,0.88,-0.32),vec3(0.07,0.16,-1.0),evening));
  float fresnel = pow(1.0-clamp(dot(eye,normal),0.0,1.0),3.0);
  float shore = abs(point.y + 75.0);
  float shallow = 1.0-smoothstep(0.0,14.0,shore + noise.x * 3.0);
  vec3 deep = mix(vec3(0.025,0.46,0.73),vec3(0.23,0.23,0.46),evening);
  vec3 haze = mix(vec3(0.79,0.91,1.0),vec3(1.0,0.68,0.52),evening);
  vec3 water = mix(deep, vec3(0.22,0.89,0.84), shallow * (1.0-0.7*evening));
  water = mix(water,haze,0.12 + fresnel * 0.75) + slope.y * 0.46;
  float reflection = max(0.0,dot(reflect(-eye,normal),sun));
  float path = pow(max(0.0,dot(normalize(-eye.xz+0.0001),normalize(sun.xz))),18.0);
  water += vec3(1.0,0.78,0.41) * (pow(reflection,164.0) * 1.8 + path * evening * (0.25 + 0.31*wave.y));
  float foam = 1.0-smoothstep(0.12,0.48,abs(shore - 0.97 - 0.39*wave.x - 0.38*sin(tick)));
  water += vec3(0.78,0.96,1.0) * foam * noise.y;
  float glint = smoothstep(0.88,0.99,reflection)*smoothstep(0.52,0.86,noise.x);
  water += mix(vec3(0.76,0.92,1.0),vec3(1.0,0.62,0.31),evening)*glint;
  gl_FragColor = vec4(mix(water,haze,smoothstep(farClip*0.39,farClip*0.97,dist)),1.0);
}
