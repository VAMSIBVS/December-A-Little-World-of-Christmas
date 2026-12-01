import * as THREE from 'three';

export function createNightSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAuroraStrength: { value: 0.12 },
      uMoonBoost: { value: 0.0 },
      uQuality: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAuroraStrength;
      uniform float uMoonBoost;
      uniform float uQuality;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 horizon = vec3(0.085, 0.155, 0.285);
        vec3 midSky  = vec3(0.032, 0.065, 0.140);
        vec3 zenith  = vec3(0.012, 0.022, 0.060);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.36, h));
        col = mix(col, zenith, smoothstep(0.32, 0.92, h));

        // Gentle atmospheric brightening around the moon quadrant during Moonlight Glow event
        vec3 moonDir = normalize(vec3(-26.0, 24.0, -58.0));
        float moonAlign = max(0.0, dot(dir, moonDir));
        float moonHalo = pow(moonAlign, 5.5) * 0.22 + pow(moonAlign, 20.0) * 0.24;
        col += vec3(0.32, 0.48, 0.78) * moonHalo * (0.28 + uMoonBoost * 1.15);

        // Flowing northern lights atmospheric glow band across sky dome
        float band = smoothstep(0.12, 0.38, h) * (1.0 - smoothstep(0.46, 0.88, h));
        float wave1 = noise(vec2(dir.x * 3.1 + uTime * 0.035, dir.z * 2.5 - uTime * 0.022));
        float wave2 = noise(vec2(dir.x * 6.2 - uTime * 0.028, dir.z * 4.8 + uTime * 0.018));
        float wave3 = uQuality > 0.5 ? noise(vec2(dir.x * 10.5 + uTime * 0.04, dir.z * 8.0)) : 0.5;
        float curtain = smoothstep(0.38, 0.88, wave1 * 0.55 + wave2 * 0.32 + wave3 * 0.18) * band;

        vec3 greenCol = vec3(0.10, 0.78, 0.55);
        vec3 tealCol  = vec3(0.08, 0.64, 0.72);
        vec3 blueCol  = vec3(0.18, 0.42, 0.84);
        vec3 violetCol = vec3(0.48, 0.27, 0.76);

        vec3 auroraCol = mix(greenCol, tealCol, smoothstep(0.25, 0.65, wave2));
        auroraCol = mix(auroraCol, blueCol, smoothstep(0.36, 0.72, h));
        auroraCol = mix(auroraCol, violetCol, smoothstep(0.58, 0.92, wave3) * 0.48);

        col += auroraCol * curtain * (0.14 + uAuroraStrength * 0.95);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createSnowParticleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uGoldTint: { value: 0.0 },
      uSnowType: { value: 0.0 }, // 0 = soft snowflakes, 1 = soft rounded snowballs
    },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      uniform float uSnowType;

      attribute float aSize;
      attribute float aPhase;
      attribute float aAlpha;

      varying float vAlpha;
      varying float vPhase;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float dist = max(1.0, -mvPosition.z);
        float sizeMul = mix(1.0, 1.24, uSnowType);
        gl_PointSize = clamp(aSize * sizeMul * uPixelRatio * (195.0 / dist), 1.8, 17.5);

        float distFade = 1.0 - smoothstep(26.0, 48.0, dist);
        vAlpha = aAlpha * distFade;
        vPhase = aPhase;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGoldTint;
      uniform float uSnowType;

      varying float vAlpha;
      varying float vPhase;

      void main() {
        if (vAlpha < 0.01) discard;

        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float soft = 0.0;
        float shade = 1.0;

        if (uSnowType < 0.5) {
          // Soft 6-lobed irregular snowflake gently rotating in air
          float ang = atan(uv.y, uv.x) + vPhase + uTime * 0.48;
          float flakeRadius = 0.34 + 0.11 * cos(ang * 6.0) + 0.04 * sin(ang * 3.0 + vPhase);
          soft = smoothstep(flakeRadius, flakeRadius * 0.16, d);
        } else {
          // Compact soft-edged rounded snowball with gentle 3D shading (never oversized or cartoonish)
          soft = smoothstep(0.42, 0.13, d);
          shade = 0.78 + 0.24 * clamp(-uv.x - uv.y + 0.26, 0.0, 1.0);
        }

        if (soft < 0.01) discard;

        vec3 snowWhite = vec3(0.93, 0.97, 1.0) * shade;
        vec3 goldSnow  = vec3(1.0, 0.84, 0.48) * shade;
        vec3 col = mix(snowWhite, goldSnow, uGoldTint);

        gl_FragColor = vec4(col, soft * vAlpha);
      }
    `,
  });
}

export function createSmokeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWindX: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWindX;
      attribute float aOffset;
      attribute float aScale;
      varying float vLife;

      void main() {
        float life = fract(uTime * 0.14 + aOffset);
        vLife = life;

        vec3 pos = position;
        pos.y += life * 6.8;
        pos.x += sin(uTime * 0.7 + aOffset * 12.0) * 0.28 * life + life * (0.45 + uWindX * 1.45);
        pos.z += cos(uTime * 0.55 + aOffset * 9.0) * 0.22 * life - life * 0.42;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp((aScale + life * 2.2) * (120.0 / max(1.0, -mvPosition.z)), 6.0, 56.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float puff = smoothstep(0.5, 0.05, d);
        float alpha = puff * smoothstep(0.0, 0.18, vLife) * (1.0 - smoothstep(0.35, 1.0, vLife)) * 0.26;
        gl_FragColor = vec4(0.76, 0.82, 0.90, alpha);
      }
    `,
  });
}

