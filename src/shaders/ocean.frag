precision highp float;
precision highp int;

in vec3 vWorldPos;
in vec3 vNormal;
in vec2 vUv;

uniform float uTime;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uDeepColor;
uniform vec3 uMidColor;
uniform vec3 uShallowColor;
uniform vec3 uFoamColor;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSkyZenithColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uSeawallX;

out vec4 fragColor;

// Fade out waves whose phase changes too quickly across a screen pixel.
float ripple(float phase) {
    return sin(phase) * (1.0 - smoothstep(1.4, 4.2, fwidth(phase)));
}

float shoreFoam(float shore, float z) {
    float surge = 0.34 * sin(z * 0.84 + uTime * 1.6)
                + 0.14 * sin(z * 2.7 - uTime * 1.3);
    float detail = sin(z * 6.3 + shore * 3.2 + uTime * 2.1);
    float waterline = 0.44 + 0.21 * sin(uTime * 1.8) + 0.48 * surge;
    float edge = shore - waterline + 0.05 * detail;
    float wash = 1.0 - smoothstep(-0.12, 0.06, edge);
    float phase = (shore + surge + detail * 0.08) * 3.9 + uTime * 2.3;
    float bands = smoothstep(0.79, 0.97, sin(phase));
    float breaks = smoothstep(-0.42, 0.48, sin(2.2 * z + uTime) + detail * 0.45);
    return max(wash, bands * breaks * (1.0 - smoothstep(0.6, 4.5, shore)));
}

void main() {
    vec3 toCamera = uCameraPos - vWorldPos;
    float distanceToCamera = length(toCamera);
    vec3 viewDir = toCamera / max(distanceToCamera, 0.0001);
    float shore = max(vWorldPos.x - uSeawallX, 0.0);
    vec3 water = mix(uShallowColor, uMidColor, smoothstep(0.0, 21.0, shore));
    water = mix(water, uDeepColor, smoothstep(14.0, 76.0, shore));

    vec2 p = vWorldPos.xz;
    float warp = sin(dot(p, vec2(0.86, 1.43)) + uTime * 1.1);
    float a = ripple(dot(p, vec2(4.5, -2.7)) + warp + uTime * 2.7);
    float b = ripple(dot(p, vec2(2.9, 5.7)) - warp + uTime * 3.2);
    float c = ripple(dot(p, vec2(10.3, -9.1)) + 1.8 * warp + uTime * 4.1);
    vec2 slopes = vec2(0.037 * a + 0.024 * b, 0.042 * b - 0.026 * a)
                + vec2(0.032, -0.029) * c;
    vec3 n = normalize(vNormal + vec3(slopes.x, 0.0, slopes.y));
    float fresnel = pow(1.0 - clamp(dot(viewDir, n), 0.0, 1.0), 4.0);
    vec3 reflected = reflect(-viewDir, n);
    vec3 sky = mix(uSkyHorizonColor, uSkyZenithColor, smoothstep(0.0, 0.82, reflected.y));
    vec3 rgb = mix(water, sky, 0.09 + 0.62 * fresnel);

    // Narrow across the sun's azimuth, broader vertically to catch tilted facets.
    vec2 sunAxis = normalize(uSunDir.xz);
    float across = dot(reflected.xz, vec2(-sunAxis.y, sunAxis.x));
    float forward = smoothstep(0.48, 0.95, dot(reflected.xz, sunAxis));
    float path = forward * exp(-28.0 * across * across);
    float tilt = reflected.y - uSunDir.y;
    rgb = mix(rgb, uSunColor, 0.46 * path * exp(-9.0 * tilt * tilt));
    float alignment = path * exp(-64.0 * tilt * tilt);
    float facets = 0.52 * a + 0.33 * b + 0.42 * c;
    float glint = smoothstep(0.56, 0.88, alignment) * smoothstep(0.04, 0.51, facets);
    rgb = mix(rgb, uSunColor * 2.4, glint);

    float crest = smoothstep(0.114, 0.14, vWorldPos.y + 1.15 + 0.026 * facets);
    crest *= smoothstep(0.18, 0.54, facets);
    float foam = 0.0;
    if (shore < 4.5) {
        foam = shoreFoam(shore, vUv.y * 480.0);
    }
    rgb = mix(rgb, uFoamColor, max(0.92 * foam, 0.73 * crest));
    float fog = clamp((distanceToCamera - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
    fragColor = vec4(mix(rgb, uFogColor, fog), 1.0);
}
