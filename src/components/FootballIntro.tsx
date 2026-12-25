'use client';

import { Component, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import gsap from 'gsap';

/* ------------------------------------------------------------------ */
/*  Configuration                                                      */
/* ------------------------------------------------------------------ */

const COLORS = {
  ink: '#0C0B09',
  dusk: '#171E2B',
  cream: '#E1E0CC',
  ember: '#E39A57',
  cobalt: '#1B3BF5',
} as const;

// sRGB 0..1 components for raw ShaderMaterial colours (additive glow layers).
const SRGB = {
  ink: [12 / 255, 11 / 255, 9 / 255] as const,
  dusk: [23 / 255, 30 / 255, 43 / 255] as const,
  cream: [225 / 255, 224 / 255, 204 / 255] as const,
  ember: [227 / 255, 154 / 255, 87 / 255] as const,
  cobalt: [27 / 255, 59 / 255, 245 / 255] as const,
} as const;

const SESSION_KEY = 'pp-splash-seen';
const MODEL_URL = '/models/prashant-kick.glb';

const CLIP_NAME = 'Kick';
const FPS = 24;
const END_FRAME = 64;
const IMPACT_FRAME = 42;
const KICK_DURATION = END_FRAME / FPS; // 2.666667 s
const KICK_IMPACT_PROGRESS = IMPACT_FRAME / END_FRAME; // 0.65625 (frame 42)
// GSAP playback speed: 64 frames at 24 fps played over 2.25 s (~1.18x).
const KICK_PLAY_DURATION = 2.25;

// Tiny frame-0 poise beat before the run-up starts so the player never pops mid-stride.
// No artificial countdown wait: the counter runs during the run-up and hits 100 at impact.
const POISE_BEAT = 0.15;
const MODEL_FALLBACK_MS = 4500;
const WATCHDOG_MS = 14000;
const IMPACT_BEAT = 0.24;
const WIPE_DURATION = 0.6;
const IMPACT_TWEEN_DURATION = 1.2;
const CAM_DOLLY_LAMBDA = 2.2;

const PLAYER_PART_NAMES = [
  'Prashant_Jersey',
  'Prashant_Body',
  'Prashant_Hair',
  'Prashant_Shorts',
  'Prashant_Socks',
  'Prashant_Boots',
] as const;

// GLB layout: player faces -Z, feet on y = 0, MatchBall is a separate object.
// Player stands left-of-center foreground, turned slightly right toward the goal.
const PLAYER_POS = new THREE.Vector3(-1.1, 0, -1.5);
const PLAYER_YAW = -0.12;
const BALL_REST_LOCAL = new THREE.Vector3(0.0944, 0.11, -0.6393);
const BALL_REST_WORLD = new THREE.Vector3(
  PLAYER_POS.x + BALL_REST_LOCAL.x * Math.cos(PLAYER_YAW) + BALL_REST_LOCAL.z * Math.sin(PLAYER_YAW),
  PLAYER_POS.y + BALL_REST_LOCAL.y,
  PLAYER_POS.z - BALL_REST_LOCAL.x * Math.sin(PLAYER_YAW) + BALL_REST_LOCAL.z * Math.cos(PLAYER_YAW)
);
const BALL_RADIUS = 0.11;

// Goal + 3D net downrange along -Z (pulled closer so it reads imposing and heroic).
const GOAL_Z = -8.0;
const GOAL_HALF_W = 3.66;
const GOAL_H = 2.44;
const GOAL_DEPTH = 1.7;
const NET_Z = GOAL_Z - GOAL_DEPTH; // -9.7
const NET_BACK_H = 2.0;
const NET_IMPACT_X = 3.3;
const NET_IMPACT_Y = 1.88;
const BALL_TARGET = new THREE.Vector3(NET_IMPACT_X, NET_IMPACT_Y, NET_Z + BALL_RADIUS + 0.005);
const IMPACT_POINT = new THREE.Vector3(NET_IMPACT_X, NET_IMPACT_Y, NET_Z + 0.16);

// Cubic Bézier: leaves the boot at the ball's impact-time world position, dips under the
// crossbar and drives into the top-right corner ("top bins").
const BEZIER_P0 = BALL_REST_WORLD.clone();
const BEZIER_P1 = new THREE.Vector3(0.1, 1.5, -4.6);
const BEZIER_P2 = new THREE.Vector3(2.6, 2.6, -8.0);
const BEZIER_P3 = BALL_TARGET.clone();

// Landscape rig: low rear-left 3/4 camera, goal crossbar above the vertical midline.
// The run-up starts RUNUP_CAMERA_BACK further along +Z so the full poised stance fits
// behind the 000→100 counter, then dollies straight forward (-Z, zero lateral drift) to
// reach the original impact framing exactly at KICK_IMPACT_PROGRESS. After the strike the
// rig eases gently forward another 1.5 m along -Z (0.2 m lateral) into the end framing.
const RUNUP_CAMERA_BACK = 1.15;
const CAM_L_RUNUP_POS = new THREE.Vector3(-0.6, 1.15, 3.6 + RUNUP_CAMERA_BACK);
const CAM_L_RUNUP_TARGET = new THREE.Vector3(0.4, 1.35, -8.0 + RUNUP_CAMERA_BACK);
const CAM_L_IMPACT_POS = new THREE.Vector3(-0.6, 1.15, 3.6);
const CAM_L_IMPACT_TARGET = new THREE.Vector3(0.4, 1.35, -8.0);
const CAM_L_END_POS = new THREE.Vector3(-0.4, 1.2, 2.1);
const CAM_L_END_TARGET = new THREE.Vector3(0.7, 1.42, -8.3);
const CAM_L_FOV = 38;

// Portrait rig: wider FOV, camera slightly left so the player sits left-of-center (≈32%).
// Starts 1.15 m farther back and 0.4 m left so the narrow frame still fits the full poised
// stance, converges to the same impact framing, then eases 1.4 m forward + 0.15 m lateral.
const PORTRAIT_RUNUP_SHIFT_X = 0.4;
const CAM_P_RUNUP_POS = new THREE.Vector3(-1.9 - PORTRAIT_RUNUP_SHIFT_X, 1.2, 4.0 + RUNUP_CAMERA_BACK);
const CAM_P_RUNUP_TARGET = new THREE.Vector3(0.9 - PORTRAIT_RUNUP_SHIFT_X, 1.45, -8.0 + RUNUP_CAMERA_BACK);
const CAM_P_IMPACT_POS = new THREE.Vector3(-1.9, 1.2, 4.0);
const CAM_P_IMPACT_TARGET = new THREE.Vector3(0.9, 1.45, -8.0);
const CAM_P_END_POS = new THREE.Vector3(-1.75, 1.24, 2.6);
const CAM_P_END_TARGET = new THREE.Vector3(1.0, 1.55, -8.2);
const CAM_P_FOV = 54;
const PORTRAIT_ASPECT = 0.82;

// Net spring / trail tuning.
const NET_COLS = 24;
const NET_ROWS = 10;
const NET_K = 68;
const NET_C = 3.4;
const NET_IMPULSE = 6.0;
const NET_SIGMA = 0.95;
// Under-damped spring constants: x'' + c x' + k x = 0, x(0) = 0, x'(0) = impulse.
const NET_GAMMA = NET_C / 2;
const NET_OMEGA_D = Math.sqrt(NET_K - NET_GAMMA * NET_GAMMA);
const NET_AMP = NET_IMPULSE / NET_OMEGA_D;
const TRAIL_SEGMENTS = 56;
const TRAIL_SPAN = 0.30;
const TRAIL_MAX_WIDTH = 0.12;
const TRAIL_FADE = 0.14;
const DUST_COUNT = 150;

// Skeleton probes (world margin added in screen space) for off-screen player hiding.
const PLAYER_PROBE_BONES = [
  'head',
  'neck',
  'chest',
  'spine_02',
  'pelvis',
  'clavicleL',
  'clavicleR',
  'handL',
  'handR',
  'forearmL',
  'forearmR',
  'footL',
  'footR',
  'toeL',
  'toeR',
  'shinL',
  'shinR',
  'thighL',
  'thighR',
] as const;
const PLAYER_SCREEN_MARGIN_M = 0.17;

const UP = new THREE.Vector3(0, 1, 0);

// Module-scope scratch objects: nothing in useFrame allocates.
const _camPos = new THREE.Vector3();
const _runupPos = new THREE.Vector3();
const _impactPos = new THREE.Vector3();
const _endPos = new THREE.Vector3();
const _runupTarget = new THREE.Vector3();
const _impactTarget = new THREE.Vector3();
const _endTarget = new THREE.Vector3();
const _ballP = new THREE.Vector3();
const _trailP = new THREE.Vector3();
const _trailTan = new THREE.Vector3();
const _trailView = new THREE.Vector3();
const _trailSide = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _view = new THREE.Vector3();
const _corner = new THREE.Vector3();

// The GLB is uncompressed (no Draco / Meshopt); parse the binary buffer directly with no
// decoder setup or WASM cold start. Preload only when the intro will actually play.
if (canPlayIntro()) {
  useGLTF.preload(MODEL_URL, false, false);
}

/* ------------------------------------------------------------------ */
/*  Shaders (circular GLSL bokeh, gradient floor, tapered ribbon)      */
/* ------------------------------------------------------------------ */

const DUST_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aSeed;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.18 + aSeed * 6.2831) * 0.68;
    p.y += cos(uTime * 0.14 + aSeed * 12.566) * 0.34 + sin(uTime * 0.06 + aSeed * 4.0) * 0.2;
    p.z += sin(uTime * 0.11 + aSeed * 9.42) * 0.42;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float twinkle = 0.55 + 0.45 * sin(uTime * 0.9 + aSeed * 20.0);
    float depth = max(1.0, -mv.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (6.0 / depth), 1.0, 5.0 * uPixelRatio);
    // Fade out anything drifting too close to the lens so no oversized speck can appear.
    vAlpha = aAlpha * twinkle * smoothstep(1.2, 3.6, -mv.z);
    vColor = aColor;
  }