export function createFlameMaterial(seed = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uSeed: { value: seed },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      float flameTongue(vec2 uv, float centerX, float widthScale, float heightScale, float phase, float speed) {
        float t = uTime * speed + phase + uSeed * 7.13;
        // Organic horizontal draft sway increasing toward flame tip
        float sway = sin(uv.y * 4.2 - t * 1.9) * 0.08 * uv.y + cos(uv.y * 2.5 + t * 1.1) * 0.045;
        float dx = (uv.x - centerX - sway) * widthScale;
        float yNorm = uv.y / max(0.25, heightScale);
        if (yNorm > 1.05) return 0.0;

        float turb = fbm(vec2(uv.x * 5.2 + uSeed * 3.1, uv.y * 4.4 - t * 1.35));
        float taper = mix(1.0, 2.35, clamp(yNorm, 0.0, 1.0));
        float env = (1.0 - abs(dx) * taper) * (1.0 - smoothstep(0.18, 1.0, yNorm));
        float v = env + (turb - 0.36) * (0.52 + 0.32 * yNorm);
        return smoothstep(0.22, 0.72, v);
      }

      void main() {
        vec2 uv = vUv;
        float t1 = flameTongue(uv, 0.50, 2.3, 0.96, 0.0, 2.2);
        float t2 = flameTongue(uv, 0.33, 3.0, 0.72, 2.1, 2.6) * 0.85;
        float t3 = flameTongue(uv, 0.67, 2.9, 0.78, 4.3, 2.45) * 0.88;

        float raw = max(t1, max(t2, t3));
        float fire = raw * clamp(uIntensity, 0.35, 1.65);

        vec3 crimson = vec3(0.76, 0.14, 0.02);
        vec3 deepOrange = vec3(1.0, 0.42, 0.06);
        vec3 amber = vec3(1.0, 0.68, 0.16);
        vec3 goldCore = vec3(1.0, 0.92, 0.58);

        // Inner hot core bias near bottom center
        float heat = clamp(fire * (1.15 - uv.y * 0.55), 0.0, 1.3);
        vec3 col = mix(crimson, deepOrange, smoothstep(0.08, 0.42, heat));
        col = mix(col, amber, smoothstep(0.38, 0.76, heat));
        col = mix(col, goldCore, smoothstep(0.76, 1.18, heat));

        float baseFade = smoothstep(0.0, 0.11, uv.y);
        float sideFade = smoothstep(0.0, 0.1, uv.x) * smoothstep(1.0, 0.9, uv.x);
        float alpha = clamp(fire * 0.95, 0.0, 1.0) * baseFade * sideFade;
        if (alpha < 0.01) discard;

        gl_FragColor = vec4(col * (1.05 + 0.25 * uIntensity), alpha);
      }
    `,
  });
}

export function createEmberBedMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float radial = 1.0 - smoothstep(0.15, 0.52, length(vUv - 0.5));
        float coal = noise(vUv * 13.0);
        float pulse = 0.78 + 0.22 * sin(uTime * 1.9 + coal * 9.0);
        float crack = smoothstep(0.32, 0.78, coal) * radial * pulse * clamp(uIntensity, 0.4, 1.45);

        vec3 ashChar = vec3(0.08, 0.05, 0.04);
        vec3 deepRed = vec3(0.62, 0.14, 0.02);
        vec3 emberOrange = vec3(1.0, 0.48, 0.08);
        vec3 emberGold = vec3(1.0, 0.78, 0.34);

        vec3 col = mix(ashChar, deepRed, smoothstep(0.05, 0.4, crack));
        col = mix(col, emberOrange, smoothstep(0.38, 0.8, crack));
        col = mix(col, emberGold, smoothstep(0.82, 1.2, crack));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createIceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uMoonBoost: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMoonBoost;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float distFromCenter = length(vUv - 0.5) * 2.0;
        float frostEdge = smoothstep(0.58, 0.98, distFromCenter);

        float crack = abs(noise(vWorldPos.xz * 2.1) - 0.5);
        float vein = 1.0 - smoothstep(0.0, 0.032, crack);
        float microNoise = noise(vWorldPos.xz * 5.2);

        vec3 deepIce = vec3(0.048, 0.105, 0.195);
        vec3 moonSheen = vec3(0.32, 0.50, 0.76);
        vec3 warmReflection = vec3(1.0, 0.65, 0.28);

        float shimmer = 0.5 + 0.5 * sin(vWorldPos.x * 1.25 + vWorldPos.z * 0.85 + uTime * 0.28);
        vec3 col = mix(deepIce, moonSheen, 0.2 + shimmer * 0.14);

        // Soft directional moonlight shimmer path across the frozen pond toward the moon (-26, -58)
        vec2 lakeRel = vWorldPos.xz - vec2(-8.5, 5.5);
        float moonBand = exp(-abs(lakeRel.x + lakeRel.y * 0.35 + 0.6) * 0.62);
        float moonRipple = 0.58 + 0.42 * sin(vWorldPos.z * 2.8 + microNoise * 4.5 + uTime * 0.45);
        col += vec3(0.46, 0.66, 0.94) * moonBand * moonRipple * (0.20 + uMoonBoost * 0.18) * (1.0 - frostEdge * 0.65);

        // Soft reflected starlight glints across the frozen lake surface
        vec2 starCell = floor(vWorldPos.xz * 2.6);
        float starSeed = hash(starCell);
        if (starSeed > 0.90 && distFromCenter < 0.88) {
          vec2 cellUv = fract(vWorldPos.xz * 2.6) - 0.5;
          float glint = smoothstep(0.15, 0.0, length(cellUv));
          float twinkle = 0.45 + 0.55 * sin(uTime * 1.35 + starSeed * 42.0);
          col += vec3(0.78, 0.90, 1.0) * glint * twinkle * 0.34;
        }

        // Warm amber reflection cast onto ice near the dock lantern & raft (-6.05, 6.85)
        float dockLanternDist = length(vWorldPos.xz - vec2(-6.05, 6.85));
        float dockWarmGlow = exp(-dockLanternDist * 0.88) * (0.86 + 0.14 * sin(uTime * 2.8 + microNoise * 3.0));
        col += warmReflection * dockWarmGlow * 0.34 * (1.0 - frostEdge * 0.5);

        // Subtle warm cabin reflection toward eastern shore
        float cabinGlow = smoothstep(0.35, -0.35, vUv.x - 0.5) * smoothstep(0.45, -0.35, vUv.y - 0.5);
        col += warmReflection * cabinGlow * 0.12;

        col += vec3(0.55, 0.72, 0.9) * vein * 0.14;
        // Blend frost perimeter smoothly with nocturnal moonlit snow color & feather alpha edge so pond sits organically in snow
        col = mix(col, vec3(0.28, 0.39, 0.56), frostEdge * 0.78);
        float edgeAlpha = (1.0 - smoothstep(0.68, 0.99, distFromCenter)) * 0.94;

        gl_FragColor = vec4(col, edgeAlpha);
      }
    `,
  });
}

