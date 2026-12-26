import * as THREE from 'three';

export interface ToonMaterialOptions {
  baseColor: number;
  shadowColor: number;
  highlightColor: number;
  rimColor?: number;
  rimStrength?: number;
  rimPower?: number;
  side?: THREE.Side;
  rippleAmp?: number;
}

const CLOTH_RIPPLE_GLSL = /* glsl */ `
  vec3 applyClothRipple(vec3 pos, float hemW, float timeSec, float amp, vec3 streamDir) {
    if (hemW <= 0.0001) return pos;
    vec3 disp = vec3(0.0);
    if (amp > 0.0001) {
      float w1 = sin(timeSec * 2.75 + pos.x * 4.4 + pos.z * 3.6);
      float w2 = cos(timeSec * 4.35 - pos.x * 6.8 + pos.z * 4.8);
      float w3 = sin(timeSec * 1.65 - pos.y * 2.5);
      disp += vec3(
        (w1 * 0.62 + w2 * 0.28 + w3 * 0.20) * amp * hemW,
        (w2 * 0.24 - w1 * 0.14) * amp * hemW,
        (w2 * 0.56 - w1 * 0.34) * amp * hemW
      );
    }
    disp += streamDir * (hemW * hemW);
    return pos + disp;
  }
`;

/**
 * Stylized 3-band cel/toon ShaderMaterial with crisp shadow stepping,
 * refined emerald-green rim illumination, and optional vertex-shader cloak rippling & streaming.
 */