`;

const DUST_FRAG = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;
    // Tiny soft circular bokeh: smoothstep radial alpha, low opacity.
    float alpha = smoothstep(0.5, 0.06, dist) * vAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

const GROUND_VERT = /* glsl */ `
  varying vec3 vWorld;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GROUND_FRAG = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uDusk;
  uniform vec3 uEmber;
  uniform vec3 uCobalt;
  uniform vec3 uCamPos;
  uniform vec3 uPlayerPos;
  varying vec3 vWorld;

  void main() {
    float far = smoothstep(9.0, -22.0, vWorld.z);
    vec3 col = mix(uInk, uDusk, far);

    // Cool floodlight pool downfield in front of the goal.
    vec2 gp = vec2((vWorld.x - 0.4) / 7.2, (vWorld.z + 6.4) / 7.6);
    col += uDusk * 0.5 * exp(-dot(gp, gp) * 1.1);

    // Faint cobalt energy on the left flank, ember spill from the right stand.
    vec2 cp = vec2((vWorld.x + 2.6) / 5.0, (vWorld.z - 1.4) / 6.0);
    col += uCobalt * 0.035 * exp(-dot(cp, cp) * 1.6);
    vec2 ep = vec2((vWorld.x - 5.5) / 6.0, (vWorld.z + 1.0) / 7.0);
    col += uEmber * 0.03 * exp(-dot(ep, ep) * 1.7);

    // Subtle mowing bands + soft contact shading under the player.
    float bands = 0.5 + 0.5 * sin(vWorld.x * 0.62);
    col *= 0.94 + 0.06 * bands;
    vec2 pp = vec2((vWorld.x - uPlayerPos.x) / 1.5, (vWorld.z - uPlayerPos.z) / 1.1);
    col *= 1.0 - 0.34 * exp(-dot(pp, pp) * 1.4);

    // Soft horizon fade so the 3D floor melts into the ink/dusk backdrop.
    float dist = length(vWorld.xz - uCamPos.xz);
    float alpha = 1.0 - smoothstep(30.0, 50.0, dist);
    gl_FragColor = vec4(col, alpha);
  }
`;

const TRAIL_VERT = /* glsl */ `
  attribute float aU;
  attribute float aV;
  varying float vU;
  varying float vV;

  void main() {
    vU = aU;
    vV = aV;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRAIL_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uCobalt;
  uniform vec3 uCream;
  varying float vU;
  varying float vV;

  void main() {
    float across = 1.0 - abs(vV);
    float body = smoothstep(0.0, 0.5, across);
    float core = smoothstep(0.45, 1.0, across);
    float tail = smoothstep(0.0, 0.42, vU);
    float head = smoothstep(0.55, 1.0, vU);
    float creamMix = clamp(core * (0.25 + 0.65 * head) + smoothstep(0.86, 1.0, vU) * core * 0.35, 0.0, 0.95);
    vec3 col = mix(uCobalt, uCream, creamMix);
    float alpha = body * tail * (0.35 + 0.65 * head) * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col * (0.9 + 0.4 * core), alpha);
  }