export function createTwinkleBulbMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uMotionScale: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      varying vec3 vColor;
      varying float vPhase;

      void main() {
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(1.0, 0.85, 0.55);
        #endif
        vPhase = aPhase;

        vec4 worldPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          worldPos = instanceMatrix * worldPos;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMotionScale;
      varying vec3 vColor;
      varying float vPhase;

      void main() {
        float pulse = mix(1.0, 0.72 + 0.48 * sin(uTime * 2.4 + vPhase), uMotionScale);
        gl_FragColor = vec4(vColor * (1.75 * pulse), 1.0);
      }
    `,
  });
}

export function createEmberParticleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 1.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uPixelRatio;
      attribute float aPhase;
      varying float vLife;

      void main() {
        float life = fract(uTime * 0.42 * uSpeed + aPhase);
        vLife = life;

        vec3 pos = position;
        pos.y = 0.08 + life * 1.28;
        pos.x += sin(uTime * 2.1 + aPhase * 12.0) * 0.08;
        pos.z += cos(uTime * 1.7 + aPhase * 9.0) * 0.04;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp((1.0 - life * 0.45) * 4.2 * uPixelRatio * (5.0 / max(1.0, -mvPosition.z)), 2.0, 12.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.05, d);
        float alpha = glow * smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.65, 1.0, vLife));
        vec3 col = mix(vec3(1.0, 0.75, 0.3), vec3(1.0, 0.35, 0.08), vLife);
        gl_FragColor = vec4(col * 1.4, alpha);
      }
    `,
  });
}

