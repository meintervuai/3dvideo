import * as THREE from 'three';

/**
 * Deterministic pseudo-random helper so every facet variation is reproducible
 * across real-time preview and Puppeteer frame-by-frame rendering.
 */
export function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Converts any BufferGeometry to non-indexed flat-faceted geometry and applies
 * subtle per-triangle color variation ("variasi warna halus per facet").
 */
export function makeFacetedGeometry(geometry, baseColorHex, variance = 0.045, seed = 42) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  nonIndexed.computeVertexNormals();

  const pos = nonIndexed.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const baseColor = new THREE.Color(baseColorHex);
  const hsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(hsl);

  const rand = seededRandom(seed);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i += 3) {
    const deltaL = (rand() - 0.5) * 2 * variance;
    const deltaS = (rand() - 0.5) * variance * 0.6;
    const deltaH = (rand() - 0.5) * variance * 0.15;

    tmpColor.setHSL(
      (hsl.h + deltaH + 1) % 1,
      THREE.MathUtils.clamp(hsl.s + deltaS, 0, 1),
      THREE.MathUtils.clamp(hsl.l + deltaL, 0.04, 0.96),
    );

    for (let v = 0; v < 3; v++) {
      const idx = (i + v) * 3;
      colors[idx] = tmpColor.r;
      colors[idx + 1] = tmpColor.g;
      colors[idx + 2] = tmpColor.b;
    }
  }

  nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIndexed;
}

/**
 * Matte flat-shaded material that uses per-facet vertex colors.
 */
export function makeFacetedMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    flatShading: true,
    roughness: opts.roughness ?? 0.86,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

/**
 * Convenience helper to create a flat-shaded faceted mesh with subtle per-facet tint
 * and soft diorama shadow casting/receiving enabled by default.
 */
export function createFacetedMesh(geometry, colorHex, opts = {}) {
  const facetedGeo = makeFacetedGeometry(
    geometry,
    colorHex,
    opts.variance ?? 0.04,
    opts.seed ?? Math.abs(colorHex % 9973) + 17,
  );
  geometry.dispose();
  const mat = makeFacetedMaterial(opts);
  const mesh = new THREE.Mesh(facetedGeo, mat);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

// Shared radial soft shadow texture (generated once)
let _circleShadowTexture = null;
let _rectShadowTexture = null;

function getCircleShadowTexture() {
  if (_circleShadowTexture) return _circleShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 32, 62, 0.36)');
  grad.addColorStop(0.58, 'rgba(20, 32, 62, 0.18)');
  grad.addColorStop(1, 'rgba(20, 32, 62, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  _circleShadowTexture = new THREE.CanvasTexture(canvas);
  _circleShadowTexture.colorSpace = THREE.SRGBColorSpace;
  return _circleShadowTexture;
}

function getRectShadowTexture() {
  if (_rectShadowTexture) return _rectShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  // Layered soft dark-navy rounded rect for grounded diorama contact shadows
  for (let i = 0; i < 6; i++) {
    const pad = 6 + i * 3.5;
    const alpha = 0.048 + i * 0.01;
    ctx.fillStyle = `rgba(18, 30, 58, ${alpha.toFixed(3)})`;
    roundRect(ctx, pad, pad, 128 - pad * 2, 128 - pad * 2, 16);
    ctx.fill();
  }
  _rectShadowTexture = new THREE.CanvasTexture(canvas);
  _rectShadowTexture.colorSpace = THREE.SRGBColorSpace;
  return _rectShadowTexture;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Creates a grounded fake contact shadow ("bayangan palsu di dasar objek")
 * slightly elevated on Y to prevent Z-fighting.
 */
export function createContactShadow(width, depth = width, shape = 'circle', opacity = 0.85) {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shape === 'rect' ? getRectShadowTexture() : getCircleShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.025;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Creates a clean procedural stylized tile texture (for paving blocks, classroom keramik,
 * or raised anti-static server room tiles) with zero photographic clutter.
 */
export function createTileGridTexture(baseHex, groutHex, accentHex = null, tiles = 8, repeatX = 4, repeatY = 4) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const step = size / tiles;
  if (accentHex) {
    ctx.fillStyle = accentHex;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x * step, y * step, step, step);
        }
      }
    }
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 2;
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a warm cozy gradient sky dome with soft sunlit atmospheric halo
 * (creamy sunlit morning horizon -> bright cerulean zenith).
 */
export function createSkyDome(radius = 280) {
  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#5AA9F0') },
      midColor: { value: new THREE.Color('#C4E4FF') },
      horizonColor: { value: new THREE.Color('#FFF2DF') },
      bottomColor: { value: new THREE.Color('#F3E5D0') },
      sunDir: { value: new THREE.Vector3(0.48, 0.56, 0.42).normalize() },
      sunColor: { value: new THREE.Color('#FFF7DC') },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPosition;
      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = dir.y;
        vec3 col;
        if (h < 0.0) {
          col = mix(horizonColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
        } else if (h < 0.26) {
          col = mix(horizonColor, midColor, smoothstep(0.0, 0.26, h));
        } else {
          col = mix(midColor, topColor, smoothstep(0.26, 0.85, h));
        }
        float sunGlow = pow(max(dot(dir, sunDir), 0.0), 10.0) * 0.28;
        col += sunColor * sunGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Helper to create crisp SRGB CanvasTexture for 3D signs, TVs, laptops & boards.
 */
export function createCanvasSignTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a beveled box using ExtrudeGeometry for cozy low-poly boxy silhouettes.
 */
export function createBeveledBoxGeometry(width, height, depth, bevel = 0.035) {
  const w = Math.max(0.02, width - bevel * 2);
  const h = Math.max(0.02, height - bevel * 2);
  const d = Math.max(0.02, depth - bevel * 2);
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}