`;

/* ------------------------------------------------------------------ */
/*  Types + helpers                                                    */
/* ------------------------------------------------------------------ */

type SharedRef = { current: SharedState };

interface SceneMotion {
  introKick: number;
}

interface SharedState {
  sceneMotion: SceneMotion;
  impactT: number;
  impactX: number;
  impactY: number;
  modelState: 'pending' | 'ready' | 'error' | 'timeout';
  playerParts: THREE.Object3D[];
  playerHiddenAt: number;
  ball: THREE.Object3D | null;
  ballLayer: THREE.Group | null;
  clipHasBallTrack: boolean;
  clipName: string;
  clipDuration: number;
  playerProbes: THREE.Object3D[];
  boxMinX: number;
  boxMaxX: number;
  boxNdcYMin: number;
  boxNdcYMax: number;
  qa: boolean;
  qaRoot: HTMLElement | null;
  dolly: number;
  runDolly: number;
  ballScreenX: number;
  ballScreenY: number;
  playerScreenX: number;
  pelvisScreenX: number;
  pelvisScreenY: number;
  crossbarScreenY: number;
  goalWidthPct: number;
}

interface QAMode {
  seek: number;
  impact: number;
  reveal: number;
}

interface StageRuntime {
  group: THREE.Group;
  groundMat: THREE.ShaderMaterial;
  dustMat: THREE.ShaderMaterial;
  trailMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  trailMat: THREE.ShaderMaterial;
  trailPosAttr: THREE.BufferAttribute;
  trailPositions: Float32Array;
  backNetPosAttr: THREE.BufferAttribute;
  backNetPositions: Float32Array;
  backNetNodeIndex: Int32Array;
  netBaseX: Float32Array;
  netBaseY: Float32Array;
  netFalloff: Float32Array;
  ringA: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  ringB: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  spark: THREE.Sprite;
  sparkMat: THREE.SpriteMaterial;
  ballLayer: THREE.Group;
  lookTarget: THREE.Vector3;
  dolly: number;
}

export interface FootballIntroProps {
  onComplete?: () => void;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Exact CSS cubic-bezier(x1, y1, x2, y2) easing, usable directly as a GSAP ease function.
function cubicBezierEase(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-5) break;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= dx / d;
    }
    return sampleY(clamp01(t));
  };
}

const REVEAL_EASE = cubicBezierEase(0.22, 1, 0.36, 1);

// Soft radial sprite texture (contact shadows, impact spark) — no external assets.
function makeRadialTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function canPlayIntro(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  // Explicit replay (?intro=1) and QA seek (?introSeek=...) always show the intro.
  if (params.get('intro') === '1' || params.get('splash') === '1' || params.has('introSeek')) return true;
  // While developing locally, always play the intro so refreshes show it.
  if (import.meta.env.DEV) return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    if (window.sessionStorage.getItem(SESSION_KEY) === '1') return false;
  } catch {
    /* storage unavailable — play once per page load */
  }
  return true;
}

function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    /* private mode / storage blocked */
  }
}

function readQAMode(): QAMode | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('introSeek');
  if (raw === null) return null;
  const seek = Number(raw);
  if (!Number.isFinite(seek)) return null;
  const k = clamp01(seek);
  const impactRaw = params.get('introImpact');
  const impactNum = impactRaw !== null ? Number(impactRaw) : NaN;
  const impact = Number.isFinite(impactNum) ? impactNum : k >= 1 ? 0.14 : -1;
  const revealRaw = params.get('introReveal');
  const revealNum = revealRaw !== null ? Number(revealRaw) : NaN;
  const reveal = Number.isFinite(revealNum) ? clamp01(revealNum) : 0;
  return { seek: k, impact, reveal };
}

function evalCubicBezier(t: number, out: THREE.Vector3): THREE.Vector3 {
  const u = 1 - t;
  const b0 = u * u * u;
  const b1 = 3 * u * u * t;
  const b2 = 3 * u * t * t;
  const b3 = t * t * t;
  return out.set(
    b0 * BEZIER_P0.x + b1 * BEZIER_P1.x + b2 * BEZIER_P2.x + b3 * BEZIER_P3.x,
    b0 * BEZIER_P0.y + b1 * BEZIER_P1.y + b2 * BEZIER_P2.y + b3 * BEZIER_P3.y,
    b0 * BEZIER_P0.z + b1 * BEZIER_P1.z + b2 * BEZIER_P2.z + b3 * BEZIER_P3.z
  );
}

function evalCubicBezierTangent(t: number, out: THREE.Vector3): THREE.Vector3 {
  const u = 1 - t;
  const a = 3 * u * u;
  const b = 6 * u * t;
  const c = 3 * t * t;
  return out.set(
    a * (BEZIER_P1.x - BEZIER_P0.x) + b * (BEZIER_P2.x - BEZIER_P1.x) + c * (BEZIER_P3.x - BEZIER_P2.x),
    a * (BEZIER_P1.y - BEZIER_P0.y) + b * (BEZIER_P2.y - BEZIER_P1.y) + c * (BEZIER_P3.y - BEZIER_P2.y),
    a * (BEZIER_P1.z - BEZIER_P0.z) + b * (BEZIER_P2.z - BEZIER_P1.z) + c * (BEZIER_P3.z - BEZIER_P2.z)
  );
}

function disposeMaterial(material: THREE.Material): void {
  const m = material as THREE.Material & Record<string, unknown>;
  for (const key of Object.keys(m)) {
    const value = m[key];
    if (value && typeof value === 'object' && (value as { isTexture?: boolean }).isTexture) {
      (value as THREE.Texture).dispose();
    }
  }
  material.dispose();
}

function disposeObject(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (Array.isArray(mesh.material)) {
      for (const m of mesh.material) materials.add(m);
    } else if (mesh.material) {
      materials.add(mesh.material);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => disposeMaterial(m));
}

/* ------------------------------------------------------------------ */
/*  Error boundary (keeps a failed GLB load from crashing/hanging)     */
/* ------------------------------------------------------------------ */

class IntroErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback ?? null : this.props.children;
  }
}

/* ------------------------------------------------------------------ */
/*  GLB player: Kick clip, paused at action.time, LoopOnce clamp       */
/* ------------------------------------------------------------------ */

let pendingGltfDispose: number | null = null;

function cancelPendingGltfDispose(): void {
  if (pendingGltfDispose !== null) {
    window.clearTimeout(pendingGltfDispose);
    pendingGltfDispose = null;
  }
}

function scheduleGltfDispose(scene: THREE.Group, ball: THREE.Object3D | null): void {
  pendingGltfDispose = window.setTimeout(() => {
    pendingGltfDispose = null;
    try {
      disposeObject(scene);
      if (ball) disposeObject(ball);
    } finally {
      useGLTF.clear(MODEL_URL);
    }
  }, 0);
}

function KickPlayer({
  sharedRef,
  onReady,
  onError,
}: {
  sharedRef: SharedRef;
  onReady: () => void;
  onError: () => void;
}) {
  const { scene, animations } = useGLTF(MODEL_URL, false, false);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const durationRef = useRef(KICK_DURATION);

  useEffect(() => {
    const shared = sharedRef.current;
    cancelPendingGltfDispose();

    // The safety timeout already moved the intro on; never pop a late model in.
    if (shared.modelState === 'timeout' || shared.modelState === 'error') {
      scene.visible = false;
      return () => {
        scheduleGltfDispose(scene, null);
      };
    }

    const clip = animations.find((item) => item.name === CLIP_NAME) ?? animations[0];
    if (!clip) {
      scene.visible = false;
      onError();
      return () => {
        scheduleGltfDispose(scene, null);
      };
    }

    shared.clipName = clip.name;
    shared.clipDuration = clip.duration;
    shared.clipHasBallTrack = clip.tracks.some((track) => track.name.split('.')[0] === 'MatchBall');

    const mixer = new THREE.AnimationMixer(scene);
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true; // scrubbed manually from shared.sceneMotion.introKick; never auto-advances or wraps
    action.time = 0;
    mixer.update(0);

    mixerRef.current = mixer;
    actionRef.current = action;
    durationRef.current = clip.duration || KICK_DURATION;

    const parts: THREE.Object3D[] = [];
    for (const name of PLAYER_PART_NAMES) {
      const part = scene.getObjectByName(name);
      if (!part) continue;
      part.visible = true;
      part.traverse((obj) => {
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          obj.frustumCulled = false;
        }
      });
      parts.push(part);
    }
    shared.playerParts = parts;
    shared.playerHiddenAt = -1;
    const probes: THREE.Object3D[] = [];
    for (const name of PLAYER_PROBE_BONES) {
      const bone = scene.getObjectByName(name);
      if (bone) probes.push(bone);
    }
    // The skull/hair extends above the head joint: add a probe near the top of the head.
    let headTopProbe: THREE.Object3D | null = null;
    const headBone = scene.getObjectByName('head');
    if (headBone) {
      headTopProbe = new THREE.Object3D();
      headTopProbe.position.set(0, 0.26, 0);
      headBone.add(headTopProbe);
      probes.push(headTopProbe);
    }
    shared.playerProbes = probes;

    // MatchBall is a separate unskinned object; move it into the world-space ball layer.
    const ball = scene.getObjectByName('MatchBall') ?? null;
    if (ball) {
      ball.removeFromParent();
      if (shared.ballLayer) shared.ballLayer.add(ball);
      ball.position.copy(BALL_REST_WORLD);
      ball.rotation.set(0, 0, 0);
      ball.visible = true;
    }
    shared.ball = ball;
    scene.visible = true;
    onReady();

    return () => {
      shared.playerParts = [];
      shared.playerProbes = [];
      if (headTopProbe) headTopProbe.removeFromParent();
      if (shared.ball === ball) shared.ball = null;
      if (ball) {
        // Put MatchBall back on the glTF scene root so a StrictMode remount (or HMR
        // re-run) can find it again via scene.getObjectByName('MatchBall').
        ball.removeFromParent();
        scene.add(ball);
      }
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      action.stop();
      mixerRef.current = null;
      actionRef.current = null;
      scheduleGltfDispose(scene, ball);
    };
  }, [scene, animations, sharedRef, onReady, onError]);

  useFrame(() => {
    const mixer = mixerRef.current;
    const action = actionRef.current;
    if (!mixer || !action) return;
    const progress = clamp01(sharedRef.current.sceneMotion.introKick);
    action.time = progress * durationRef.current; // frame 42 at 1.75 s, frame 64 at 2.6667 s
    mixer.update(0);
  });

  return <primitive object={scene} position={PLAYER_POS} rotation={[0, PLAYER_YAW, 0]} />;
}

/* ------------------------------------------------------------------ */
/*  Imperative 3D stage: floor, pitch, goal + 3D net, dust, ribbon     */
/* ------------------------------------------------------------------ */

function StageScene({
  sharedRef,
  onFirstFrame,
}: {
  sharedRef: SharedRef;
  onFirstFrame: () => void;
}) {
  const { scene, camera, gl } = useThree();
  const runtimeRef = useRef<StageRuntime | null>(null);
  const firstFrameRef = useRef(false);

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return undefined;
    const shared = sharedRef.current;
    const group = new THREE.Group();
    scene.add(group);
    const prevFog = scene.fog;
    scene.fog = new THREE.FogExp2(0x0c0b09, 0.017);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose?: () => void }>(resource: T): T => {
      if (typeof resource.dispose === 'function') {
        disposables.push(resource as { dispose: () => void });
      }
      return resource;
    };

    /* ---------- gradient floor ---------- */
    const groundGeo = track(new THREE.PlaneGeometry(140, 140, 1, 1));
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = track(
      new THREE.ShaderMaterial({
        uniforms: {
          uInk: { value: new THREE.Vector3(...SRGB.ink) },
          uDusk: { value: new THREE.Vector3(...SRGB.dusk) },
          uEmber: { value: new THREE.Vector3(...SRGB.ember) },
          uCobalt: { value: new THREE.Vector3(...SRGB.cobalt) },
          uCamPos: { value: new THREE.Vector3() },
          uPlayerPos: { value: new THREE.Vector3(PLAYER_POS.x, 0, PLAYER_POS.z) },
        },
        vertexShader: GROUND_VERT,
        fragmentShader: GROUND_FRAG,
        transparent: true,
        depthWrite: false,
        fog: false,
      })
    );
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, 0, -10);
    ground.renderOrder = -100;
    group.add(ground);

    /* ---------- faint pitch lines at y = 0 ---------- */
    const lineVerts: number[] = [];
    const pitchY = 0;
    const pitchLine = (x1: number, z1: number, x2: number, z2: number) => {
      lineVerts.push(x1, pitchY, z1, x2, pitchY, z2);
    };
    const sideX = 11.5;
    pitchLine(-sideX, 9, -sideX, GOAL_Z);
    pitchLine(sideX, 9, sideX, GOAL_Z);
    pitchLine(-sideX, GOAL_Z, sideX, GOAL_Z);
    const penHalf = 7.4;
    const penDepth = 5.5;
    pitchLine(-penHalf, GOAL_Z, -penHalf, GOAL_Z + penDepth);
    pitchLine(penHalf, GOAL_Z, penHalf, GOAL_Z + penDepth);
    pitchLine(-penHalf, GOAL_Z + penDepth, penHalf, GOAL_Z + penDepth);
    const boxHalf = 4.2;
    const boxDepth = 2.4;
    pitchLine(-boxHalf, GOAL_Z, -boxHalf, GOAL_Z + boxDepth);
    pitchLine(boxHalf, GOAL_Z, boxHalf, GOAL_Z + boxDepth);
    pitchLine(-boxHalf, GOAL_Z + boxDepth, boxHalf, GOAL_Z + boxDepth);
    const centerZ = 0.5;
    pitchLine(-sideX, centerZ, sideX, centerZ);
    for (let i = 0; i < 64; i += 1) {
      const a1 = (i / 64) * Math.PI * 2;
      const a2 = ((i + 1) / 64) * Math.PI * 2;
      pitchLine(Math.cos(a1) * 3.2, centerZ + Math.sin(a1) * 3.2, Math.cos(a2) * 3.2, centerZ + Math.sin(a2) * 3.2);
    }
    const spotZ = GOAL_Z + 3.9;
    for (let i = 0; i < 28; i += 1) {
      const a1 = 0.12 * Math.PI + (i / 28) * 0.76 * Math.PI;
      const a2 = 0.12 * Math.PI + ((i + 1) / 28) * 0.76 * Math.PI;
      pitchLine(Math.cos(a1) * 2.2, spotZ + Math.sin(a1) * 2.2, Math.cos(a2) * 2.2, spotZ + Math.sin(a2) * 2.2);
    }
    const pitchGeo = track(new THREE.BufferGeometry());
    pitchGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const pitchMat = track(
      new THREE.LineBasicMaterial({
        color: 0xe1e0cc,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const pitch = new THREE.LineSegments(pitchGeo, pitchMat);
    pitch.renderOrder = 1;
    group.add(pitch);

    /* ---------- real 3D goal frame (front + rear + supports) ---------- */
    const goalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe1e0cc,
        roughness: 0.44,
        metalness: 0.3,
        emissive: 0x171e2b,
        emissiveIntensity: 0.35,
      })
    );
    const addBar = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius: number) => {
      const a = new THREE.Vector3(ax, ay, az);
      const b = new THREE.Vector3(bx, by, bz);
      const dir = new THREE.Vector3().subVectors(b, a);
      const length = dir.length();
      const geo = track(new THREE.CylinderGeometry(radius, radius, length, 10, 1));
      const mesh = new THREE.Mesh(geo, goalMat);
      mesh.position.copy(a).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
      group.add(mesh);
    };
    const frontR = 0.058;
    const rearR = 0.03;
    addBar(-GOAL_HALF_W, 0, GOAL_Z, -GOAL_HALF_W, GOAL_H, GOAL_Z, frontR);
    addBar(GOAL_HALF_W, 0, GOAL_Z, GOAL_HALF_W, GOAL_H, GOAL_Z, frontR);
    addBar(-GOAL_HALF_W, GOAL_H, GOAL_Z, GOAL_HALF_W, GOAL_H, GOAL_Z, frontR);
    // Rear frame
    addBar(-GOAL_HALF_W, 0, NET_Z, -GOAL_HALF_W, NET_BACK_H, NET_Z, rearR);
    addBar(GOAL_HALF_W, 0, NET_Z, GOAL_HALF_W, NET_BACK_H, NET_Z, rearR);
    addBar(-GOAL_HALF_W, NET_BACK_H, NET_Z, GOAL_HALF_W, NET_BACK_H, NET_Z, rearR);
    addBar(-GOAL_HALF_W, 0.035, NET_Z, GOAL_HALF_W, 0.035, NET_Z, rearR);
    // Top side supports + ground side supports
    addBar(-GOAL_HALF_W, GOAL_H, GOAL_Z, -GOAL_HALF_W, NET_BACK_H, NET_Z, rearR);
    addBar(GOAL_HALF_W, GOAL_H, GOAL_Z, GOAL_HALF_W, NET_BACK_H, NET_Z, rearR);
    addBar(-GOAL_HALF_W, 0.035, GOAL_Z, -GOAL_HALF_W, 0.035, NET_Z, rearR * 0.8);
    addBar(GOAL_HALF_W, 0.035, GOAL_Z, GOAL_HALF_W, 0.035, NET_Z, rearR * 0.8);

    /* ---------- soft contact shadows grounding the player + goalposts ---------- */
    const shadowTex = track(
      makeRadialTexture([
        [0, 'rgba(0,0,0,0.9)'],
        [0.5, 'rgba(0,0,0,0.42)'],
        [1, 'rgba(0,0,0,0)'],
      ])
    );
    const addContactShadow = (w: number, d: number, x: number, z: number, opacity: number) => {
      const geo = track(new THREE.PlaneGeometry(w, d));
      geo.rotateX(-Math.PI / 2);
      const mat = track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity,
          depthWrite: false,
          toneMapped: false,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.012, z);
      mesh.renderOrder = 0;
      group.add(mesh);
    };
    // Player contact shadow + soft ambient pool under the goal mouth.
    addContactShadow(1.9, 1.3, PLAYER_POS.x, PLAYER_POS.z - 0.02, 0.62);
    addContactShadow(8.8, 2.9, 0, GOAL_Z - 0.85, 0.4);
    // Goalpost base contact shadows (front + rear posts).
    for (const side of [-1, 1]) {
      addContactShadow(0.62, 0.62, side * GOAL_HALF_W, GOAL_Z, 0.55);
      addContactShadow(0.5, 0.5, side * GOAL_HALF_W, NET_Z, 0.5);
    }

    /* ---------- 3D nets: bulging back net + static side/top nets ---------- */
    const netColor = new THREE.Color(0xdbe5ff);
    const backNetMat = track(
      new THREE.LineBasicMaterial({
        color: netColor,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    backNetMat.toneMapped = false;
    const sideNetMat = track(
      new THREE.LineBasicMaterial({
        color: netColor,
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    sideNetMat.toneMapped = false;

    const nodeCount = (NET_COLS + 1) * (NET_ROWS + 1);
    const netBaseX = new Float32Array(nodeCount);
    const netBaseY = new Float32Array(nodeCount);
    for (let r = 0; r <= NET_ROWS; r += 1) {
      for (let c = 0; c <= NET_COLS; c += 1) {
        const idx = r * (NET_COLS + 1) + c;
        netBaseX[idx] = -GOAL_HALF_W + (c / NET_COLS) * GOAL_HALF_W * 2;
        netBaseY[idx] = (r / NET_ROWS) * NET_BACK_H;
      }
    }
    const nodeAt = (c: number, r: number) => r * (NET_COLS + 1) + c;
    const backSegments: number[] = [];
    for (let r = 0; r <= NET_ROWS; r += 1) {
      for (let c = 0; c < NET_COLS; c += 1) backSegments.push(nodeAt(c, r), nodeAt(c + 1, r));
    }
    for (let c = 0; c <= NET_COLS; c += 1) {
      for (let r = 0; r < NET_ROWS; r += 1) backSegments.push(nodeAt(c, r), nodeAt(c, r + 1));
    }
    const backNetNodeIndex = new Int32Array(backSegments);
    const backNetPositions = new Float32Array(backNetNodeIndex.length * 3);
    for (let v = 0; v < backNetNodeIndex.length; v += 1) {
      const n = backNetNodeIndex[v];
      backNetPositions[v * 3] = netBaseX[n];
      backNetPositions[v * 3 + 1] = netBaseY[n];
      backNetPositions[v * 3 + 2] = NET_Z;
    }
    const backNetGeo = track(new THREE.BufferGeometry());
    const backNetPosAttr = new THREE.BufferAttribute(backNetPositions, 3);
    backNetPosAttr.setUsage(THREE.DynamicDrawUsage);
    backNetGeo.setAttribute('position', backNetPosAttr);
    const backNet = new THREE.LineSegments(backNetGeo, backNetMat);
    backNet.frustumCulled = false;
    backNet.renderOrder = 1;
    group.add(backNet);

    const staticNetVerts: number[] = [];
    const sideCols = 10;
    const sideRows = 8;
    for (const side of [-1, 1]) {
      const x = side * GOAL_HALF_W;
      for (let r = 0; r <= sideRows; r += 1) {
        for (let c = 0; c < sideCols; c += 1) {
          const t0 = c / sideCols;
          const t1 = (c + 1) / sideCols;
          const z0 = lerp(GOAL_Z, NET_Z, t0);
          const z1 = lerp(GOAL_Z, NET_Z, t1);
          const h0 = lerp(GOAL_H, NET_BACK_H, t0);
          const h1 = lerp(GOAL_H, NET_BACK_H, t1);
          staticNetVerts.push(x, (r / sideRows) * h0, z0, x, (r / sideRows) * h1, z1);
        }
      }
      for (let c = 0; c <= sideCols; c += 1) {
        const t = c / sideCols;
        const z = lerp(GOAL_Z, NET_Z, t);
        const h = lerp(GOAL_H, NET_BACK_H, t);
        for (let r = 0; r < sideRows; r += 1) {
          staticNetVerts.push(x, (r / sideRows) * h, z, x, ((r + 1) / sideRows) * h, z);
        }
      }
    }
    const topCols = 24;
    const topRows = 8;
    for (let r = 0; r <= topRows; r += 1) {
      const t = r / topRows;
      const z = lerp(GOAL_Z, NET_Z, t);
      const y = lerp(GOAL_H, NET_BACK_H, t);
      for (let c = 0; c < topCols; c += 1) {
        const x0 = -GOAL_HALF_W + (c / topCols) * GOAL_HALF_W * 2;
        const x1 = -GOAL_HALF_W + ((c + 1) / topCols) * GOAL_HALF_W * 2;
        staticNetVerts.push(x0, y, z, x1, y, z);
      }
    }
    for (let c = 0; c <= topCols; c += 1) {
      const x = -GOAL_HALF_W + (c / topCols) * GOAL_HALF_W * 2;
      for (let r = 0; r < topRows; r += 1) {
        const t0 = r / topRows;
        const t1 = (r + 1) / topRows;
        staticNetVerts.push(x, lerp(GOAL_H, NET_BACK_H, t0), lerp(GOAL_Z, NET_Z, t0), x, lerp(GOAL_H, NET_BACK_H, t1), lerp(GOAL_Z, NET_Z, t1));
      }
    }
    const staticNetGeo = track(new THREE.BufferGeometry());
    staticNetGeo.setAttribute('position', new THREE.Float32BufferAttribute(staticNetVerts, 3));
    const staticNet = new THREE.LineSegments(staticNetGeo, sideNetMat);
    staticNet.renderOrder = 1;
    group.add(staticNet);

    /* ---------- world-space layer for the GLB MatchBall ---------- */
    const ballLayer = new THREE.Group();
    group.add(ballLayer);
    shared.ballLayer = ballLayer;
    if (shared.ball && !shared.ball.parent) ballLayer.add(shared.ball);

    /* ---------- drifting circular GLSL bokeh dust ---------- */
    let seed = 20261225;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    const dustColors = new Float32Array(DUST_COUNT * 3);
    const dustSizes = new Float32Array(DUST_COUNT);
    const dustAlphas = new Float32Array(DUST_COUNT);
    const dustSeeds = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i += 1) {
      // Keep dust behind the camera path (z <= 0.5) so nothing huge drifts past the lens.
      dustPositions[i * 3] = (rand() - 0.5) * 24;
      dustPositions[i * 3 + 1] = 0.35 + rand() * 8.5;
      dustPositions[i * 3 + 2] = -21 + rand() * 21.5;
      dustSizes[i] = 1.4 + rand() * 2.2;
      dustAlphas[i] = 0.08 + rand() * 0.16;
      dustSeeds[i] = rand();
      const pick = rand();
      if (pick < 0.72) dustColors.set(SRGB.cream, i * 3);
      else if (pick < 0.9) dustColors.set([0.62, 0.72, 1.0], i * 3);
      else dustColors.set(SRGB.ember, i * 3);
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustColors, 3));
    dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSizes, 1));
    dustGeo.setAttribute('aAlpha', new THREE.BufferAttribute(dustAlphas, 1));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeeds, 1));
    const dustMat = track(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
        },
        vertexShader: DUST_VERT,
        fragmentShader: DUST_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    dust.renderOrder = 2;
    group.add(dust);

    /* ---------- continuous tapered cobalt + cream ribbon mesh ---------- */
    const trailSampleCount = TRAIL_SEGMENTS + 1;
    const trailPositions = new Float32Array(trailSampleCount * 2 * 3);
    const trailU = new Float32Array(trailSampleCount * 2);
    const trailV = new Float32Array(trailSampleCount * 2);
    for (let i = 0; i < trailSampleCount; i += 1) {
      const u = i / TRAIL_SEGMENTS;
      trailU[i * 2] = u;
      trailV[i * 2] = 1;
      trailU[i * 2 + 1] = u;
      trailV[i * 2 + 1] = -1;
    }
    const trailIndices = new Uint16Array(TRAIL_SEGMENTS * 6);
    for (let i = 0; i < TRAIL_SEGMENTS; i += 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      trailIndices.set([a, b, d, a, d, c], i * 6);
    }
    const trailGeo = track(new THREE.BufferGeometry());
    const trailPosAttr = new THREE.BufferAttribute(trailPositions, 3);
    trailPosAttr.setUsage(THREE.DynamicDrawUsage);
    trailGeo.setAttribute('position', trailPosAttr);
    trailGeo.setAttribute('aU', new THREE.BufferAttribute(trailU, 1));
    trailGeo.setAttribute('aV', new THREE.BufferAttribute(trailV, 1));
    trailGeo.setIndex(new THREE.BufferAttribute(trailIndices, 1));
    const trailMat = track(
      new THREE.ShaderMaterial({
        uniforms: {
          uOpacity: { value: 0 },
          uCobalt: { value: new THREE.Vector3(...SRGB.cobalt) },
          uCream: { value: new THREE.Vector3(...SRGB.cream) },
        },
        vertexShader: TRAIL_VERT,
        fragmentShader: TRAIL_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    trailMat.toneMapped = false;
    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    trailMesh.visible = false;
    trailMesh.renderOrder = 4;
    group.add(trailMesh);

    /* ---------- thin cobalt / cream shockwave rings + ember impact spark ---------- */
    const ringGeo = track(new THREE.RingGeometry(0.3, 0.335, 72));
    const ringMatA = track(
      new THREE.MeshBasicMaterial({
        color: 0x1b3bf5,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    const ringMatB = track(
      new THREE.MeshBasicMaterial({
        color: 0xe1e0cc,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    ringMatA.toneMapped = false;
    ringMatB.toneMapped = false;
    const ringA = new THREE.Mesh(ringGeo, ringMatA);
    const ringB = new THREE.Mesh(ringGeo, ringMatB);
    ringA.position.set(IMPACT_POINT.x, IMPACT_POINT.y, NET_Z + 0.2);
    ringB.position.set(IMPACT_POINT.x, IMPACT_POINT.y, NET_Z + 0.22);
    ringA.visible = false;
    ringB.visible = false;
    ringA.renderOrder = 5;
    ringB.renderOrder = 5;
    group.add(ringA, ringB);

    const sparkTex = track(
      makeRadialTexture([
        [0, 'rgba(255, 246, 230, 1)'],
        [0.16, 'rgba(227, 154, 87, 0.95)'],
        [0.48, 'rgba(227, 154, 87, 0.32)'],
        [1, 'rgba(227, 154, 87, 0)'],
      ])
    );
    const sparkMat = track(
      new THREE.SpriteMaterial({
        map: sparkTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    sparkMat.toneMapped = false;
    const spark = new THREE.Sprite(sparkMat);
    spark.position.copy(IMPACT_POINT);
    spark.scale.setScalar(0.01);
    spark.visible = false;
    spark.renderOrder = 6;
    group.add(spark);

    /* ---------- lighting: cream key + ember rim + cool fill ---------- */
    const hemi = new THREE.HemisphereLight(0xc4d1ff, 0x0c0b09, 1.08);
    const key = new THREE.DirectionalLight(0xfff0dc, 2.45);
    key.position.set(-3.2, 4.6, 5.2);
    const warmRim = new THREE.DirectionalLight(0xffb066, 3.2);
    warmRim.position.set(3.6, 3.2, -3.4);
    const coolRim = new THREE.DirectionalLight(0x93b4ff, 1.6);
    coolRim.position.set(-3.8, 2.4, -3.0);
    const fill = new THREE.DirectionalLight(0x9bbcff, 0.85);
    fill.position.set(4.0, 2.0, 3.0);
    group.add(hemi, key, warmRim, coolRim, fill);

    const netFalloff = new Float32Array(nodeCount);
    const invSigma2 = 1 / (2 * NET_SIGMA * NET_SIGMA);
    for (let i = 0; i < nodeCount; i += 1) {
      const dx = netBaseX[i] - NET_IMPACT_X;
      const dy = netBaseY[i] - NET_IMPACT_Y;
      netFalloff[i] = Math.exp(-(dx * dx + dy * dy) * invSigma2);
    }

    const runtime: StageRuntime = {
      group,
      groundMat,
      dustMat,
      trailMesh,
      trailMat,
      trailPosAttr,
      trailPositions,
      backNetPosAttr,
      backNetPositions,
      backNetNodeIndex,
      netBaseX,
      netBaseY,
      netFalloff,
      ringA,
      ringB,
      spark,
      sparkMat,
      ballLayer,
      lookTarget: new THREE.Vector3(),
      dolly: 0,
    };
    runtimeRef.current = runtime;

    return () => {
      runtimeRef.current = null;
      shared.ballLayer = null;
      if (shared.ball && shared.ball.parent === ballLayer) ballLayer.remove(shared.ball);
      scene.remove(group);
      scene.fog = prevFog ?? null;
      disposables.forEach((resource) => {
        try {
          resource.dispose();
        } catch {
          /* already disposed */
        }
      });
    };
  }, [scene, camera, gl, sharedRef]);

  useFrame((state, rawDelta) => {
    const rt = runtimeRef.current;
    if (!rt || !(camera instanceof THREE.PerspectiveCamera)) return;

    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      onFirstFrame();
    }

    const dt = Math.min(rawDelta, 0.05);
    const shared = sharedRef.current;
    const k = clamp01(shared.sceneMotion.introKick);
    const impact = shared.impactT;

    // Linear clip progress: frame 42 (impact) at 0.65625, frame 64 at 1.0. The ball and
    // trail stay frozen at rest until the boot strikes, then fly across the follow-through.
    const rawFlight = k < KICK_IMPACT_PROGRESS ? 0 : clamp01((k - KICK_IMPACT_PROGRESS) / (1 - KICK_IMPACT_PROGRESS));
    // Slight ease-out along the Bézier arc: 1 - (1 - t)^1.35.
    const flight = rawFlight <= 0 ? 0 : 1 - Math.pow(1 - rawFlight, 1.35);

    rt.dustMat.uniforms.uTime.value = state.clock.elapsedTime;

    /* camera: starts RUNUP_CAMERA_BACK farther along +Z so the poised stance fits during
       the 000→100 hold, then dollies straight along -Z (zero lateral drift) to reach the
       exact original impact framing at KICK_IMPACT_PROGRESS. After impact it eases into
       the gentle exponentially damped forward dolly (1.5 m -Z, 0.2 m lateral). */
    const portrait = camera.aspect < PORTRAIT_ASPECT;
    const targetFov = portrait ? CAM_P_FOV : CAM_L_FOV;
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
    if (portrait) {
      _runupPos.copy(CAM_P_RUNUP_POS);
      _impactPos.copy(CAM_P_IMPACT_POS);
      _endPos.copy(CAM_P_END_POS);
      _runupTarget.copy(CAM_P_RUNUP_TARGET);
      _impactTarget.copy(CAM_P_IMPACT_TARGET);
      _endTarget.copy(CAM_P_END_TARGET);
    } else {
      _runupPos.copy(CAM_L_RUNUP_POS);
      _impactPos.copy(CAM_L_IMPACT_POS);
      _endPos.copy(CAM_L_END_POS);
      _runupTarget.copy(CAM_L_RUNUP_TARGET);
      _impactTarget.copy(CAM_L_IMPACT_TARGET);
      _endTarget.copy(CAM_L_END_TARGET);
    }

    const runPhase = k >= KICK_IMPACT_PROGRESS ? 1 : k / KICK_IMPACT_PROGRESS;
    const runDolly = runPhase <= 0 ? 0 : runPhase * runPhase * (3 - 2 * runPhase);
    const dollyTarget = rawFlight <= 0 ? 0 : rawFlight * rawFlight * (3 - 2 * rawFlight);
    if (shared.qa) {
      rt.dolly = dollyTarget;
    } else if (dollyTarget <= 0) {
      rt.dolly = 0;
    } else {
      rt.dolly += (dollyTarget - rt.dolly) * (1 - Math.exp(-CAM_DOLLY_LAMBDA * dt));
    }
    shared.runDolly = runDolly;
    shared.dolly = rt.dolly;
    _camPos.set(
      lerp(lerp(_runupPos.x, _impactPos.x, runDolly), _endPos.x, rt.dolly),
      lerp(lerp(_runupPos.y, _impactPos.y, runDolly), _endPos.y, rt.dolly),
      lerp(lerp(_runupPos.z, _impactPos.z, runDolly), _endPos.z, rt.dolly)
    );
    camera.position.copy(_camPos);
    rt.lookTarget.set(
      lerp(lerp(_runupTarget.x, _impactTarget.x, runDolly), _endTarget.x, rt.dolly),
      lerp(lerp(_runupTarget.y, _impactTarget.y, runDolly), _endTarget.y, rt.dolly),
      lerp(lerp(_runupTarget.z, _impactTarget.z, runDolly), _endTarget.z, rt.dolly)
    );
    camera.lookAt(rt.lookTarget);
    camera.updateMatrixWorld();

    rt.groundMat.uniforms.uCamPos.value.copy(camera.position);

    // Track where the ball will strike the net on screen for the radial wipe/flash origin.
    _proj.copy(IMPACT_POINT).project(camera);
    shared.impactX = clamp(_proj.x * 0.5 * 100 + 50, 4, 96);
    shared.impactY = clamp(_proj.y * -0.5 * 100 + 50, 6, 94);
    if (shared.qa && shared.qaRoot) {
      shared.qaRoot.style.setProperty('--fi-x', `${shared.impactX.toFixed(2)}%`);
      shared.qaRoot.style.setProperty('--fi-y', `${shared.impactY.toFixed(2)}%`);
    }

    /* MatchBall: rest with rotation reset until frame 42 (KICK_IMPACT_PROGRESS) → launch across the follow-through → rest in the net */
    const ball = shared.ball;
    if (ball) {
      if (rawFlight <= 0) {
        ball.position.copy(BALL_REST_WORLD);
        ball.rotation.set(0, 0, 0);
        ball.visible = true;
      } else {
        evalCubicBezier(flight, _ballP);
        ball.position.copy(_ballP);
        if (impact < 0) {
          ball.visible = true;
          ball.rotation.x -= dt * 26;
          ball.rotation.y += dt * 16;
        } else {
          // Keep the ball in the net after impact (the net bulge + reveal cover it).
          ball.visible = true;
        }
      }
    }

    // QA screen-space probes (read after the ball has been positioned this frame).
    if (shared.qa) {
      if (ball) _proj.copy(ball.position).project(camera);
      else _proj.copy(BALL_REST_WORLD).project(camera);
      shared.ballScreenX = _proj.x * 50 + 50;
      shared.ballScreenY = _proj.y * -50 + 50;
      _proj.set(PLAYER_POS.x, 1.0, PLAYER_POS.z).project(camera);
      shared.playerScreenX = _proj.x * 50 + 50;
      const pelvisProbe = shared.playerProbes[4];
      if (pelvisProbe) {
        pelvisProbe.getWorldPosition(_corner);
        _proj.copy(_corner).project(camera);
        shared.pelvisScreenX = _proj.x * 50 + 50;
        shared.pelvisScreenY = _proj.y * -50 + 50;
      }
      _proj.set(0, GOAL_H, GOAL_Z).project(camera);
      shared.crossbarScreenY = _proj.y * -50 + 50;
      _proj.set(-GOAL_HALF_W, GOAL_H, GOAL_Z).project(camera);
      const leftX = _proj.x * 50 + 50;
      _proj.set(GOAL_HALF_W, GOAL_H, GOAL_Z).project(camera);
      shared.goalWidthPct = _proj.x * 50 + 50 - leftX;
    }

    /* continuous tapered ribbon trailing the ball's eased Bézier flight */
    const trailActive = rawFlight > 0.001 && impact < TRAIL_FADE;
    if (trailActive) {
      rt.trailMesh.visible = true;
      rt.trailMat.uniforms.uOpacity.value = impact <= 0 ? 1 : Math.max(0, 1 - impact / TRAIL_FADE);
      const tailT = Math.max(0, flight - TRAIL_SPAN);
      for (let i = 0; i <= TRAIL_SEGMENTS; i += 1) {
        const u = i / TRAIL_SEGMENTS;
        const t = tailT + (flight - tailT) * u;
        evalCubicBezier(t, _trailP);
        evalCubicBezierTangent(t, _trailTan);
        _trailView.subVectors(camera.position, _trailP).normalize();
        _trailSide.crossVectors(_trailTan, _trailView);
        if (_trailSide.lengthSq() < 1e-6) _trailSide.copy(camera.up);
        else _trailSide.normalize();
        const taper = Math.pow(u, 0.8) * (1 - 0.38 * smoothstep(0.7, 1, u));
        const halfW = TRAIL_MAX_WIDTH * taper;
        const base = i * 6;
        rt.trailPositions[base] = _trailP.x + _trailSide.x * halfW;
        rt.trailPositions[base + 1] = _trailP.y + _trailSide.y * halfW;
        rt.trailPositions[base + 2] = _trailP.z + _trailSide.z * halfW;
        rt.trailPositions[base + 3] = _trailP.x - _trailSide.x * halfW;
        rt.trailPositions[base + 4] = _trailP.y - _trailSide.y * halfW;
        rt.trailPositions[base + 5] = _trailP.z - _trailSide.z * halfW;
      }
      rt.trailPosAttr.needsUpdate = true;
    } else {
      rt.trailMesh.visible = false;
      rt.trailMat.uniforms.uOpacity.value = 0;
    }

    /* Hide the player only when the screen-space box around all skeleton probes (with a
       0.17 m limb/thickness margin) has completely left the camera frame. */
    const parts = shared.playerParts;
    const probes = shared.playerProbes;
    if (parts.length > 0 && probes.length > 0) {
      const focal = 1 / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const frameAspect = Math.max(0.2, camera.aspect);
      let anyInFront = false;
      let minNdcX = Infinity;
      let maxNdcX = -Infinity;
      let minNdcY = Infinity;
      let maxNdcY = -Infinity;
      for (let i = 0; i < probes.length; i += 1) {
        probes[i].getWorldPosition(_corner);
        _view.copy(_corner).applyMatrix4(camera.matrixWorldInverse);
        if (_view.z >= -0.12) continue;
        anyInFront = true;
        const invDepth = 1 / -_view.z;
        const ndcX = (_view.x * focal / frameAspect) * invDepth;
        const ndcY = (_view.y * focal) * invDepth;
        const marginX = (PLAYER_SCREEN_MARGIN_M * focal / frameAspect) * invDepth;
        const marginY = (PLAYER_SCREEN_MARGIN_M * focal) * invDepth;
        if (ndcX - marginX < minNdcX) minNdcX = ndcX - marginX;
        if (ndcX + marginX > maxNdcX) maxNdcX = ndcX + marginX;
        if (ndcY - marginY < minNdcY) minNdcY = ndcY - marginY;
        if (ndcY + marginY > maxNdcY) maxNdcY = ndcY + marginY;
      }
      const playerInFrame =
        anyInFront && maxNdcX >= -1.04 && minNdcX <= 1.04 && maxNdcY >= -1.04 && minNdcY <= 1.04;
      shared.boxMinX = Number.isFinite(minNdcX) ? minNdcX : 0;
      shared.boxMaxX = Number.isFinite(maxNdcX) ? maxNdcX : 0;
      shared.boxNdcYMin = Number.isFinite(minNdcY) ? minNdcY : 0;
      shared.boxNdcYMax = Number.isFinite(maxNdcY) ? maxNdcY : 0;
      if (!playerInFrame && shared.playerHiddenAt < 0) shared.playerHiddenAt = k;
      if (playerInFrame) shared.playerHiddenAt = -1;
      for (let i = 0; i < parts.length; i += 1) {
        if (parts[i].visible !== playerInFrame) parts[i].visible = playerInFrame;
      }
    }

    /* goal net: damped spring bulge after impact.
       x'' + c x' + k x = 0, x(0)=0, x'(0)=impulse → x(t)=impulse/ωd · e^(-ct/2) · sin(ωd t). */
    if (impact >= 0) {
      const tNet = impact * IMPACT_TWEEN_DURATION;
      const bulge = clamp(NET_AMP * Math.exp(-NET_GAMMA * tNet) * Math.sin(NET_OMEGA_D * tNet), 0, 0.9);
      const lineVerts = rt.backNetPositions.length / 3;
      for (let v = 0; v < lineVerts; v += 1) {
        const node = rt.backNetNodeIndex[v];
        const pull = bulge * rt.netFalloff[node];
        const pinch = Math.min(0.42, 0.75 * pull); // net stretches inward toward the strike point
        rt.backNetPositions[v * 3] = rt.netBaseX[node] - (rt.netBaseX[node] - NET_IMPACT_X) * pinch;
        rt.backNetPositions[v * 3 + 1] = rt.netBaseY[node] - (rt.netBaseY[node] - NET_IMPACT_Y) * pinch;
        rt.backNetPositions[v * 3 + 2] = NET_Z - pull;
      }
      rt.backNetPosAttr.needsUpdate = true;
    }

    /* thin cobalt / cream shockwave rings + subtle ember core spark */
    if (impact >= 0) {
      const localA = clamp01(impact / 0.68);
      const localB = clamp01((impact - 0.07) / 0.74);
      if (localA > 0 && localA < 1) {
        rt.ringA.visible = true;
        rt.ringA.scale.setScalar(0.55 + localA * 11.5);
        rt.ringA.material.opacity = Math.pow(1 - localA, 1.4) * 0.95;
      } else {
        rt.ringA.visible = false;
        rt.ringA.material.opacity = 0;
      }
      if (localB > 0 && localB < 1) {
        rt.ringB.visible = true;
        rt.ringB.scale.setScalar(0.5 + localB * 9.5);
        rt.ringB.material.opacity = Math.pow(1 - localB, 1.5) * 0.82;
      } else {
        rt.ringB.visible = false;
        rt.ringB.material.opacity = 0;
      }
      const sparkT = clamp01(impact / 0.22);
      if (sparkT < 1) {
        rt.spark.visible = true;
        const s = 0.18 + sparkT * 0.85;
        rt.spark.scale.set(s, s, 1);
        rt.sparkMat.opacity = Math.pow(1 - sparkT, 1.6) * 0.92;
      } else {
        rt.spark.visible = false;
        rt.sparkMat.opacity = 0;
      }
    } else {
      if (rt.ringA.visible) rt.ringA.visible = false;
      if (rt.ringB.visible) rt.ringB.visible = false;
      if (rt.spark.visible) rt.spark.visible = false;
      rt.sparkMat.opacity = 0;
    }
  });

  return null;
}

/* ------------------------------------------------------------------ */
/*  Component CSS                                                      */
/* ------------------------------------------------------------------ */

const INTRO_CSS = /* css */ `
  .fi-root {
    font-family: 'Almarai', system-ui, sans-serif;
    background: transparent;
  }
  .fi-stage {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .fi-bg {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(62% 48% at 56% 40%, rgba(23, 30, 43, 1) 0%, rgba(23, 30, 43, 0.62) 42%, rgba(23, 30, 43, 0) 76%),
      radial-gradient(100% 28% at 52% 61%, rgba(227, 154, 87, 0.17) 0%, rgba(227, 154, 87, 0.06) 45%, rgba(227, 154, 87, 0) 80%),
      radial-gradient(120% 100% at 50% 42%, #0e1016 0%, ${COLORS.ink} 60%, ${COLORS.ink} 100%);
  }
  .fi-poster {
    position: absolute;
    inset: 0;
    z-index: 5;
    overflow: hidden;
    background: ${COLORS.ink};
  }
  .fi-poster picture,
  .fi-poster img {
    display: block;
    width: 100%;
    height: 100%;
  }
  .fi-poster img {
    object-fit: cover;
    object-position: center;
    user-select: none;
    pointer-events: none;
  }
  .fi-canvas-wrap {
    position: absolute;
    inset: 0;
    z-index: 10;
    opacity: 1;
  }
  .fi-canvas {
    position: absolute;
    inset: 0;
  }
  .fi-vignette {
    position: absolute;
    inset: 0;
    z-index: 15;
    pointer-events: none;
    background: radial-gradient(108% 84% at 48% 46%, transparent 48%, rgba(12, 11, 9, 0.62) 100%);
  }
  .fi-reveal {
    position: absolute;
    inset: 0;
    z-index: 55;
    pointer-events: none;
    background: radial-gradient(circle at var(--fi-x, 68%) var(--fi-y, 42%), #F9F7F2 0%, #F3EFE6 42%, ${COLORS.cream} 100%);
    -webkit-clip-path: circle(var(--fi-reveal, 0%) at var(--fi-x, 68%) var(--fi-y, 42%));
    clip-path: circle(var(--fi-reveal, 0%) at var(--fi-x, 68%) var(--fi-y, 42%));
    will-change: clip-path;
  }
  .fi-reveal-glow {
    position: absolute;
    left: var(--fi-x, 68%);
    top: var(--fi-y, 42%);
    width: 0;
    height: 0;
    z-index: 56;
    pointer-events: none;
    transform: translate(-50%, -50%);
    border-radius: 9999px;
    border: 2px solid rgba(249, 247, 242, 0.85);
    box-shadow:
      0 0 36px 14px rgba(249, 247, 242, 0.55),
      0 0 90px 42px rgba(227, 154, 87, 0.22);
    opacity: 0;
    will-change: width, height, opacity;
  }
  .fi-flash {
    position: absolute;
    inset: 0;
    z-index: 60;
    opacity: 0;
    pointer-events: none;
    background: radial-gradient(circle var(--fi-flash-r, 10vmax) at var(--fi-x, 68%) var(--fi-y, 42%), rgba(249, 247, 242, 0.92) 0%, rgba(225, 224, 204, 0.55) 18%, rgba(227, 154, 87, 0.26) 38%, transparent 68%);
    will-change: opacity, background;
  }
  .fi-counter {
    font-family: 'Anton', Impact, sans-serif;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.04em;
  }
  .fi-skip {
    font-family: 'Almarai', system-ui, sans-serif;
  }
`;

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function FootballIntro({ onComplete }: FootballIntroProps) {
  // Decide on the very first render so the stadium mounts with the first paint (no null frame).
  const [play] = useState(() => canPlayIntro());

  const rootRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const revealGlowRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});

  const qaRef = useRef<QAMode | null | undefined>(undefined);
  if (qaRef.current === undefined) qaRef.current = readQAMode();

  const sharedRef = useRef<SharedState>({
    sceneMotion: { introKick: 0 },
    impactT: -1,
    impactX: 68,
    impactY: 42,
    modelState: 'pending',
    playerParts: [],
    playerHiddenAt: -1,
    ball: null,
    ballLayer: null,
    clipHasBallTrack: false,
    clipName: '',
    clipDuration: 0,
    playerProbes: [],
    boxMinX: 0,
    boxMaxX: 0,
    boxNdcYMin: 0,
    boxNdcYMax: 0,
    qa: false,
    qaRoot: null,
    dolly: 0,
    runDolly: 0,
    ballScreenX: 0,
    ballScreenY: 0,
    playerScreenX: 0,
    pelvisScreenX: 0,
    pelvisScreenY: 0,
    crossbarScreenY: 0,
    goalWidthPct: 0,
  });

  // The R3F canvas is created before/independent of the GLB; both gates must be open before
  // the run-up starts. canvasReadyRef survives StrictMode effect re-runs.
  const canvasReadyRef = useRef(false);
  const gateRef = useRef({
    modelGate: false,
    kickStarted: false,
  });
  const startKickRef = useRef<() => void>(() => {});

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Client-only bypass: honours reduced motion / once-per-session.
  useEffect(() => {
    if (!canPlayIntro()) onCompleteRef.current?.();
  }, []);

  // Fires on the first actual WebGL frame (not on context creation), so the run-up never
  // advances while the canvas is still blank. The frame-0 poster stays up through that first
  // presented frame and is removed right after, giving a seamless poster → live transition.
  const handleCanvasReady = useCallback(() => {
    canvasReadyRef.current = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const poster = posterRef.current;
        if (poster) poster.style.display = 'none';
      });
    });
    startKickRef.current();
  }, []);

  const handleModelReady = useCallback(() => {
    const shared = sharedRef.current;
    shared.modelState = 'ready';
    gateRef.current.modelGate = true;
    startKickRef.current();
  }, []);

  const handleModelError = useCallback(() => {
    const shared = sharedRef.current;
    if (shared.modelState === 'pending') shared.modelState = 'error';
    gateRef.current.modelGate = true;
    startKickRef.current();
  }, []);

  useEffect(() => {
    if (!play) return undefined;
    const root = rootRef.current;
    if (!root) return undefined;

    const shared = sharedRef.current;
    const qa = qaRef.current;
    const qaMode = qa !== null;

    gsap.ticker.lagSmoothing(0);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    shared.sceneMotion.introKick = 0;
    shared.impactT = -1;
    shared.playerHiddenAt = -1;
    shared.qa = qaMode;
    shared.qaRoot = qaMode ? root : null;
    shared.dolly = 0;
    shared.runDolly = 0;

    if (counterRef.current) counterRef.current.textContent = '000';
    const canvasWrap = canvasWrapRef.current;
    const flash = flashRef.current;
    if (flash) {
      flash.style.opacity = '0';
      flash.style.setProperty('--fi-flash-r', '8vmax');
    }

    // Radial clip-path reveal helpers: circle(0%) → circle(150%) around the projected impact point.
    const refBox = Math.hypot(window.innerWidth, window.innerHeight) / Math.SQRT2;
    const vmax = Math.max(window.innerWidth, window.innerHeight, 1);
    const setReveal = (radiusPct: number, glowOpacity = 0) => {
      const revealEl = revealRef.current;
      if (revealEl) revealEl.style.setProperty('--fi-reveal', `${radiusPct.toFixed(2)}%`);
      const glowEl = revealGlowRef.current;
      if (glowEl) {
        // CSS vmax = 1% of the larger viewport side, so multiply the ratio by 100.
        const diameterVmax = ((2 * (radiusPct / 100) * refBox) / vmax) * 100;
        glowEl.style.width = `${diameterVmax.toFixed(3)}vmax`;
        glowEl.style.height = `${diameterVmax.toFixed(3)}vmax`;
        glowEl.style.opacity = glowOpacity.toFixed(3);
      }
    };
    const revealGlowAt = (progress: number) => {
      const p = clamp01(progress);
      return Math.min(1, p * 12) * Math.pow(1 - p, 1.15) * 0.9;
    };
    setReveal(0, 0);

    let completed = false;
    let kickTl: gsap.core.Timeline | null = null;
    let impactTween: gsap.core.Tween | null = null;
    let exitTl: gsap.core.Timeline | null = null;
    let fallbackTimer: number | null = null;
    let watchdogTimer: number | null = null;
    let poiseTimer: number | null = null;

    const clearTimers = () => {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      if (watchdogTimer !== null) {
        window.clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (poiseTimer !== null) {
        window.clearTimeout(poiseTimer);
        poiseTimer = null;
      }
    };

    const finish = () => {
      if (completed) return;
      completed = true;
      clearTimers();
      markIntroSeen();
      // If the GLB never became the active model, drop its (possibly pending/error) cache entry
      // so a late response cannot hold memory or attach after the intro is gone.
      if (shared.modelState !== 'ready') {
        try {
          useGLTF.clear(MODEL_URL);
        } catch {
          /* cache already empty */
        }
      }
      onCompleteRef.current?.();
    };

    const killAnimations = () => {
      kickTl?.kill();
      impactTween?.kill();
      exitTl?.kill();
      gsap.killTweensOf(shared);
      gsap.killTweensOf(shared.sceneMotion);
    };

    skipRef.current = () => {
      if (completed) return;
      killAnimations();
      finish();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        skipRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    /* ---- QA / deterministic screenshot seek mode (?introSeek=0.656) ---- */
    if (qaMode) {
      root.dataset.phase = 'qa';
      shared.sceneMotion.introKick = 0;
      shared.impactT = -1;
      gateRef.current = { modelGate: false, kickStarted: false };

      const applyQA = (k: number, impactT: number, revealProgress = qa?.reveal ?? 0) => {
        shared.sceneMotion.introKick = clamp01(k);
        shared.impactT = impactT;
        root.dataset.kick = shared.sceneMotion.introKick.toFixed(3);
        root.dataset.impact = impactT.toFixed(3);
        if (counterRef.current) {
          const pct = Math.round(clamp01(shared.sceneMotion.introKick / KICK_IMPACT_PROGRESS) * 100);
          counterRef.current.textContent = String(pct).padStart(3, '0');
        }
        const rp = clamp01(revealProgress);
        root.dataset.reveal = rp.toFixed(3);
        if (qa && impactT >= 0) {
          root.style.setProperty('--fi-x', `${shared.impactX.toFixed(2)}%`);
          root.style.setProperty('--fi-y', `${shared.impactY.toFixed(2)}%`);
        }
        setReveal(rp * 150, rp > 0 ? revealGlowAt(rp) : 0);
      };

      startKickRef.current = () => {
        if (gateRef.current.kickStarted || shared.modelState !== 'ready') return;
        gateRef.current.kickStarted = true;
        applyQA(qa?.seek ?? 0, qa?.impact ?? -1, qa?.reveal ?? 0);
      };

      window.__introQA = {
        set: (k: number, impactT = -1, reveal = 0) => applyQA(k, impactT, reveal),
        snapshot: () => ({
          phase: root.dataset.phase ?? '',
          kick: shared.sceneMotion.introKick,
          introKick: shared.sceneMotion.introKick,
          impactT: shared.impactT,
          modelState: shared.modelState,
          clipName: shared.clipName,
          clipDuration: shared.clipDuration,
          clipHasBallTrack: shared.clipHasBallTrack,
          ballAttached: Boolean(shared.ball && shared.ball.parent),
          playerVisible: shared.playerParts.length > 0 && shared.playerParts.every((p) => p.visible),
          probes: shared.playerProbes.length,
          playerHiddenAt: shared.playerHiddenAt,
          boxMinX: +shared.boxMinX.toFixed(3),
          boxMaxX: +shared.boxMaxX.toFixed(3),
          boxMinY: +shared.boxNdcYMin.toFixed(3),
          boxMaxY: +shared.boxNdcYMax.toFixed(3),
          impactX: +shared.impactX.toFixed(2),
          impactY: +shared.impactY.toFixed(2),
          dolly: +shared.dolly.toFixed(3),
          runDolly: +shared.runDolly.toFixed(3),
          ballScreenX: +shared.ballScreenX.toFixed(1),
          ballScreenY: +shared.ballScreenY.toFixed(1),
          playerScreenX: +shared.playerScreenX.toFixed(1),
          pelvisScreenX: +shared.pelvisScreenX.toFixed(1),
          pelvisScreenY: +shared.pelvisScreenY.toFixed(1),
          crossbarScreenY: +shared.crossbarScreenY.toFixed(1),
          goalWidthPct: +shared.goalWidthPct.toFixed(1),
          reveal: root.dataset.reveal ?? '0',
          canvasOpacity: canvasWrap ? +Number(window.getComputedStyle(canvasWrap).opacity || 1).toFixed(2) : 0,
        }),
      };

      fallbackTimer = window.setTimeout(() => {
        if (shared.modelState === 'pending') {
          shared.modelState = 'timeout';
        }
      }, 7000);

      if (shared.modelState === 'ready') {
        startKickRef.current();
      }

      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        killAnimations();
        clearTimers();
        gsap.killTweensOf(shared);
        gsap.killTweensOf(shared.sceneMotion);
        document.body.style.overflow = previousOverflow;
        if (window.__introQA) delete window.__introQA;
      };
    }

    /* ---- normal choreography ---- */
    root.dataset.phase = 'loading';
    root.dataset.kick = '0';
    root.dataset.impact = '-1';
    gateRef.current = {
      modelGate: shared.modelState === 'ready' || shared.modelState === 'error' || shared.modelState === 'timeout',
      kickStarted: false,
    };

    const setFlash = (radius: number, opacity: number) => {
      if (!flash) return;
      flash.style.setProperty('--fi-flash-r', `${radius.toFixed(2)}vmax`);
      flash.style.opacity = opacity.toFixed(3);
    };

    const applyImpactOrigin = () => {
      root.style.setProperty('--fi-x', `${shared.impactX.toFixed(2)}%`);
      root.style.setProperty('--fi-y', `${shared.impactY.toFixed(2)}%`);
    };

    const runFallbackExit = () => {
      // Model failed or timed out: leave the static stadium behind a clean radial reveal.
      root.dataset.phase = 'fallback';
      root.style.setProperty('--fi-x', '50%');
      root.style.setProperty('--fi-y', '44%');
      root.style.pointerEvents = 'none';
      if (hudRef.current) {
        gsap.to(hudRef.current, { opacity: 0, duration: 0.18, ease: 'power1.out' });
      }
      setReveal(0, 0);
      const reveal = { r: 0 };
      const tl = gsap.timeline({ onComplete: finish });
      exitTl = tl;
      tl.to(
        reveal,
        {
          r: 150,
          duration: 0.55,
          ease: REVEAL_EASE,
          onUpdate: () => {
            const p = clamp01(reveal.r / 150);
            setReveal(reveal.r, revealGlowAt(p));
          },
          onComplete: () => setReveal(150, 0),
        },
        0.05
      );
    };

    const triggerImpact = () => {
      if (completed) return;
      root.dataset.phase = 'impact';
      shared.impactT = 0;
      applyImpactOrigin();
      setReveal(0, 0);

      impactTween = gsap.to(shared, {
        impactT: 1,
        duration: IMPACT_TWEEN_DURATION,
        ease: 'none',
        onUpdate: () => {
          root.dataset.impact = shared.impactT.toFixed(3);
        },
      });

      const tl = gsap.timeline({ onComplete: finish });
      exitTl = tl;
      root.style.pointerEvents = 'none';

      // Micro-shake: max 4px, restrained and safely under the 5px limit.
      if (shakeRef.current) {
        tl.to(
          shakeRef.current,
          {
            keyframes: [
              { x: -4, y: 3, duration: 0.05 },
              { x: 3.5, y: -3.5, duration: 0.05 },
              { x: -2.5, y: 2.5, duration: 0.05 },
              { x: 1.5, y: -1.5, duration: 0.05 },
              { x: 0, y: 0, duration: 0.06 },
            ],
            ease: 'none',
          },
          0
        );
      }
      if (hudRef.current) {
        tl.to(hudRef.current, { opacity: 0, duration: 0.18, ease: 'power1.out' }, 0);
      }

      // Brief soft warm cream bloom at the impact point.
      const bloom = { r: 8, a: 0.82 };
      tl.to(
        bloom,
        {
          r: 78,
          a: 0,
          duration: 0.42,
          ease: 'power2.out',
          onUpdate: () => setFlash(bloom.r, bloom.a),
        },
        0
      );

      // Clean radial clip-path reveal: circle(0% at X% Y%) → circle(150% at X% Y%)
      // over 0.6 s with cubic-bezier(0.22, 1, 0.36, 1) + warm cream leading-edge glow.
      const reveal = { r: 0 };
      tl.to(
        reveal,
        {
          r: 150,
          duration: WIPE_DURATION,
          ease: REVEAL_EASE,
          onUpdate: () => {
            const p = clamp01(reveal.r / 150);
            setReveal(reveal.r, revealGlowAt(p));
          },
          onComplete: () => setReveal(150, 0),
        },
        IMPACT_BEAT
      );
    };

    const syncCounter = (progress: number) => {
      if (!counterRef.current) return;
      const pct = Math.round(clamp01(progress / KICK_IMPACT_PROGRESS) * 100);
      counterRef.current.textContent = String(pct).padStart(3, '0');
    };

    const startKickNow = () => {
      const gate = gateRef.current;
      if (gate.kickStarted || completed) return;
      if (!gate.modelGate) return;
      const modelReady = shared.modelState === 'ready';
      // The run-up waits for the first real WebGL frame; the error/timeout fallback exits
      // even if WebGL never paints so the intro can never hang on the poster.
      if (modelReady && !canvasReadyRef.current) return;
      gate.kickStarted = true;

      if (!modelReady) {
        runFallbackExit();
        return;
      }

      // Start the run-up right after a tiny frame-0 poise beat. The 000 → 100 counter is
      // driven frame-for-frame from the clip progress, hitting 100 exactly at frame 42 impact.
      poiseTimer = window.setTimeout(() => {
        poiseTimer = null;
        if (completed) return;
        root.dataset.phase = 'kick';
        kickTl = gsap.timeline({ onComplete: triggerImpact });
        kickTl.to(
          shared.sceneMotion,
          {
            introKick: 1,
            duration: KICK_PLAY_DURATION,
            ease: 'none',
            onUpdate: () => {
              const progress = shared.sceneMotion.introKick;
              root.dataset.kick = progress.toFixed(3);
              syncCounter(progress);
            },
          },
          0
        );
      }, POISE_BEAT * 1000);
    };
    startKickRef.current = startKickNow;

    // 1) Safety fallback: never deadlock if the GLB never resolves.
    fallbackTimer = window.setTimeout(() => {
      if (shared.modelState === 'pending') {
        shared.modelState = 'timeout';
      }
      gateRef.current.modelGate = true;
      startKickRef.current();
    }, MODEL_FALLBACK_MS);

    // 2) Last-resort watchdog (tab stalls, unexpected exception, etc.).
    watchdogTimer = window.setTimeout(() => {
      skipRef.current();
    }, WATCHDOG_MS);

    // If canvas + model gates were already open before this effect ran (cached / StrictMode
    // remount), start the poise beat immediately.
    startKickRef.current();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      killAnimations();
      clearTimers();
      gsap.killTweensOf(shared);
      gsap.killTweensOf(shared.sceneMotion);
      document.body.style.overflow = previousOverflow;
    };
  }, [play]);

  if (!play) return null;

  const dprCap = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const rootStyle = {
    '--fi-x': '68%',
    '--fi-y': '42%',
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      data-splash="true"
      data-phase="loading"
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
      className="fi-root fixed inset-0 z-[220] select-none overflow-hidden"
      style={rootStyle}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&family=Anton&display=swap"
        rel="stylesheet"
      />
      <style>{INTRO_CSS}</style>

      <div className="fi-stage">
        <div ref={shakeRef} className="absolute inset-0">
          <div className="fi-bg" aria-hidden="true" />

          <div ref={posterRef} className="fi-poster" aria-hidden="true">
            <picture>
              <source media="(max-aspect-ratio: 82/100)" srcSet="/poster/intro-poster-portrait.webp" />
              <img
                src="/poster/intro-poster-desktop.webp"
                alt=""
                draggable={false}
                decoding="sync"
                fetchPriority="high"
              />
            </picture>
          </div>

          <div ref={canvasWrapRef} className="fi-canvas-wrap">
            <IntroErrorBoundary onError={handleModelError}>
              <Canvas
                className="fi-canvas"
                dpr={dprCap}
                camera={{
                  fov: CAM_L_FOV,
                  near: 0.1,
                  far: 140,
                  position: [CAM_L_RUNUP_POS.x, CAM_L_RUNUP_POS.y, CAM_L_RUNUP_POS.z],
                }}
                gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
                onCreated={({ gl }) => {
                  gl.toneMapping = THREE.NeutralToneMapping;
                  gl.toneMappingExposure = 1.06;
                  gl.outputColorSpace = THREE.SRGBColorSpace;
                  gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
                  gl.setClearColor(0x000000, 0);
                }}
              >
                <StageScene sharedRef={sharedRef} onFirstFrame={handleCanvasReady} />
                <IntroErrorBoundary onError={handleModelError}>
                  <Suspense fallback={null}>
                    <KickPlayer sharedRef={sharedRef} onReady={handleModelReady} onError={handleModelError} />
                  </Suspense>
                </IntroErrorBoundary>
              </Canvas>
            </IntroErrorBoundary>
          </div>

          <div className="fi-vignette" aria-hidden="true" />

          <div ref={hudRef} className="pointer-events-none absolute inset-0 z-40">
            <button
              type="button"
              onClick={() => skipRef.current()}
              className="fi-skip pointer-events-auto absolute right-5 top-5 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#E1E0CC]/25 bg-[#171E2B] px-5 text-sm font-bold text-[#E1E0CC] transition-colors duration-200 hover:border-[#E39A57] hover:bg-[#E39A57] hover:text-[#0C0B09] focus-visible:border-[#E39A57] focus-visible:bg-[#E39A57] focus-visible:text-[#0C0B09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E39A57] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0B09] sm:right-8 sm:top-7"
            >
              Skip
            </button>

            <div className="absolute bottom-5 left-5 flex flex-col gap-2 sm:bottom-8 sm:left-8">
              <span
                ref={counterRef}
                className="fi-counter block text-[clamp(2.6rem,6vw,4.2rem)] leading-none text-[#E1E0CC]"
              >
                000
              </span>
              <span
                aria-hidden="true"
                className="block h-[2px] w-24 origin-left bg-gradient-to-r from-[#E39A57] via-[#E1E0CC]/70 to-transparent sm:w-32"
              />
            </div>
          </div>
        </div>
      </div>

      <div ref={revealRef} className="fi-reveal" aria-hidden="true" />
      <div ref={revealGlowRef} className="fi-reveal-glow" aria-hidden="true" />
      <div ref={flashRef} className="fi-flash" aria-hidden="true" />
    </div>
  );
}

declare global {
  interface Window {
    __introQA?: {
      set: (kick: number, impactT?: number, reveal?: number) => void;
      snapshot: () => Record<string, unknown>;
    };
  }
}