export function createToonMaterial(
  opts: ToonMaterialOptions,
): THREE.ShaderMaterial {
  const rimColor = opts.rimColor ?? 0x42ffa0;
  return new THREE.ShaderMaterial({
    side: opts.side ?? THREE.FrontSide,
    uniforms: {
      uBaseColor: { value: new THREE.Color(opts.baseColor) },
      uShadowColor: { value: new THREE.Color(opts.shadowColor) },
      uHighlightColor: { value: new THREE.Color(opts.highlightColor) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uAmbientColor: { value: new THREE.Vector3(0.025, 0.055, 0.052) },
      uRimStrength: { value: opts.rimStrength ?? 0.68 },
      uRimPower: { value: opts.rimPower ?? 2.35 },
      uTime: { value: 0 },
      uRippleAmp: { value: opts.rippleAmp ?? 0 },
      uStreamDir: { value: new THREE.Vector3(0, 0, 0) },
    },
    vertexShader: /* glsl */ `
      attribute float aHemWeight;
      uniform float uTime;
      uniform float uRippleAmp;
      uniform vec3 uStreamDir;
      varying vec3 vNormalView;
      varying vec3 vWorldPos;
      ${CLOTH_RIPPLE_GLSL}

      void main() {
        vec3 displaced = applyClothRipple(position, aHemWeight, uTime, uRippleAmp, uStreamDir);
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uShadowColor;
      uniform vec3 uHighlightColor;
      uniform vec3 uRimColor;
      uniform vec3 uAmbientColor;
      uniform float uRimStrength;
      uniform float uRimPower;

      varying vec3 vNormalView;
      varying vec3 vWorldPos;

      void main() {
        vec3 n = normalize(vNormalView);
        if (!gl_FrontFacing) n = -n;

        // Key light from upper-front-left so faceted hood & scythe planes read crisply
        vec3 keyDir = normalize(vec3(-0.38, 0.72, 0.58));
        float ndl = dot(n, keyDir);

        // Crisp 3-band stylized toon ramp
        float bandMid = smoothstep(-0.18, -0.04, ndl);
        float bandHi = smoothstep(0.46, 0.58, ndl);

        vec3 col = mix(uShadowColor, uBaseColor, bandMid);
        col = mix(col, uHighlightColor, bandHi * 0.82);

        // Subtle misty teal-slate ambient bounce on upward facets
        col += uAmbientColor * clamp(n.y * 0.5 + 0.5, 0.0, 1.0);

        // Refined, razor-crisp emerald rim light hugging only the silhouette edge
        float fresnel = pow(1.0 - clamp(abs(n.z), 0.0, 1.0), uRimPower);
        vec3 rimLightA = normalize(vec3(0.72, 0.58, -0.22));
        vec3 rimLightB = normalize(vec3(-0.78, 0.32, -0.22));
        float dirRim =
          smoothstep(0.18, 0.72, dot(n, rimLightA)) * 0.80 +
          smoothstep(0.24, 0.76, dot(n, rimLightB)) * 0.62;
        float rimBand = smoothstep(0.36, 0.68, fresnel * (0.45 + 0.85 * dirRim));
        float softRim = pow(1.0 - clamp(abs(n.z), 0.0, 1.0), uRimPower + 1.2) * 0.16;

        col += uRimColor * (rimBand * uRimStrength + softRim * uRimStrength);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Inverted-hull dark ink outline ShaderMaterial extruded along smooth averaged
 * vertex normals (aOutlineNormal) so faceted edges never separate.
 */
export function createOutlineMaterial(
  thickness = 0.024,
  color = 0x05080b,
  rippleAmp = 0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uRippleAmp: { value: rippleAmp },
      uStreamDir: { value: new THREE.Vector3(0, 0, 0) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOutlineNormal;
      attribute float aHemWeight;
      uniform float uThickness;
      uniform float uTime;
      uniform float uRippleAmp;
      uniform vec3 uStreamDir;
      ${CLOTH_RIPPLE_GLSL}

      void main() {
        vec3 basePos = applyClothRipple(position, aHemWeight, uTime, uRippleAmp, uStreamDir);
        vec3 n = length(aOutlineNormal) > 0.01 ? normalize(aOutlineNormal) : normalize(normal);
        vec3 displaced = basePos + n * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
}

/**
 * Live Stage 2+ visor ShaderMaterial displaying the scrolling-code eye CanvasTexture
 * cleanly on the recessed curved face screen without tone-mapping washout.
 */
export function createFaceScreenTextureMaterial(
  texture: THREE.Texture,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        gl_FragColor = vec4(tex.rgb, 1.0);
      }
    `,
  });
}

/**
 * Recessed pitch-black curved face screen inside the hood with subtle
 * green ambient bleed radiating softly around the two tall oval eyes.
 */
export function createFaceScreenMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        // Soft screen glow bleed centered around left & right eye positions
        vec2 dL = (vUv - vec2(0.36, 0.52)) * vec2(2.6, 1.7);
        vec2 dR = (vUv - vec2(0.64, 0.52)) * vec2(2.6, 1.7);
        float glow = exp(-2.4 * dot(dL, dL)) + exp(-2.4 * dot(dR, dR));

        vec3 base = vec3(0.014, 0.022, 0.024);
        vec3 screenGlow = vec3(0.06, 0.34, 0.20) * clamp(glow, 0.0, 1.0) * 0.45;
        // Faint glossy CRT screen curvature reflection
        vec3 n = normalize(vNormalView);
        float sheen = pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.5, 0.9)))), 22.0) * 0.05;
        gl_FragColor = vec4(base + screenGlow + vec3(0.08, 0.16, 0.13) * sheen, 1.0);
      }
    `,
  });
}

/**
 * Stage 1 glowing tall oval green eyes with crisp digital code-line texture hints
 * (will upgrade seamlessly to live scrolling CanvasTexture in Stage 2).
 */
export function createEyeGlowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float dist = length(centered);

        // Digital horizontal scanlines & crisp static glyph-bars hint matching reference art
        float row = floor(vUv.y * 26.0);
        float col = floor(vUv.x * 11.0);
        float cell = step(0.28, hash(vec2(col, row)));
        float scanline = 0.74 + 0.26 * step(0.22, fract(vUv.y * 26.0));
        float glyphHighlight = cell * 0.28;

        // Luminous emerald-mint core fading softly toward deep neon green edge
        float core = clamp(1.0 - dist * 0.68, 0.0, 1.0);
        vec3 outerGreen = vec3(0.10, 0.78, 0.42);
        vec3 brightGreen = vec3(0.42, 1.0, 0.68);
        vec3 whiteCore = vec3(0.86, 1.0, 0.92);

        vec3 colOut = mix(outerGreen, brightGreen, core);
        colOut = mix(colOut, whiteCore, glyphHighlight * core * 0.85);
        colOut *= scanline;

        gl_FragColor = vec4(colOut, 1.0);
      }
    `,
  });
}

/**
 * Emissive neon-green glow material for the glowing chipped notches on the scythe blade.
 */
export function createChipGlowMaterial(ice = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      void main() {
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalView;
      void main() {
        float facing = clamp(abs(normalize(vNormalView).z), 0.0, 1.0);
        vec3 col = mix(${ice ? 'vec3(0.55, 0.72, 0.80)' : 'vec3(0.18, 0.92, 0.50)'}, ${ice ? 'vec3(0.75, 0.89, 0.95)' : 'vec3(0.75, 1.0, 0.86)'}, facing * 0.75);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Soft moody emerald-dark floating ground shadow disc beneath the hovering Reaper Bot.
 */
export function createReaperShadowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.42 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float a = uOpacity * exp(-4.5 * dot(p, p));
        gl_FragColor = vec4(0.02, 0.09, 0.08, a);
      }
    `,
  });
}
