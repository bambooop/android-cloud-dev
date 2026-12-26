precision highp float;
varying vec3 ray;
uniform sampler2D grain;
uniform float evening;
uniform float clockTime;
void main() {
  vec3 dir = normalize(ray);
  float altitude = clamp(dir.y, 0.0, 1.0);
  vec3 sun = normalize(mix(vec3(0.48,0.88,-0.32),vec3(0.07,0.16,-1.0),evening));
  float angle = max(dot(dir,sun),0.0);
  vec3 horizon = mix(vec3(0.84,0.95,1.0),vec3(1.0,0.79,0.57),evening);
  vec3 zenith = mix(vec3(0.045,0.49,0.96),vec3(0.46,0.25,0.48),evening);
  vec3 sky = mix(horizon,zenith,1.0-exp(-altitude*5.1));
  sky += vec3(0.32,0.05,0.0)*evening*pow(angle,8.0);
  vec2 point = dir.xz / (altitude+0.08)*0.012 + vec2(clockTime*0.00012,0.37);
  float density = 0.0;
  float edge = 0.0;
  float weight = 0.54;
  for(int octave=0;octave<5;octave++) {
    density += texture2D(grain,point).r*weight;
    edge += texture2D(grain,point+vec2(0.001,0.001)).r*weight;
    point = mat2(1.72,1.19,-1.19,1.72)*point;
    weight *= 0.51;
  }
  float cover = smoothstep(0.565-0.085*evening,0.626,density)*smoothstep(0.0,0.125,altitude);
  vec3 cloud = mix(vec3(0.69,0.83,0.97),vec3(0.78,0.51,0.63),evening);
  cloud = mix(cloud,mix(vec3(1.0),vec3(1.0,0.87,0.72),evening),smoothstep(-0.12,0.08,density-edge+0.64-density*0.95));
  sky = mix(sky,cloud,cover);
  float veil = texture2D(grain,dir.xz/(altitude+0.12)*vec2(0.008,0.024)-clockTime*0.00017).r;
  sky = mix(sky,vec3(1.0,0.62,0.43),evening*0.28*smoothstep(0.39,0.91,veil));
  sky += vec3(1.0,0.66,0.26)*evening*0.35*pow(angle,24.0)*(1.0-smoothstep(0.02,0.28,abs(cover-0.45)));
  sky += (vec3(1.0,0.8,0.46)*0.53*pow(angle,84.0)+smoothstep(0.99957,0.99972,angle))*(1.0-cover*0.52);
  gl_FragColor = vec4(sky,1.0);
}