export function createAdventDoorMaterial(atlasTex: THREE.CanvasTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTex },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aCell;
      varying vec2 vAtlasUv;
      varying vec3 vNormal;

      void main() {
        vAtlasUv = (uv + aCell) / vec2(6.0, 4.0);
        vec3 n = normal;
        vec4 pos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          pos = instanceMatrix * pos;
          n = mat3(instanceMatrix) * n;
        #endif
        vNormal = normalize(normalMatrix * n);
        gl_Position = projectionMatrix * modelViewMatrix * pos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      varying vec2 vAtlasUv;
      varying vec3 vNormal;

      void main() {
        vec4 texel = texture2D(uAtlas, vAtlasUv);
        float shade = 0.65 + 0.35 * max(0.0, vNormal.z * 0.6 + vNormal.y * 0.4 + 0.3);
        gl_FragColor = vec4(texel.rgb * shade, 1.0);
      }
    `,
  });
}

export function createAuroraCurtainMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uStrength: { value: 0 },
      uQuality: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uv.x * 12.0 + uTime * 0.25) * 2.8 + cos(uv.x * 6.0 - uTime * 0.18) * 2.0;
        pos.x += sway * (0.4 + uv.y * 0.6);
        pos.z += cos(uv.x * 9.0 + uTime * 0.22) * 2.6;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      uniform float uQuality;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float x = vUv.x;
        float y = vUv.y;

        // Soft side & top/bottom curtain edges
        float edgeX = smoothstep(0.0, 0.16, x) * (1.0 - smoothstep(0.84, 1.0, x));
        float edgeY = smoothstep(0.0, 0.24, y) * pow(1.0 - y, 1.35);

        float n1 = noise(vec2(x * 11.0 + uTime * 0.09, y * 1.4 - uTime * 0.05));
        float n2 = noise(vec2(x * 23.0 - uTime * 0.13, y * 2.1 + uTime * 0.04));
        float n3 = uQuality > 1.5 ? noise(vec2(x * 38.0 + uTime * 0.18, y * 1.0)) : 0.5;

        float rays = smoothstep(0.32, 0.88, n1 * 0.52 + n2 * 0.34 + n3 * 0.22);
        float alpha = rays * edgeX * edgeY * uStrength * 0.52;
        if (alpha < 0.004) discard;

        vec3 green  = vec3(0.12, 0.88, 0.58);
        vec3 teal   = vec3(0.08, 0.72, 0.78);
        vec3 blue   = vec3(0.22, 0.48, 0.92);
        vec3 violet = vec3(0.58, 0.30, 0.86);

        vec3 col = mix(green, teal, smoothstep(0.15, 0.45, y));
        col = mix(col, blue, smoothstep(0.42, 0.75, y));
        col = mix(col, violet, smoothstep(0.65, 0.95, y) * smoothstep(0.45, 0.85, n2));

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createShootingStarTrailMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 1.0 },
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
        // vUv.x = 1 at meteor head, 0 at tail tip
        float along = smoothstep(0.0, 1.0, vUv.x);
        float centerDist = abs(vUv.y - 0.5) * 2.0;
        float width = 1.0 - centerDist;
        float innerCore = pow(max(0.0, width), 3.4) * pow(along, 1.2);
        float outerGlow = pow(max(0.0, width), 1.45) * pow(along, 1.65) * 0.65;
        float intensity = innerCore + outerGlow;
        vec3 col = mix(vec3(0.48, 0.76, 1.0), vec3(1.0, 0.96, 0.84), smoothstep(0.2, 0.95, along));
        col += vec3(1.0, 0.98, 0.92) * innerCore * 0.65;
        gl_FragColor = vec4(col * 1.65, clamp(intensity * uOpacity, 0.0, 1.0));
      }
    `,
  });
}

