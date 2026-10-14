precision highp float;

uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;
uniform float u_scroll;

float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x),
               mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p) {
    float value = 0., weight = .5;
    for (int i = 0; i < 5; i++) {
        value += weight * noise(p);
        p = p * 2.03 + vec2(19.1, 7.7);
        weight *= .5;
    }
    return value;
}
float bell(float x) { return exp(-x * x); }

void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    uv.y = 1. - uv.y;
    float aspect = u_resolution.x / u_resolution.y;
    float center = mix(.59, .5, smoothstep(.6, 1.2, aspect));
    vec2 p = vec2((uv.x - .5) * aspect + center, uv.y);
    p += u_pointer * vec2(.016, .009);
    p.y += u_scroll * .025;
    float t = u_time * .045;

    vec2 drift = vec2(t * .22, -t * .06);
    float broad = fbm(p * vec2(2.4, 4.1) + drift);
    float flow = fbm(p * vec2(3.2, 5.8) + vec2(broad * 1.8, t * .09));
    vec2 bent = p + vec2(flow * .19, broad * .13);
    float pigment = fbm(bent * vec2(11., 28.) - drift);
    float brush = noise(bent * vec2(90., 155.) + pigment * 3.);

    vec3 night = vec3(.022, .060, .112);
    vec3 blue = vec3(.065, .174, .316);
    vec3 cobalt = vec3(.102, .278, .481);
    vec3 mist = vec3(.380, .480, .575);

    // A dark mass frames the left; an opening behind the principal breaker
    // supplies the light. The brush fields remain free to drift within that form.
    float opening = bell((p.x - .83) * 2.3) * bell((p.y - .43) * 3.7);
    vec3 sky = mix(night, blue, smoothstep(.0, .68, p.y));
    sky = mix(sky, cobalt, opening * .65);
    float cloud = fbm(bent * vec2(2.8, 9.) + vec2(3., t * .13));
    float cloudEdge = smoothstep(.32, .69, cloud + pigment * .15);
    sky = mix(sky, mist, cloudEdge * opening * .76);
    float squall = smoothstep(.38, .76, flow + broad * .25);
    float leftBank = 1. - smoothstep(.25, .94, p.x);
    sky = mix(sky, night, squall * (.28 + leftBank * .47));
    sky += (pigment - .5) * vec3(.060, .090, .125);
    sky += (brush - .5) * vec3(.012, .019, .027) * (.3 + opening);

    // The horizon dissolves in a broad, uneven bank of spray.
    float horizon = .556 + (broad - .5) * .095 + (flow - .5) * .070;
    float seaMask = smoothstep(horizon - .045, horizon + .045, p.y);
    float depth = clamp((p.y - .53) / .47, 0., 1.);

    // One large, asymmetric breaker gives the smaller brush marks a structure.
    // Its crest pitches and crumbles instead of translating as a straight band.
    float waveX = .63 + sin(t * .32) * .035;
    float waveMass = bell((p.x - waveX) * 2.7);
    float crestY = .807 - .080 * p.x - .069 * bell((p.x - waveX) * 4.8);
    crestY += sin(p.x * 9. - t * .65) * .011 * waveMass;
    crestY += (fbm(vec2(p.x * 11. + t * .06, 7.)) - .5) * .040;
    float waveD = p.y - crestY;
    float waveZone = bell(waveD * 10.) * waveMass;

    vec2 water = vec2((p.x - .5) * (1.4 - depth * .55), p.y);
    water.y += sin(p.x * 3.3 + t * .55) * .020;
    water.y += (flow - .5) * .08;
    // Curl the pigment around the shoulder of the main wave.
    water.y += waveMass * bell(waveD * 12.) * .045;
    water.x += t * .10 + waveZone * (p.x - waveX) * .12;
    float swell = fbm(water * vec2(5.4, 18.) + broad * 2.);
    float stroke = fbm(water * vec2(16., 115.) + vec2(swell * 2.4, flow * 4.));
    float bristle = noise(water * vec2(65., 430.) + stroke * 2.);

    vec3 sea = mix(vec3(.025, .105, .181), cobalt, smoothstep(.25, .78, swell));
    sea += (stroke - .45) * vec3(.12, .22, .29);
    float backLight = bell((p.x - .82) * 3.) * (1. - depth);
    sea = mix(sea, vec3(.250, .354, .440), backLight * .18);

    // The green is a glaze on the translucent right-hand face of the breaker.
    // A blue-violet undercut gives that face weight and separates it from the foam.
    float face = bell((waveD - .042) * 26.) * waveMass;
    float undercut = bell((waveD - .098) * 29.) * waveMass;
    sea = mix(sea, vec3(.023, .064, .146), undercut * .64);
    sea = mix(sea, vec3(.035, .130, .217), face * .42);
    float green = face * bell((p.x - waveX - .14) * 5.5) * smoothstep(.30, .68, swell);
    sea = mix(sea, vec3(.143, .278, .258), green * .52);

    // Keep the original broken, interwoven strokes. Highlights gather around
    // the principal crest; the distant water and foreground stay subordinate.
    float crest = smoothstep(.56, .74, stroke + (swell - .5) * .5);
    float breakup = smoothstep(.30, .67, fbm(water * vec2(9., 32.) + 6.2));
    float foam = crest * breakup * smoothstep(.015, .15, depth);
    float principal = bell((waveD + (swell - .5) * .065) * 26.) * waveMass;
    float foamWeight = .30 + principal * .48;
    sea = mix(sea, vec3(.48, .62, .65), foam * foamWeight);
    // Wider sweeps from the loaded brush are broken by the same moving field.
    float spume = principal * smoothstep(.39, .74, stroke) * smoothstep(.38, .69, pigment + swell * .2);
    sea = mix(sea, vec3(.48, .58, .64), spume * .48);
    sea += (bristle - .5) * .034;

    vec3 color = mix(sky, sea, seaMask);
    float spray = bell((p.y - horizon) * 16.);
    color = mix(color, vec3(.22, .37, .46), spray * opening * pigment * .38);
    float shade = (1. - smoothstep(.0, .68, uv.x)) * (1. - smoothstep(.3, .66, uv.y));
    color = mix(color, night, shade * .32);
    color *= 1. - .16 * pow(abs(uv.x - .5) * 2., 2.);
    color += (hash(floor(gl_FragCoord.xy)) - .5) * .014;
    gl_FragColor = vec4(color, 1.);
}
