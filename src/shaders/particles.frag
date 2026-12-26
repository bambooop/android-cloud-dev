precision highp float;
precision highp int;

in vec2 vUv;
in vec4 vColorAlpha;
in float vPhase;

uniform float uShapeMode;

out vec4 fragColor;

vec4 petal(vec2 p) {
    float bend = sin(vPhase);
    p.x -= 0.09 * bend * (1.0 - p.y * p.y);
    float width = (0.57 + 0.07 * cos(vPhase)) * (1.0 + 0.28 * p.y);
    float oval = length(p / vec2(width, 0.91)) - 1.0;
    float notch = p.y - 0.70 - abs(p.x) * 1.35;
    float d = max(oval, notch);
    float aa = clamp(0.55 * fwidth(d), 0.025, 0.16);
    float alpha = 1.0 - smoothstep(-aa, aa, d);
    float rim = smoothstep(-0.19, 0.0, d);
    vec3 color = vColorAlpha.rgb * mix(vec3(0.96, 0.63, 0.75), vec3(1.0), vUv.y);
    color = mix(color, vec3(1.0, 0.78, 0.60), rim * 0.52);
    return vec4(color, alpha);
}

vec4 flame(vec2 p) {
    p.x *= 1.35 + 0.31 * sin(vPhase) + 0.29 * p.y;
    float r2 = dot(p, p);
    float core = exp(-14.0 * r2);
    float glow = exp(-3.8 * r2);
    float alpha = (1.0 - smoothstep(0.62, 1.0, r2)) * (0.78 * glow + 0.22 * core);
    vec3 color = vColorAlpha.rgb * (0.85 + 0.95 * glow) + vec3(1.55 * core);
    return vec4(color, alpha);
}

void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec4 shape = uShapeMode < 0.5 ? petal(p) : flame(p);
    shape.a *= vColorAlpha.a;
    if (shape.a < 0.001) discard;
    fragColor = shape;
}