export function createMoonDiscMaterial(moonTex: THREE.CanvasTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: true,
    uniforms: {
      uMap: { value: moonTex },
      uMoonBoost: { value: 0.0 },
      uSleighGlow: { value: 0.0 },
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
      uniform float uMoonBoost;
      uniform float uSleighGlow;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - vec2(0.5);
        float r = length(centered);
        if (r > 0.495) discard;

        float edgeAlpha = smoothstep(0.495, 0.476, r);
        // Subtle 3D spherical limb darkening so moon looks round and tangible rather than a flat decal
        float sphereZ = sqrt(max(0.0, 1.0 - min(1.0, (r / 0.482) * (r / 0.482))));
        float limb = mix(0.68, 1.04, pow(sphereZ, 0.55));

        vec3 texCol = texture2D(uMap, vUv).rgb;
        // Preserve crisp contrast between maria and highlands without blowing out under Bloom
        vec3 lunarCol = texCol * vec3(0.92, 0.95, 1.0) * limb;
        float brightness = 0.86 + uMoonBoost * 0.14 + uSleighGlow * 0.10;
        lunarCol *= brightness;

        // Soft silver atmospheric rim at outer edge of lunar disc
        float rim = smoothstep(0.41, 0.485, r) * (1.0 - smoothstep(0.485, 0.496, r));
        lunarCol += vec3(0.55, 0.72, 0.96) * rim * 0.18;

        gl_FragColor = vec4(lunarCol, edgeAlpha);
      }
    `,
  });
}

export function createMoonHaloMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMoonBoost: { value: 0.0 },
      uSleighGlow: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uMoonBoost;
      uniform float uSleighGlow;
      varying vec2 vUv;

      void main() {
        float d = length(vUv - vec2(0.5)) * 2.0;
        if (d >= 1.0) discard;

        float inner = pow(max(0.0, 1.0 - d), 3.4) * 0.24;
        float corona = pow(max(0.0, 1.0 - d), 7.8) * 0.22;
        float glow = (inner + corona) * (1.0 + uMoonBoost * 0.72 + uSleighGlow * 0.48);

        vec3 col = mix(vec3(0.42, 0.60, 0.88), vec3(0.76, 0.86, 0.98), clamp(1.0 - d * 1.4, 0.0, 1.0));
        gl_FragColor = vec4(col * glow, clamp(glow, 0.0, 0.75));
      }
    `,
  });
}

export function createForestMistMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // Gentle low ground-hugging twilight haze between mid & far trees
        float vert = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.32, 0.96, vUv.y));
        float w1 = noise(vec2(vUv.x * 14.0 + uTime * 0.015, vUv.y * 2.5));
        float w2 = noise(vec2(vUv.x * 26.0 - uTime * 0.01, vUv.y * 4.0 + 3.1));
        float mist = smoothstep(0.24, 0.82, w1 * 0.65 + w2 * 0.35);
        float alpha = vert * mist * 0.24;
        if (alpha < 0.004) discard;

        vec3 mistCol = mix(vec3(0.14, 0.24, 0.40), vec3(0.34, 0.49, 0.70), vUv.y);
        gl_FragColor = vec4(mistCol, alpha);
      }
    `,
  });
}
