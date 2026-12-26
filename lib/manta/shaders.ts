import * as THREE from 'three';
import { MANTA_TEX_BOUNDS } from './geometry';

/**
 * Octo-Silk inspired soft portrait ShaderMaterial for the skinned manta body.
 * Evaluates seamless dual-planar rest-pose mapping, crisp dorsal/ventral rim wrap,
 * brow hood over the eyes, soft pink cheeks, and velvet silk portrait lighting.
 */
export function createMantaBodyMaterial(
  dorsalMap: THREE.Texture,
  ventralMap: THREE.Texture,
  palette: 'original' | 'pearl' = 'original',
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDorsalMap: { value: dorsalMap },
      uVentralMap: { value: ventralMap },
      uPearl: { value: palette === 'pearl' ? 1 : 0 },
      uTexBounds: {
        value: new THREE.Vector4(
          MANTA_TEX_BOUNDS.xMin,
          MANTA_TEX_BOUNDS.xMax - MANTA_TEX_BOUNDS.xMin,
          MANTA_TEX_BOUNDS.zMax,
          MANTA_TEX_BOUNDS.zMax - MANTA_TEX_BOUNDS.zMin,
        ),
      },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aBodyCoord;
      varying vec3 vNormalView;
      varying vec3 vRestPos;
      varying vec3 vBodyCoord;

      #include <common>
      #include <skinning_pars_vertex>

      void main() {
        vRestPos = position;
        vBodyCoord = aBodyCoord;

        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>

        vNormalView = normalize(normalMatrix * objectNormal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDorsalMap;
      uniform sampler2D uVentralMap;
      uniform float uPearl;
      uniform vec4 uTexBounds;

      varying vec3 vNormalView;
      varying vec3 vRestPos;
      varying vec3 vBodyCoord;

      vec3 srgbToLinear(vec3 c) {
        return mix(
          c / 12.92,
          pow((c + 0.055) / 1.055, vec3(2.4)),
          step(vec3(0.04045), c)
        );
      }

      void main() {
        float u = vBodyCoord.x;
        float cLat = vBodyCoord.y;
        float sVert = vBodyCoord.z;

        // Rest-pose planar UV (zero distortion, locked to skin through bone motion)
        vec2 texUv = vec2(
          (vRestPos.x - uTexBounds.x) / uTexBounds.y,
          1.0 - (uTexBounds.z - vRestPos.z) / uTexBounds.w
        );
        texUv = clamp(texUv, 0.002, 0.998);

        vec3 dorsalSrgb = texture2D(uDorsalMap, texUv).rgb;
        vec3 ventralSrgb = texture2D(uVentralMap, texUv).rgb;

        // Dorsal-to-ventral color border matching the reference manta:
        // - Wraps darker blue slightly under the wing edges & curled tips
        // - Curves down softly as a cute blue brow hood right around the eyes
        // - Keeps the lower front face (cheeks + smile) and broad belly bright periwinkle
        float absX = abs(vRestPos.x);
        float isFrontFace = (1.0 - smoothstep(0.06, 0.14, u)) * (1.0 - smoothstep(0.32, 0.58, absX));
        float isWingTip = smoothstep(1.65, 2.35, absX) * (1.0 - smoothstep(0.45, 0.58, u));
        float isTail = smoothstep(0.60, 0.70, u);
        float isPelvic = smoothstep(0.51, 0.56, u) * (1.0 - smoothstep(0.60, 0.65, u));

        // Rim threshold in sVert (-1 ventral center, 0 outer rim, +1 dorsal center):
        // Negative threshold means darker blue wraps neatly over the outer edge!
        float rimThreshold = -0.14;
        // On outer curled wingtips, wrap darker blue a bit more warmly
        rimThreshold = mix(rimThreshold, -0.34, isWingTip);
        // On pelvic lobes, crisp dark-blue outer rim
        rimThreshold = mix(rimThreshold, -0.22, isPelvic);
        // On the tail, dark-blue top & sides with a slender periwinkle underside stripe
        rimThreshold = mix(rimThreshold, -0.20, isTail);
        // On the front face: gentle smooth brow curve arching softly above the smile and under the eyes
        float smileArch = 0.16 - 0.14 * smoothstep(0.0, 0.38, absX);
        rimThreshold = mix(rimThreshold, smileArch, isFrontFace);

        float dorsalMask = smoothstep(rimThreshold - 0.048, rimThreshold + 0.048, sVert);
        vec3 baseSrgb = mix(ventralSrgb, dorsalSrgb, dorsalMask);

        // Subtle crisp darker-indigo trim right along the dorsal edge transition
        float borderBand = exp(-pow((sVert - rimThreshold) / 0.055, 2.0)) * (1.0 - isFrontFace * 0.6);
        baseSrgb = mix(baseSrgb, vec3(0.28, 0.36, 0.60), borderBand * 0.22);
        // Pearl material remap preserves the original hand-painted luminance,
        // dorsal/ventral boundary, markings and cheek expression.
        float pigmentLum = dot(baseSrgb, vec3(.2126,.7152,.0722));
        vec3 pearl = mix(vec3(.49,.68,.70),vec3(.91,.95,.95),smoothstep(.08,.87,pigmentLum));
        baseSrgb = mix(baseSrgb, pearl, uPearl);

        // Soft pastel-pink oval cheeks (#F4B7D2) nestled directly below each eye on the periwinkle front face
        float cheekZone = (1.0 - smoothstep(0.09, 0.17, u)) * (1.0 - dorsalMask * 0.85);
        vec2 cheekDeltaL = vec2((vRestPos.x + 0.345) / 0.112, (vRestPos.y + 0.010) / 0.064);
        vec2 cheekDeltaR = vec2((vRestPos.x - 0.345) / 0.112, (vRestPos.y + 0.010) / 0.064);
        float cheekL = exp(-1.7 * dot(cheekDeltaL, cheekDeltaL));
        float cheekR = exp(-1.7 * dot(cheekDeltaR, cheekDeltaR));
        float cheek = clamp(cheekL + cheekR, 0.0, 1.0) * cheekZone * smoothstep(0.62, 0.82, vRestPos.z);
        vec3 pinkCheekSrgb = vec3(0.965, 0.725, 0.835);
        baseSrgb = mix(baseSrgb, pinkCheekSrgb, cheek * 0.90);

        // Convert to linear space and apply Octo-Silk portrait studio shading
        vec3 C = srgbToLinear(baseSrgb);
        vec3 n = normalize(vNormalView);
        float f = clamp(n.z, 0.0, 1.0);
        vec3 light = normalize(vec3(-0.65, 0.88, 0.68));
        float h = clamp(0.5 + 0.5 * dot(n, light), 0.0, 1.0);

        vec3 diff =
          vec3(0.16, 0.22, 0.38) +
          vec3(0.88, 0.82, 0.72) * pow(h, 1.72) +
          vec3(0.10, 0.12, 0.145) * max(n.x, 0.0);

        vec3 halfv = normalize(light + vec3(0.0, 0.0, 1.0));
        float rim = pow(1.0 - f, 2.3);

        vec3 col = C * diff;
        // Soft silky specular + secondary studio bounce + cool velvet rim sheen
        col += 0.026 * pow(max(0.0, dot(n, halfv)), 16.0);
        col += vec3(0.13, 0.18, 0.26) * pow(max(dot(n, normalize(vec3(0.84, 0.79, -0.18))), 0.0), 5.0);
        col += rim * vec3(0.075, 0.098, 0.13);

        gl_FragColor = vec4(pow(max(vec3(0.0), col), vec3(0.455)), 1.0);
      }
    `,
  });
}

/**
 * Glossy black eye dome shader: deep obsidian ink with crisp glossy studio highlights.
 */
export function createGlossyEyeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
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
        vec3 n = normalize(vNormalView);
        vec3 light = normalize(vec3(-0.55, 0.78, 0.85));
        vec3 halfv = normalize(light + vec3(0.0, 0.0, 1.0));
        float spec = pow(max(0.0, dot(n, halfv)), 58.0);
        float broad = pow(max(0.0, dot(n, halfv)), 14.0);
        float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);

        vec3 col = vec3(0.004, 0.006, 0.014);
        col += vec3(0.05, 0.07, 0.12) * broad;
        col += vec3(0.48, 0.54, 0.65) * spec;
        col += vec3(0.05, 0.07, 0.11) * rim;

        gl_FragColor = vec4(pow(max(vec3(0.0), col), vec3(0.455)), 1.0);
      }
    `,
  });
}

