precision highp float;
precision highp int;

in vec3 vDir;

uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uZenithColor;
uniform vec3 uUpperColor;
uniform vec3 uMidColor;
uniform vec3 uLowerColor;
uniform vec3 uHorizonColor;
uniform vec3 uSunColor;

out vec4 fragColor;

float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

float clouds(vec2 p) {
    float density = 0.0;
    float weight = 0.54;
    for (int i = 0; i < 4; ++i) {
        density += weight * valueNoise(p);
        p = mat2(1.64, 1.23, -1.23, 1.64) * p + 7.3;
        weight *= 0.5;
    }
    return density;
}

void main() {
    vec3 dir = normalize(vDir);
    float h = max(dir.y, 0.0);
    vec3 sky = mix(uHorizonColor, uLowerColor, smoothstep(0.0, 0.12, h));
    sky = mix(sky, uMidColor, smoothstep(0.12, 0.27, h));
    sky = mix(sky, uUpperColor, smoothstep(0.27, 0.52, h));
    sky = mix(sky, uZenithColor, smoothstep(0.52, 0.96, h));

    float sunDistance = length(dir - uSunDir);
    float edge = max(fwidth(sunDistance) * 0.5, 0.0001);
    float disc = 1.0 - smoothstep(0.038 - edge, 0.038 + edge, sunDistance);
    float facing = max(dot(dir.xz, normalize(uSunDir.xz)), 0.0);
    float glow = pow(facing, 5.0) * (1.0 - smoothstep(0.0, 0.52, h));
    sky = mix(sky, uSunColor, 0.46 * glow);

    if (h > 0.025) {
        // Project onto a high cloud deck, stretching the strokes along the wind.
        vec2 stretch = vec2(1.65, 3.4);
        vec2 p = (dir.xz / (h + 0.12) - uTime * vec2(0.009, 0.002)) * stretch;
        float density = clouds(p);
        float cover = smoothstep(0.53, 0.66, density) * smoothstep(0.025, 0.15, h);
        if (cover > 0.0) {
            vec2 towardSun = uSunDir.xz * (h + 0.12) - dir.xz * (uSunDir.y + 0.12);
            float lit = density - clouds(p + towardSun * stretch * 0.19);
            float rim = smoothstep(0.015, 0.14, lit);
            vec3 shade = mix(uUpperColor, uMidColor, 0.46);
            vec3 peach = mix(uLowerColor, uSunColor, 0.64);
            vec3 cloud = mix(shade, peach, 0.2 * facing + 0.8 * rim);
            sky = mix(sky, cloud, cover * (0.36 + 0.32 * rim));
        }
    }

    float mie = 0.42 * exp(-6.0 * sunDistance) + 0.68 * exp(-26.0 * sunDistance);
    sky += uSunColor * mie;
    fragColor = vec4(mix(sky, uSunColor * 2.6, disc), 1.0);
}