/**
 * Clean bright white sclera / catchlight shader matching Octo-Silk brightness.
 */
export function createWhiteHighlightMaterial(tint = 0xffffff): THREE.ShaderMaterial {
  const c = new THREE.Color(tint);
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: c },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      void main() {
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec3 vNormalView;
      void main() {
        vec3 n = normalize(vNormalView);
        float soft = 0.88 + 0.12 * clamp(n.z, 0.0, 1.0);
        gl_FragColor = vec4(uColor * soft, 1.0);
      }
    `,
  });
}

/**
 * Dark-navy velvet ink material for closed blink eyelids and the tiny smile.
 */
export function createVelvetInkMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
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
        vec3 n = normalize(vNormalView);
        float shade = 0.72 + 0.28 * clamp(dot(n, normalize(vec3(-0.4, 0.7, 0.8))), 0.0, 1.0);
        vec3 col = vec3(0.015, 0.028, 0.068) * shade;
        gl_FragColor = vec4(pow(max(vec3(0.0), col), vec3(0.455)), 1.0);
      }
    `,
  });
}

/**
 * Soft radial purple-indigo studio contact shadow disc (matching Octo-Silk viewer.js).
 */
export function createStudioShadowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.34 },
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
        float a = uOpacity * exp(-4.8 * dot(p, p));
        gl_FragColor = vec4(0.16, 0.10, 0.34, a);
      }
    `,
  });
}
