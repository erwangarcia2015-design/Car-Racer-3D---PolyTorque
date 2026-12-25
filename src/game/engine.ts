import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createBarrier,
  createBoostPad,
  createCargoDrone,
  createCoinMesh,
  createJumpRamp,
  createMountainRing,
  createOverheadGantry,
  createPlayerCar,
  createPowerUpMesh,
  createRivalGate,
  createSceneryProp,
  createSkyDome,
  createStreetLamp,
  createTrafficCar,
  createTruck,
  type PlayerCarRig,
} from './models';
import {
  createContactShadowTexture,
  createGroundGridTexture,
  createHazardTexture,
  createHeadlightBeamTexture,
  createRoadRoughnessTexture,
  createRoadTexture,
  createSunTexture,
  createUnderglowTexture,
} from './textures';
import {
  getCarSpec,
  getNitroFxKit,
  getPaintFinish,
  getRimFinish,
  getUnderglowKit,
  type BiomeTheme,
  type CameraMode,
  type CarBodyId,
  type GameMode,
  type GamePhase,
  type HudSnapshot,
  type PowerUpType,
  type RunStats,
  type TuningKey,
  type UpgradeCard,
} from './types';

const LANE_WIDTH = 3.45;
const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH] as const;
const ROAD_WIDTH = 12.6;
const ROAD_LENGTH = 260;

interface ObstacleEntity {
  id: number;
  mesh: THREE.Group;
  kind: 'sedan' | 'truck' | 'barrier' | 'drone';
  label: string;
  lane: number;
  targetLane: number;
  willSwitchLane: boolean;
  switched: boolean;
  switchTriggerZ: number;
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  speedFactor: number;
  nearMissed: boolean;
}

interface CollectibleEntity {
  id: number;
  mesh: THREE.Group;
  kind: 'coin' | PowerUpType;
  lane: number;
  x: number;
  z: number;
  y: number;
  collected: boolean;
}

interface RoadFeatureEntity {
  id: number;
  mesh: THREE.Group;
  kind: 'boost_pad' | 'jump_ramp';
  lane: number;
  x: number;
  z: number;
  triggered: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SpeedStreak {
  mesh: THREE.Mesh;
  speedMult: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onBonusCallout: (text: string, accent: string) => void;
  onMilestone: (distance: number, speedKmh: number, nearMisses: number, combo: number) => void;
  onCrash: (stats: RunStats) => void;
  onContextLost: () => void;
  onMuteChange?: (muted: boolean) => void;
}

const TRAFFIC_COLORS = [0x3b82f6, 0xef4444, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xd1d5db, 0x1f2937];

export class OverdriveEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound: SoundEngine;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private envMap: THREE.Texture;

  private theme: BiomeTheme;
  private carId: CarBodyId = 'strada';
  private paintId = 'pearl';
  private glowId = 'ice-cyan';
  private rimId = 'alloy';
  private flameId = 'cyan-flame';
  private nextRunFreeShield = false;
  private shopFlamePreview = false;
  private mode: GameMode = 'endless';
  private tuning: Record<TuningKey, number> = {
    engine: 0,
    nitro: 0,
    magnet: 0,
    economy: 0,
    handling: 0,
    brakes: 0,
    slipstream: 0,
    armor: 0,
  };
  private bankCoins = 0;
  private bestDistance = 0;
  private activeUpgrade: UpgradeCard | null = null;
  private phase: GamePhase = 'menu';
  private cameraMode: CameraMode = 'chase';

  private skyMat!: THREE.ShaderMaterial;
  private sunMesh!: THREE.Mesh;
  private sunTex!: THREE.CanvasTexture;
  private starsPoints: THREE.Points | null = null;
  private mountainGroup = new THREE.Group();
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private roadMesh!: THREE.Mesh;
  private roadTex!: THREE.CanvasTexture;
  private roadRoughTex!: THREE.CanvasTexture;
  private groundMesh!: THREE.Mesh;
  private groundTex!: THREE.CanvasTexture;
  private hazardTex!: THREE.CanvasTexture;
  private shadowTex!: THREE.CanvasTexture;
  private underglowTex!: THREE.CanvasTexture;
  private beamTex!: THREE.CanvasTexture;
  private rails: THREE.Mesh[] = [];
  private sceneryGroup = new THREE.Group();
  private lampsGroup = new THREE.Group();
  private gantriesGroup = new THREE.Group();
  private speedLinesGroup = new THREE.Group();
  private weatherPoints: THREE.Points | null = null;
  private rivalGate: THREE.Group;
  private rivalGateActive = false;
  private rivalGateZ = -300;
  private rivalGatePassed = false;

  private playerRig: PlayerCarRig;
  private obstaclesGroup = new THREE.Group();
  private collectiblesGroup = new THREE.Group();
  private featuresGroup = new THREE.Group();
  private particlesGroup = new THREE.Group();

  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private features: RoadFeatureEntity[] = [];
  private particles: Particle[] = [];
  private particleMaterials = new Map<number, THREE.MeshBasicMaterial>();
  private speedStreaks: SpeedStreak[] = [];
  private sceneryItems: { mesh: THREE.Group; z: number }[] = [];
  private lampItems: { mesh: THREE.Group; z: number }[] = [];
  private gantryItems: { mesh: THREE.Group; z: number }[] = [];

  private nextEntityId = 1;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private hudEmitAccum = 0;

  // Player & run state
  private targetLane = 1;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private playerRoll = 0;
  private playerYaw = 0;
  private currentSpeed = 34;
  private baseTargetSpeed = 34;
  private surgeTimer = 0;
  private hornFlashTimer = 0;
  private timeRemaining = 60;
  private distance = 0;
  private score = 0;
  private highScore = 0;
  private topSpeedKmh = 0;
  private coins = 0;
  private nearMisses = 0;
  private boostPadsHit = 0;
  private jumpsCleared = 0;
  private draftsCompleted = 0;
  private draftTimer = 0;
  private isDrafting = false;
  private combo = 1;
  private maxCombo = 1;
  private comboTimer = 0;
  private nitro = 70;
  private isBoosting = false;
  private isBraking = false;
  private shieldActive = false;
  private magnetTimer = 0;
  private slowMoTimer = 0;
  private milestoneStage = 0;
  private runDuration = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private invulnTimer = 0;
  private crashSpin = 0;
  private camRoll = 0;
  private attractDecisionTimer = 0;
  private shopOrbitAngle = 0.6;

  private spawnTimer = 0.8;
  private coinTimer = 0.6;
  private powerUpTimer = 9;
  private featureTimer = 6;

  private keyBoostHeld = false;
  private keyBrakeHeld = false;
  private touchBoostHeld = false;
  private touchBrakeHeld = false;
  private brakeParticleAccum = 0;
  private touchStartX: number | null = null;
  private touchStartY: number | null = null;

  private particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  private _chromaColor = new THREE.Color();
  private _chromaColor2 = new THREE.Color();

  constructor(
    container: HTMLElement,
    initialTheme: BiomeTheme,
    initialConfig: {
      carId: CarBodyId;
      paintId: string;
      glowId: string;
      rimId?: string;
      flameId?: string;
      nextRunFreeShield?: boolean;
      tuning: Record<TuningKey, number>;
      highScore: number;
      bestDistance: number;
      bankCoins: number;
    },
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.theme = initialTheme;
    this.carId = initialConfig.carId;
    this.paintId = initialConfig.paintId;
    this.glowId = initialConfig.glowId;
    this.rimId = initialConfig.rimId ?? 'alloy';
    this.flameId = initialConfig.flameId ?? 'cyan-flame';
    this.nextRunFreeShield = Boolean(initialConfig.nextRunFreeShield);
    this.tuning = { ...initialConfig.tuning };
    this.highScore = initialConfig.highScore;
    this.bestDistance = initialConfig.bestDistance;
    this.bankCoins = initialConfig.bankCoins;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.2, 360);
    this.camera.position.set(0, 4.4, 9.2);
    this.camera.lookAt(0, 1.25, -18);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    this.shadowTex = createContactShadowTexture();
    this.underglowTex = createUnderglowTexture();
    this.beamTex = createHeadlightBeamTexture();

    this.buildWorldBase();
    this.rivalGate = createRivalGate();
    this.rivalGate.visible = false;
    this.scene.add(this.rivalGate);

    this.playerRig = createPlayerCar(
      this.carId,
      getPaintFinish(this.paintId),
      getUnderglowKit(this.glowId),
      this.shadowTex,
      this.underglowTex,
      this.beamTex,
      this.theme.accentColor,
      getRimFinish(this.rimId),
      getNitroFxKit(this.flameId),
    );
    this.scene.add(this.playerRig.group);
    this.scene.add(this.obstaclesGroup);
    this.scene.add(this.collectiblesGroup);
    this.scene.add(this.featuresGroup);
    this.scene.add(this.particlesGroup);
    this.scene.add(this.sceneryGroup);
    this.scene.add(this.lampsGroup);
    this.scene.add(this.gantriesGroup);
    this.scene.add(this.mountainGroup);
    this.scene.add(this.speedLinesGroup);

    this.buildSpeedLines();
    this.applyTheme(this.theme);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private buildWorldBase(): void {
    this.skyMat = createSkyDome(this.theme.skyColor, this.theme.horizonColor);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 14), this.skyMat);
    this.scene.add(sky);

    // Subtle crisp starfield dome
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 240;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r + 18;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe6f1ff, size: 1.15, transparent: true, opacity: 0.55, fog: false }),
    );
    this.scene.add(this.starsPoints);

    // Striped glowing horizon sun disc
    this.sunTex = createSunTexture(this.theme.sunColor, this.theme.accentColor);
    this.sunMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(68, 68),
      new THREE.MeshBasicMaterial({ map: this.sunTex, transparent: true, fog: false, depthWrite: false }),
    );
    this.sunMesh.position.set(0, 24, -220);
    this.scene.add(this.sunMesh);

    this.hemiLight = new THREE.HemisphereLight(0x9fc8ff, 0x2a1f36, 1.0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffebd2, 1.9);
    this.keyLight.position.set(16, 28, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    this.keyLight.shadow.camera.left = -20;
    this.keyLight.shadow.camera.right = 20;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -28;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x6bd4ff, 0.72);
    rimLight.position.set(-14, 10, -25);
    this.scene.add(rimLight);

    this.groundTex = createGroundGridTexture(this.theme, this.maxAnisotropy);
    this.groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(380, 420),
      new THREE.MeshStandardMaterial({ map: this.groundTex, roughness: 0.94, metalness: 0.06 }),
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.set(0, -0.08, -95);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    this.roadTex = createRoadTexture(this.theme, this.maxAnisotropy);
    this.roadRoughTex = createRoadRoughnessTexture(this.theme.weather === 'rain', this.maxAnisotropy);
    this.roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_LENGTH),
      new THREE.MeshStandardMaterial({
        map: this.roadTex,
        roughnessMap: this.roadRoughTex,
        roughness: 1.0,
        metalness: 0.22,
      }),
    );
    this.roadMesh.rotation.x = -Math.PI / 2;
    this.roadMesh.position.set(0, 0, -ROAD_LENGTH / 2 + 28);
    this.roadMesh.receiveShadow = true;
    this.scene.add(this.roadMesh);

    const railGeo = new THREE.BoxGeometry(0.32, 0.78, ROAD_LENGTH);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.42, metalness: 0.78 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * (ROAD_WIDTH / 2 + 0.18), 0.39, -ROAD_LENGTH / 2 + 28);
      rail.receiveShadow = true;
      this.scene.add(rail);
      this.rails.push(rail);
    }

    this.hazardTex = createHazardTexture(this.theme.accentColor, this.maxAnisotropy);
  }

  private buildSpeedLines(): void {
    const geo = new THREE.BoxGeometry(0.05, 0.05, 6.5);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    for (let i = 0; i < 20; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      const side = i % 2 === 0 ? -1 : 1;
      mesh.position.set(side * (5.2 + Math.random() * 6.5), 1.4 + Math.random() * 5.8, -Math.random() * 75);
      mesh.visible = false;
      this.speedLinesGroup.add(mesh);
      this.speedStreaks.push({ mesh, speedMult: 1.6 + Math.random() * 1.1 });
    }
  }

  private getParticleMaterial(colorHex: number): THREE.MeshBasicMaterial {
    let mat = this.particleMaterials.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this.particleMaterials.set(colorHex, mat);
    }
    return mat;
  }

  private disposeObjectResources(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry && !mesh.geometry.userData?.shared && mesh.geometry !== this.particleGeo) {
        mesh.geometry.dispose();
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const m of mats) {
        if (m && !m.userData?.shared) {
          m.dispose();
        }
      }
    });
  }

  public setCarAndPaint(
    carId: CarBodyId,
    paintId: string,
    glowId?: string,
    rimId?: string,
    flameId?: string,
  ): void {
    const nextGlowId = glowId ?? this.glowId;
    const nextRimId = rimId ?? this.rimId;
    const nextFlameId = flameId ?? this.flameId;
    const carChanged = this.carId !== carId;
    this.carId = carId;
    this.paintId = paintId;
    this.glowId = nextGlowId;
    this.rimId = nextRimId;
    this.flameId = nextFlameId;

    const paint = getPaintFinish(paintId);
    const glow = getUnderglowKit(nextGlowId);
    const rim = getRimFinish(nextRimId);
    const flame = getNitroFxKit(nextFlameId);

    if (carChanged) {
      const prevPos = this.playerRig.group.position.clone();
      const prevRot = this.playerRig.group.rotation.clone();
      const oldGroup = this.playerRig.group;
      this.scene.remove(oldGroup);
      this.disposeObjectResources(oldGroup);

      this.playerRig = createPlayerCar(
        carId,
        paint,
        glow,
        this.shadowTex,
        this.underglowTex,
        this.beamTex,
        this.theme.accentColor,
        rim,
        flame,
      );
      this.playerRig.group.position.copy(prevPos);
      this.playerRig.group.rotation.copy(prevRot);
      // Keep headlights off while rotating inside the Car Shop showroom
      const showBeams = this.phase !== 'shop';
      this.playerRig.headlightBeamLeft.visible = showBeams;
      this.playerRig.headlightBeamRight.visible = showBeams;
      this.scene.add(this.playerRig.group);
    } else {
      this.playerRig.paintMat.color.set(paint.hex);
      this.playerRig.paintMat.metalness = paint.metalness;
      this.playerRig.paintMat.roughness = paint.roughness;
      this.playerRig.paintMat.clearcoat = paint.finishType === 'Matte' ? 0.18 : 1;
      this.playerRig.paintMat.clearcoatRoughness =
        paint.finishType === 'Matte'
          ? 0.6
          : paint.finishType === 'Chrome'
            ? 0.04
            : Math.min(0.28, paint.roughness * 0.52);
      this.playerRig.paintMat.needsUpdate = true;

      this.playerRig.underglowPlane.visible = glow.id !== 'none';
      this.playerRig.underglowMat.color.set(glow.id === 'none' ? '#000000' : glow.hex);
      this.playerRig.underglowMat.opacity = glow.id === 'none' ? 0 : 0.72;

      this.playerRig.rimMat.color.set(rim.hex);
      this.playerRig.rimMat.metalness = rim.metalness;
      this.playerRig.rimMat.roughness = rim.roughness;
      this.playerRig.rimMat.needsUpdate = true;

      this.playerRig.flameMat.color.set(flame.hex);
      this.playerRig.flameMat.needsUpdate = true;
    }
  }

  public setShopFlamePreview(active: boolean): void {
    this.shopFlamePreview = active;
    if (!active && this.phase === 'shop') {
      this.playerRig.leftFlame.visible = false;
      this.playerRig.rightFlame.visible = false;
    }
  }

  public setNextRunFreeShield(active: boolean): void {
    this.nextRunFreeShield = active;
  }

  public syncGarage(tuning: Record<TuningKey, number>, bankCoins: number, highScore: number, bestDistance: number): void {
    this.tuning = { ...tuning };
    this.bankCoins = bankCoins;
    if (highScore > this.highScore) this.highScore = highScore;
    if (bestDistance > this.bestDistance) this.bestDistance = bestDistance;
    this.emitHud();
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.emitHud();
  }

  public playPurchaseSound(): void {
    this.sound.unlock();
    this.sound.playPurchase();
  }

  private resetPlayerTransform(): void {
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerRoll = 0;
    this.playerYaw = 0;
    this.crashSpin = 0;
    this.camRoll = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.isBoosting = false;
    this.isBraking = false;
    this.isDrafting = false;
    this.draftTimer = 0;
    this.targetLane = 1;
    this.playerRig.group.position.set(0, 0, 0);
    this.playerRig.group.rotation.set(0, 0, 0);
    this.playerRig.bodyGroup.position.set(0, 0, 0);
    this.playerRig.bodyGroup.rotation.set(0, 0, 0);
    this.playerRig.shadowPlane.scale.setScalar(1);
    this.playerRig.wheels.forEach((w, idx) => {
      w.position.y = this.playerRig.wheelBaseY[idx] ?? 0.36;
    });
    this.playerRig.leftFlame.visible = false;
    this.playerRig.rightFlame.visible = false;
    this.playerRig.shieldMesh.visible = false;
    this.playerRig.magnetRing.visible = false;
    this.playerRig.brakeLightMat.emissiveIntensity = 2.0;
    this.playerRig.headLightMat.emissiveIntensity = 2.2;
    this.camera.rotation.z = 0;
  }

  public openShop(): void {
    this.phase = 'shop';
    this.clearHeldInputs();
    this.clearDynamicEntities();
    this.resetPlayerTransform();
    this.rivalGate.visible = false;
    this.playerRig.headlightBeamLeft.visible = false;
    this.playerRig.headlightBeamRight.visible = false;
    this.sound.updateEngine(0, false, false);
    this.emitHud();
  }

  public closeShop(): void {
    this.phase = 'menu';
    this.shopFlamePreview = false;
    this.clearDynamicEntities();
    this.resetPlayerTransform();
    this.playerRig.headlightBeamLeft.visible = true;
    this.playerRig.headlightBeamRight.visible = true;
    this.emitHud();
  }

  public applyTheme(theme: BiomeTheme): void {
    this.theme = theme;

    this.scene.background = new THREE.Color(theme.fogColor);
    const fogDensity = theme.weather === 'fog' ? 0.0105 : theme.weather === 'dust' ? 0.0086 : 0.0068;
    this.scene.fog = new THREE.FogExp2(theme.fogColor, fogDensity);

    this.skyMat.uniforms.topColor.value.set(theme.skyColor);
    this.skyMat.uniforms.bottomColor.value.set(theme.horizonColor);

    this.sunTex.dispose();
    this.sunTex = createSunTexture(theme.sunColor, theme.accentColor);
    (this.sunMesh.material as THREE.MeshBasicMaterial).map = this.sunTex;
    (this.sunMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;

    this.hemiLight.color.set(theme.horizonColor).lerp(new THREE.Color('#ffffff'), 0.45);
    this.hemiLight.groundColor.set(theme.groundColor);
    this.keyLight.color.set(theme.sunColor).lerp(new THREE.Color('#fff5e6'), 0.55);

    this.roadTex.dispose();
    this.roadRoughTex.dispose();
    this.roadTex = createRoadTexture(theme, this.maxAnisotropy);
    this.roadRoughTex = createRoadRoughnessTexture(theme.weather === 'rain', this.maxAnisotropy);
    const roadMat = this.roadMesh.material as THREE.MeshStandardMaterial;
    roadMat.map = this.roadTex;
    roadMat.roughnessMap = this.roadRoughTex;
    roadMat.metalness = theme.weather === 'rain' ? 0.36 : 0.18;
    roadMat.needsUpdate = true;

    this.groundTex.dispose();
    this.groundTex = createGroundGridTexture(theme, this.maxAnisotropy);
    (this.groundMesh.material as THREE.MeshStandardMaterial).map = this.groundTex;
    (this.groundMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

    this.hazardTex.dispose();
    this.hazardTex = createHazardTexture(theme.accentColor, this.maxAnisotropy);

    this.playerRig.accentStrips.color.set(theme.accentColor);
    this.playerRig.accentStrips.emissive.set(theme.accentColor);

    // Distant mountain ring
    this.clearGroup(this.mountainGroup);
    this.mountainGroup.add(createMountainRing(theme.groundColor, theme.horizonColor));

    // Scenery props
    this.clearGroup(this.sceneryGroup);
    this.sceneryItems = [];
    for (let i = 0; i < 28; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const prop = createSceneryProp(theme, i * 37 + 13);
      const offsetX = ROAD_WIDTH / 2 + 6 + ((i * 19) % 14);
      const z = -i * 9.5 + 18;
      prop.position.set(side * offsetX, -0.05, z);
      this.sceneryGroup.add(prop);
      this.sceneryItems.push({ mesh: prop, z });
    }

    // Lamps
    this.clearGroup(this.lampsGroup);
    this.lampItems = [];
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const lamp = createStreetLamp(theme.accentColor);
      const z = -i * 16 + 14;
      lamp.position.set(side * (ROAD_WIDTH / 2 + 0.8), 0, z);
      if (side === 1) lamp.rotation.y = Math.PI;
      this.lampsGroup.add(lamp);
      this.lampItems.push({ mesh: lamp, z });
    }

    // Overhead highway gantries spanning all 3 lanes
    this.clearGroup(this.gantriesGroup);
    this.gantryItems = [];
    for (let i = 0; i < 4; i++) {
      const gantry = createOverheadGantry(theme.accentColor, theme.laneLineColor);
      const z = -i * 68 - 28;
      gantry.position.set(0, 0, z);
      this.gantriesGroup.add(gantry);
      this.gantryItems.push({ mesh: gantry, z });
    }

    this.buildWeather(theme);
  }

  private buildWeather(theme: BiomeTheme): void {
    if (this.weatherPoints) {
      this.scene.remove(this.weatherPoints);
      this.weatherPoints.geometry.dispose();
      (this.weatherPoints.material as THREE.Material).dispose();
      this.weatherPoints = null;
    }

    const count = theme.weather === 'rain' ? 380 : theme.weather === 'snow' ? 280 : theme.weather === 'dust' ? 220 : 120;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 46;
      positions[i * 3 + 1] = Math.random() * 18 + 0.5;
      positions[i * 3 + 2] = -Math.random() * 120 + 18;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const color =
      theme.weather === 'rain'
        ? '#9ce7ff'
        : theme.weather === 'snow'
          ? '#f1f5f9'
          : theme.weather === 'dust'
            ? '#f6b87f'
            : theme.laneLineColor;
    const size = theme.weather === 'snow' ? 0.24 : theme.weather === 'dust' ? 0.18 : 0.15;
    const mat = new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity: theme.weather === 'clear' ? 0.32 : 0.7,
      depthWrite: false,
    });

    this.weatherPoints = new THREE.Points(geo, mat);
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);
  }

  public setUpgrade(upgrade: UpgradeCard | null): void {
    this.activeUpgrade = upgrade;
    this.emitHud();
  }

  public isMuted(): boolean {
    return this.sound.isMuted();
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const next = this.sound.toggleMute();
    this.callbacks.onMuteChange?.(next);
    return next;
  }

  public cycleCamera(): CameraMode {
    this.cameraMode = this.cameraMode === 'chase' ? 'low' : this.cameraMode === 'low' ? 'high' : 'chase';
    this.emitHud();
    return this.cameraMode;
  }

  public triggerHorn(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.sound.playHorn();
    this.hornFlashTimer = 0.28;
    for (const obs of this.obstacles) {
      if (obs.kind === 'sedan' && obs.z < -2 && obs.z > -40 && Math.abs(obs.x - this.playerX) < 3.6) {
        const l = obs.mesh.getObjectByName('sigLeft');
        const r = obs.mesh.getObjectByName('sigRight');
        if (l) l.visible = true;
        if (r) r.visible = true;
      }
    }
  }

  private clearHeldInputs(): void {
    this.keyBoostHeld = false;
    this.keyBrakeHeld = false;
    this.touchBoostHeld = false;
    this.touchBrakeHeld = false;
  }

  public startRun(): void {
    this.sound.unlock();
    this.clearDynamicEntities();
    this.clearHeldInputs();
    this.resetPlayerTransform();
    this.playerRig.headlightBeamLeft.visible = true;
    this.playerRig.headlightBeamRight.visible = true;

    const spec = getCarSpec(this.carId);

    this.phase = 'playing';
    this.currentSpeed = 34 + spec.speedBonus;
    this.baseTargetSpeed = 34 + spec.speedBonus;
    this.surgeTimer = 0;
    this.hornFlashTimer = 0;
    this.timeRemaining = 60;
    this.distance = 0;
    this.score = 0;
    this.topSpeedKmh = Math.round(this.currentSpeed * 3.6);
    this.coins = 0;
    this.nearMisses = 0;
    this.boostPadsHit = 0;
    this.jumpsCleared = 0;
    this.draftsCompleted = 0;
    this.draftTimer = 0;
    this.isDrafting = false;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.nitro = this.activeUpgrade?.effectType === 'nitro_capacity' || this.tuning.nitro > 0 ? 100 : 70;
    this.isBoosting = false;
    this.isBraking = false;
    this.shieldActive =
      this.mode === 'zen' ||
      this.activeUpgrade?.effectType === 'start_shield' ||
      spec.startsWithShield ||
      this.nextRunFreeShield ||
      this.tuning.armor >= 3;
    this.magnetTimer = 0;
    this.slowMoTimer = 0;
    this.milestoneStage = 0;
    this.runDuration = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.invulnTimer = 0.8;
    this.crashSpin = 0;
    this.spawnTimer = 0.7;
    this.coinTimer = 0.9;
    this.powerUpTimer = 9;
    this.featureTimer = 5.4;

    this.rivalGateActive = this.mode === 'endless' && this.bestDistance >= 200;
    this.rivalGatePassed = false;
    this.rivalGate.visible = false;

    this.playerRig.shieldMesh.visible = this.mode !== 'zen' && this.shieldActive;
    this.playerRig.magnetRing.visible = false;

    this.lastTime = performance.now();
    this.emitHud();
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.clearHeldInputs();
    this.clearDynamicEntities();
    this.resetPlayerTransform();
    this.playerRig.headlightBeamLeft.visible = true;
    this.playerRig.headlightBeamRight.visible = true;
    this.rivalGate.visible = false;
    this.sound.updateEngine(0.2, false, false);
    this.emitHud();
  }

  public finishRun(): void {
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.triggerCrash('Clean Finish');
    }
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.clearHeldInputs();
      this.sound.updateEngine(0, false, false);
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public moveLane(delta: -1 | 1): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    const next = Math.max(0, Math.min(2, this.targetLane + delta));
    if (next !== this.targetLane) {
      this.targetLane = next;
      this.sound.playLaneSwitch();
      if (this.currentSpeed > 44 && this.playerY <= 0.05) {
        this.spawnParticles(this.playerX, 0.14, 1.35, 0xd1d5db, 3, 3.2);
      }
    }
  }

  public setTouchBoost(active: boolean): void {
    if (this.phase === 'playing') this.sound.unlock();
    this.touchBoostHeld = active;
  }

  public setTouchBrake(active: boolean): void {
    if (this.phase === 'playing') this.sound.unlock();
    this.touchBrakeHeld = active;
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0]!;
      group.remove(child);
    }
  }

  private clearDynamicEntities(): void {
    this.clearGroup(this.obstaclesGroup);
    this.clearGroup(this.collectiblesGroup);
    this.clearGroup(this.featuresGroup);
    this.clearGroup(this.particlesGroup);
    this.obstacles = [];
    this.collectibles = [];
    this.features = [];
    this.particles = [];
    this.speedStreaks.forEach((s) => {
      s.mesh.visible = false;
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    canvas.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (e.code === 'KeyC' && this.phase === 'playing') {
      this.cycleCamera();
      return;
    }

    if (e.code === 'KeyH' && this.phase === 'playing') {
      this.triggerHorn();
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      if (!e.repeat) this.moveLane(-1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      if (!e.repeat) this.moveLane(1);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      e.preventDefault();
      this.sound.unlock();
      this.keyBoostHeld = true;
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      this.keyBrakeHeld = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      this.keyBoostHeld = false;
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      this.keyBrakeHeld = false;
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.phase !== 'playing' || e.touches.length === 0) return;
    this.touchStartX = e.touches[0]!.clientX;
    this.touchStartY = e.touches[0]!.clientY;
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.phase !== 'playing' || this.touchStartX === null || this.touchStartY === null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    this.touchStartX = null;
    this.touchStartY = null;

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (absX > 32 && absX > absY) {
      this.moveLane(dx < 0 ? -1 : 1);
    } else if (dy < -42 && absY > absX) {
      this.touchBoostHeld = true;
      window.setTimeout(() => {
        this.touchBoostHeld = false;
      }, 950);
    } else if (dy > 42 && absY > absX) {
      this.touchBrakeHeld = true;
      window.setTimeout(() => {
        this.touchBrakeHeld = false;
      }, 450);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private spawnParticles(x: number, y: number, z: number, colorHex: number, count: number, speed = 8): void {
    const mat = this.getParticleMaterial(colorHex);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(0.6 + Math.random() * 0.9);
      this.particlesGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * speed * 1.4,
        vy: 1.5 + Math.random() * speed * 0.9,
        vz: (Math.random() - 0.3) * speed,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.38,
      });
    }
  }

  private spawnRoadFeature(): void {
    const z = -152;
    const lanes = [0, 1, 2];
    // Pick a lane that isn't occupied by a nearby obstacle (bug fix: no overlapping ramp+barrier)
    const freeLanes = lanes.filter(
      (l) => !this.obstacles.some((o) => o.lane === l && Math.abs(o.z - z) < 18),
    );
    if (freeLanes.length === 0) return;

    const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)]!;
    const x = LANE_POSITIONS[lane]!;
    const isRamp = Math.random() > 0.52;
    const kind: RoadFeatureEntity['kind'] = isRamp ? 'jump_ramp' : 'boost_pad';
    const mesh = isRamp
      ? createJumpRamp(this.theme.laneLineColor)
      : createBoostPad(this.theme.laneLineColor);
    mesh.position.set(x, 0, z);
    this.featuresGroup.add(mesh);
    this.features.push({
      id: this.nextEntityId++,
      mesh,
      kind,
      lane,
      x,
      z,
      triggered: false,
    });
  }

  private spawnObstacleWave(): void {
    const density = this.theme.trafficDensity;
    const difficulty = Math.min(1, this.distance / 2200);
    const zenFactor = this.mode === 'zen' ? 0.5 : 1;
    const doubleWaveChance =
      this.distance < 350
        ? 0.14 * zenFactor
        : Math.min(0.62, (0.24 + difficulty * 0.32 + (density - 0.5) * 0.4) * zenFactor);
    const count = Math.random() < doubleWaveChance ? 2 : 1;

    const lanes = [0, 1, 2];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j]!, lanes[i]!];
    }

    const chosen = lanes.slice(0, count);
    const labels = this.theme.obstacleLabels;

    for (const lane of chosen) {
      const roll = Math.random();
      let kind: ObstacleEntity['kind'] = 'sedan';
      let mesh: THREE.Group;
      let halfW = 0.92;
      let halfL = 2.0;
      let speedFactor = 0.42 + Math.random() * 0.16;
      let label = labels[0];
      let willSwitchLane = false;
      let targetLane = lane;

      if (this.distance > 280 && roll > 0.78 && this.mode !== 'zen') {
        kind = 'barrier';
        mesh = createBarrier(this.hazardTex, this.theme.accentColor);
        halfW = 1.15;
        halfL = 0.55;
        speedFactor = 0;
        label = labels[1];
      } else if (this.distance > 480 && roll > 0.62) {
        kind = 'drone';
        mesh = createCargoDrone(this.theme.accentColor, this.shadowTex);
        halfW = 0.92;
        halfL = 0.92;
        speedFactor = 0.26;
        label = labels[2];
      } else if (roll > 0.45) {
        kind = 'truck';
        const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)]!;
        mesh = createTruck(color, this.shadowTex);
        halfW = 1.05;
        halfL = 3.05;
        speedFactor = 0.34;
        label = labels[0];
      } else {
        const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)]!;
        mesh = createTrafficCar(color, this.shadowTex);
        label = labels[0];
        if (count === 1 && this.distance > 400 && Math.random() < 0.28) {
          willSwitchLane = true;
          const options = lane === 1 ? [0, 2] : [1];
          targetLane = options[Math.floor(Math.random() * options.length)]!;
        }
      }

      const x = LANE_POSITIONS[lane]!;
      const z = -150 - Math.random() * 24;
      mesh.position.set(x, 0, z);
      this.obstaclesGroup.add(mesh);

      this.obstacles.push({
        id: this.nextEntityId++,
        mesh,
        kind,
        label,
        lane,
        targetLane,
        willSwitchLane,
        switched: false,
        switchTriggerZ: -58 - Math.random() * 14,
        x,
        z,
        halfW,
        halfL,
        speedFactor,
        nearMissed: false,
      });
    }
  }

  private spawnCoinLine(): void {
    const startZ = -135;
    const count = 3 + (Math.random() > 0.65 ? 1 : 0);
    const endZ = startZ - (count - 1) * 5.0;
    const safeLanes = [0, 1, 2].filter(
      (l) => !this.obstacles.some((o) => o.lane === l && o.z <= startZ + 10 && o.z >= endZ - 10),
    );
    const pool = safeLanes.length > 0 ? safeLanes : [0, 1, 2];
    const lane = pool[Math.floor(Math.random() * pool.length)]!;
    const x = LANE_POSITIONS[lane]!;
    for (let i = 0; i < count; i++) {
      const z = startZ - i * 5.0;
      const mesh = createCoinMesh();
      mesh.position.set(x, 0.95, z);
      this.collectiblesGroup.add(mesh);
      this.collectibles.push({
        id: this.nextEntityId++,
        mesh,
        kind: 'coin',
        lane,
        x,
        z,
        y: 0.95,
        collected: false,
      });
    }
  }

  private spawnPowerUp(): void {
    const z = -148;
    const safeLanes = [0, 1, 2].filter(
      (l) => !this.obstacles.some((o) => o.lane === l && Math.abs(o.z - z) < 16),
    );
    if (safeLanes.length === 0) return;
    const types: PowerUpType[] = ['shield', 'magnet', 'slowmo'];
    const kind = types[Math.floor(Math.random() * types.length)]!;
    const lane = safeLanes[Math.floor(Math.random() * safeLanes.length)]!;
    const x = LANE_POSITIONS[lane]!;
    const mesh = createPowerUpMesh(kind);
    mesh.position.set(x, 1.15, z);
    this.collectiblesGroup.add(mesh);
    this.collectibles.push({
      id: this.nextEntityId++,
      mesh,
      kind,
      lane,
      x,
      z,
      y: 1.15,
      collected: false,
    });
  }

  private bumpCombo(): void {
    this.comboTimer = 4.4;
    if (this.combo < 8) {
      this.combo = this.combo === 1 ? 2 : this.combo === 2 ? 4 : 8;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      if (this.combo === 8) {
        this.callbacks.onBonusCallout('8x OVERDRIVE FEVER', '#22d3ee');
      }
    }
  }

  private updateUnderglowVisual(): void {
    const kit = getUnderglowKit(this.glowId);
    if (kit.id === 'none') {
      this.playerRig.underglowPlane.visible = false;
      return;
    }
    this.playerRig.underglowPlane.visible = true;
    const jumpDim = Math.max(0.22, 1 - this.playerY * 0.22);
    const baseOpacity = (this.isBoosting ? 0.95 : 0.7) * jumpDim;

    if (kit.isChroma || kit.animMode === 'chroma') {
      this._chromaColor.setHSL((this.elapsed * 0.28) % 1, 0.92, 0.56);
      this.playerRig.underglowMat.color.copy(this._chromaColor);
      this.playerRig.underglowMat.opacity = baseOpacity;
    } else if (kit.animMode === 'dual' && kit.hex2) {
      const mix = 0.5 + 0.5 * Math.sin(this.elapsed * 2.2);
      this._chromaColor.set(kit.hex);
      this._chromaColor2.set(kit.hex2);
      this.playerRig.underglowMat.color.copy(this._chromaColor).lerp(this._chromaColor2, mix);
      this.playerRig.underglowMat.opacity = baseOpacity;
    } else if (kit.animMode === 'pulse') {
      this.playerRig.underglowMat.color.set(kit.hex);
      this.playerRig.underglowMat.opacity = Math.max(0.28, baseOpacity * (0.58 + 0.42 * Math.sin(this.elapsed * 3.8)));
    } else if (this.combo === 8 && this.phase === 'playing') {
      this._chromaColor.set('#22d3ee');
      this.playerRig.underglowMat.color.copy(this._chromaColor);
      this.playerRig.underglowMat.opacity = baseOpacity;
    } else {
      this.playerRig.underglowMat.color.set(kit.hex);
      this.playerRig.underglowMat.opacity = baseOpacity;
    }
  }

  private updateShopMode(dt: number): void {
    this.shopOrbitAngle += dt * 0.5;
    const radius = 6.2;
    const camX = Math.sin(this.shopOrbitAngle) * radius;
    const camZ = Math.cos(this.shopOrbitAngle) * radius;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.35, 4.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4.5, dt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 46, 4.5, dt);
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, 0, 5, dt);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, 0.72, 0);
    this.updateUnderglowVisual();
    this.playerRig.leftFlame.visible = this.shopFlamePreview;
    this.playerRig.rightFlame.visible = this.shopFlamePreview;
    if (this.shopFlamePreview) {
      const flicker = 0.95 + Math.random() * 0.48;
      this.playerRig.leftFlame.scale.set(1.15, 1.15, flicker);
      this.playerRig.rightFlame.scale.set(1.15, 1.15, flicker);
    }
    this.sound.updateEngine(0, false, false);
  }

  private updateAttractMode(dt: number): void {
    const speed = 28;
    this.scrollEnvironment(dt, speed);

    this.attractDecisionTimer -= dt;
    if (this.attractDecisionTimer <= 0) {
      this.attractDecisionTimer = 2.6 + Math.random() * 2.2;
      this.targetLane = Math.floor(Math.random() * 3);
    }

    const desiredX = LANE_POSITIONS[this.targetLane]!;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, desiredX, 3.6, dt);
    const lateralVel = (this.playerX - prevX) / Math.max(dt, 0.001);
    this.playerRoll = THREE.MathUtils.damp(this.playerRoll, THREE.MathUtils.clamp(-lateralVel * 0.02, -0.14, 0.14), 8, dt);
    this.playerYaw = THREE.MathUtils.damp(this.playerYaw, THREE.MathUtils.clamp(-lateralVel * 0.028, -0.18, 0.18), 8, dt);

    this.playerRig.group.position.set(this.playerX, 0, 0);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.playerRig.bodyGroup.rotation.set(0, 0, this.playerRoll);
    this.playerRig.leftFlame.visible = false;
    this.playerRig.rightFlame.visible = false;
    this.playerRig.wheels.forEach((w) => {
      w.rotation.x -= speed * dt * 0.45;
    });
    this.updateUnderglowVisual();

    const sway = Math.sin(this.elapsed * 0.42) * 1.1;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerX * 0.5 + sway, 2.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 4.1, 2.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 9.4, 2.5, dt);
    const nextFov = THREE.MathUtils.damp(this.camera.fov, 58, 3, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.playerX * 0.35, 1.35, -18);

    this.sound.updateEngine(0.15, false, false);
  }

  private scrollEnvironment(dt: number, speed: number): void {
    const offsetDelta = (speed * dt) / (ROAD_LENGTH / 12);
    this.roadTex.offset.y += offsetDelta;
    this.roadRoughTex.offset.y += offsetDelta;
    this.groundTex.offset.y += (speed * dt) / 22;

    for (const item of this.sceneryItems) {
      item.z += speed * dt;
      if (item.z > 28) item.z -= 28 * 9.5;
      item.mesh.position.z = item.z;
    }

    for (const lamp of this.lampItems) {
      lamp.z += speed * dt;
      if (lamp.z > 26) lamp.z -= 16 * 16;
      lamp.mesh.position.z = lamp.z;
    }

    for (const gantry of this.gantryItems) {
      gantry.z += speed * dt;
      if (gantry.z > 28) gantry.z -= 4 * 68;
      gantry.mesh.position.z = gantry.z;
    }

    if (this.weatherPoints) {
      const attr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const isRain = this.theme.weather === 'rain';
      const isSnow = this.theme.weather === 'snow';
      const fallSpeed = isRain ? 28 : isSnow ? 5.2 : 1.5;

      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= fallSpeed * dt;
        arr[i + 2] += speed * (isRain ? 0.98 : 0.65) * dt;
        if (isSnow) arr[i] += Math.sin(this.elapsed * 2 + i) * 0.9 * dt;
        if (arr[i + 1] < 0 || arr[i + 2] > 22) {
          arr[i] = (Math.random() - 0.5) * 46;
          arr[i + 1] = isRain ? 14 + Math.random() * 6 : 16;
          arr[i + 2] = -95 - Math.random() * 35;
        }
      }
      attr.needsUpdate = true;
    }
  }

  private updateSpeedLines(dt: number, speed: number): void {
    const show = this.phase === 'playing' && (this.isBoosting || speed > 58);
    for (const streak of this.speedStreaks) {
      streak.mesh.visible = show;
      if (!show) continue;
      streak.mesh.position.z += speed * streak.speedMult * dt;
      if (streak.mesh.position.z > 12) {
        const side = Math.random() < 0.5 ? -1 : 1;
        streak.mesh.position.set(
          side * (4.8 + Math.random() * 6.5),
          1.2 + Math.random() * 5.8,
          -65 - Math.random() * 25,
        );
      }
    }
  }

  private updatePlaying(dt: number): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    const spec = getCarSpec(this.carId);

    this.runDuration += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.surgeTimer > 0) this.surgeTimer -= dt;
    if (this.hornFlashTimer > 0) this.hornFlashTimer -= dt;

    // Time Attack clock
    if (this.mode === 'time_attack') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.triggerCrash('Checkered Flag');
        return;
      }
    }

    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboTimer = 0;
      }
    }

    const isFever = this.combo === 8;

    const stageStep = Math.floor(this.distance / 500);
    const engineTuneBonus = this.tuning.engine * 1.4;
    this.baseTargetSpeed = Math.min(88, 34 + spec.speedBonus + engineTuneBonus + stageStep * 3.6);

    const nitroMult =
      spec.nitroMult * (1 + this.tuning.nitro * 0.12) * (this.activeUpgrade?.effectType === 'nitro_capacity' ? 1.3 : 1);
    const wantsBoost = this.keyBoostHeld || this.touchBoostHeld || this.surgeTimer > 0;
    const wantsBrake = this.keyBrakeHeld || this.touchBrakeHeld;
    this.isBoosting = wantsBoost && !wantsBrake && (this.nitro > 4 || this.surgeTimer > 0);
    this.isBraking = wantsBrake && !this.isBoosting;

    if (this.isBoosting && this.surgeTimer <= 0) {
      const drainRate = 32 / Math.max(1, Math.sqrt(nitroMult));
      this.nitro = Math.max(0, this.nitro - drainRate * dt);
    } else {
      const regenRate = 6.2 * Math.sqrt(nitroMult);
      this.nitro = Math.min(100, this.nitro + regenRate * dt);
    }

    const brakeMult = 1 + this.tuning.brakes * 0.12;
    const boostBonus = this.surgeTimer > 0 ? 28 : this.isBoosting ? 19 * Math.min(1.45, Math.sqrt(spec.nitroMult)) : 0;
    const brakePenalty = this.isBraking ? -22 * Math.min(1.5, brakeMult) : 0;
    const targetSpeed = Math.max(12, this.baseTargetSpeed + boostBonus + brakePenalty);
    this.currentSpeed = THREE.MathUtils.damp(
      this.currentSpeed,
      targetSpeed,
      this.isBraking ? 8.5 * Math.min(1.8, brakeMult) : 5.6,
      dt,
    );

    if (this.isBraking && this.playerY <= 0.05 && this.currentSpeed > 18) {
      this.brakeParticleAccum += dt;
      if (this.brakeParticleAccum >= 0.07) {
        this.brakeParticleAccum = 0;
        this.spawnParticles(this.playerX - 0.85, 0.14, 1.4, 0xd1d5db, 1, 2.5);
        this.spawnParticles(this.playerX + 0.85, 0.14, 1.4, 0xd1d5db, 1, 2.5);
      }
    }

    const speedKmh = Math.round(this.currentSpeed * 3.6);
    if (speedKmh > this.topSpeedKmh) this.topSpeedKmh = speedKmh;

    const distDelta = this.currentSpeed * dt * 1.1;
    this.distance += distDelta;
    const scoreMult = (this.activeUpgrade?.effectType === 'score_bonus' ? this.activeUpgrade.magnitude : 1) * (isFever ? 1.5 : 1);
    this.score += distDelta * 1.25 * (this.isBoosting ? 1.5 : 1) * scoreMult;

    // Rival Best-Distance Gate
    if (this.rivalGateActive && !this.rivalGatePassed) {
      const remaining = this.bestDistance - this.distance;
      if (remaining < 160 && remaining > -20) {
        this.rivalGate.visible = true;
        this.rivalGateZ = -remaining;
        this.rivalGate.position.set(0, 0, this.rivalGateZ);
      }
      if (remaining <= 0) {
        this.rivalGatePassed = true;
        this.rivalGate.visible = false;
        this.score += 500;
        this.sound.playMilestone();
        this.spawnParticles(this.playerX, 2.2, -1, 0xfbbf24, 24, 14);
        this.callbacks.onBonusCallout('NEW DISTANCE RECORD +500', '#fbbf24');
      }
    }

    const newStage = Math.floor(this.distance / 500);
    if (newStage > this.milestoneStage) {
      this.milestoneStage = newStage;
      if (this.mode === 'time_attack' && this.tuning.armor > 0) {
        const extraSec = this.tuning.armor;
        this.timeRemaining = Math.min(99, this.timeRemaining + extraSec);
        this.callbacks.onBonusCallout(`+${extraSec}s TIME`, '#34d399');
      }
      this.sound.playMilestone();
      this.callbacks.onMilestone(newStage * 500, speedKmh, this.nearMisses, this.combo);
    }

    // Lane physics & jump gravity
    const handlingMult =
      spec.handlingMult *
      (1 + this.tuning.handling * 0.08) *
      (this.activeUpgrade?.effectType === 'handling' ? this.activeUpgrade.magnitude : 1);
    const desiredX = LANE_POSITIONS[this.targetLane]!;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, desiredX, 11.5 * handlingMult, dt);
    const latVel = (this.playerX - prevX) / Math.max(dt, 0.001);

    if (this.playerY > 0 || this.playerVy > 0) {
      this.playerVy -= 26 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
        this.spawnParticles(this.playerX, 0.2, 0.5, 0xfbbf24, 8, 6);
      }
    }

    const pitchAngle =
      this.playerY > 0
        ? THREE.MathUtils.clamp(this.playerVy * 0.028, -0.22, 0.28)
        : this.isBraking
          ? -0.055
          : this.isBoosting
            ? 0.025
            : 0;
    this.playerRoll = THREE.MathUtils.damp(this.playerRoll, THREE.MathUtils.clamp(-latVel * 0.022, -0.22, 0.22), 14, dt);
    this.playerYaw = THREE.MathUtils.damp(this.playerYaw, THREE.MathUtils.clamp(-latVel * 0.032, -0.26, 0.26), 14, dt);

    this.playerRig.group.position.set(this.playerX, 0, 0);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.playerRig.bodyGroup.position.y = this.playerY;
    this.playerRig.bodyGroup.rotation.set(pitchAngle, 0, this.playerRoll);
    this.playerRig.shadowPlane.scale.setScalar(Math.max(0.55, 1 - this.playerY * 0.09));
    this.playerRig.brakeLightMat.emissiveIntensity = this.isBraking ? 4.8 : 2.0;
    this.playerRig.headLightMat.emissiveIntensity = this.hornFlashTimer > 0 ? 7.0 : 2.2;
    this.playerRig.accentStrips.emissiveIntensity = isFever ? 3.4 : 1.7;

    // Grounded wheels using per-wheel base radius height (fixed bug!)
    this.playerRig.wheels.forEach((w, idx) => {
      w.rotation.x -= this.currentSpeed * dt * 0.55;
      w.position.y = (this.playerRig.wheelBaseY[idx] ?? 0.36) + this.playerY;
    });

    this.updateUnderglowVisual();
    this.updateSpeedLines(dt, this.currentSpeed);

    const showFlame = this.isBoosting;
    this.playerRig.leftFlame.visible = showFlame;
    this.playerRig.rightFlame.visible = showFlame;
    if (showFlame) {
      const flicker = this.surgeTimer > 0 ? 1.45 + Math.random() * 0.55 : 0.85 + Math.random() * 0.45;
      this.playerRig.leftFlame.scale.set(1, 1, flicker);
      this.playerRig.rightFlame.scale.set(1, 1, flicker);
    }

    this.playerRig.shieldMesh.visible = this.mode !== 'zen' && this.shieldActive;
    if (this.shieldActive) this.playerRig.shieldMesh.rotation.y += dt * 1.4;

    this.playerRig.magnetRing.visible = this.magnetTimer > 0;
    if (this.magnetTimer > 0) {
      this.playerRig.magnetRing.rotation.z += dt * 3.5;
      const pulse = 0.94 + Math.sin(this.elapsed * 8) * 0.08;
      this.playerRig.magnetRing.scale.set(pulse, pulse, 1);
    }

    const trafficTimeScale = this.slowMoTimer > 0 ? 0.65 : 1;
    this.scrollEnvironment(dt, this.currentSpeed);

    // Spawners
    this.spawnTimer -= dt * trafficTimeScale;
    if (this.spawnTimer <= 0) {
      this.spawnObstacleWave();
      const baseInterval = Math.max(0.56, 1.42 - (this.distance / 2800) * 0.62 - (this.theme.trafficDensity - 0.5) * 0.45);
      this.spawnTimer = baseInterval + Math.random() * 0.25;
    }

    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      this.spawnCoinLine();
      this.coinTimer = 3.6 + Math.random() * 2.2;
    }

    this.powerUpTimer -= dt;
    if (this.powerUpTimer <= 0) {
      this.spawnPowerUp();
      this.powerUpTimer = 10.5 + Math.random() * 5.5;
    }

    this.featureTimer -= dt;
    if (this.featureTimer <= 0) {
      this.spawnRoadFeature();
      this.featureTimer = 7.5 + Math.random() * 4.5;
    }

    // Boost pads & jump ramps
    for (let i = this.features.length - 1; i >= 0; i--) {
      const feat = this.features[i]!;
      feat.z += this.currentSpeed * dt;
      feat.mesh.position.z = feat.z;

      if (!feat.triggered && this.playerY < 0.8 && Math.abs(feat.z) < 2.9 && Math.abs(feat.x - this.playerX) < 1.55) {
        feat.triggered = true;
        if (feat.kind === 'boost_pad') {
          this.boostPadsHit += 1;
          this.surgeTimer = 1.6;
          this.nitro = Math.min(100, this.nitro + 35);
          this.score += 100 * this.combo;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.3);
          this.sound.playBoostPad();
          this.spawnParticles(this.playerX, 0.5, 1.2, 0x22d3ee, 14, 10);
          this.callbacks.onBonusCallout(`BOOST PAD +${100 * this.combo}`, '#22d3ee');
        } else {
          this.jumpsCleared += 1;
          this.playerVy = 12.8;
          this.score += 150 * this.combo;
          this.bumpCombo();
          this.sound.playJump();
          this.spawnParticles(this.playerX, 0.6, 0.8, 0xfbbf24, 12, 9);
          this.callbacks.onBonusCallout(`AIR TIME +${150 * this.combo}`, '#fbbf24');
        }
      }

      if (feat.z > 20) {
        this.featuresGroup.remove(feat.mesh);
        this.features.splice(i, 1);
      }
    }

    // Obstacles + Slipstream drafting check
    const playerHalfW = 0.86;
    const playerHalfL = 2.02;
    let foundDraftTarget = false;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i]!;
      const relSpeed = this.currentSpeed * (1 - obs.speedFactor * trafficTimeScale);
      obs.z += relSpeed * dt;

      if (obs.willSwitchLane && !obs.switched && obs.z > obs.switchTriggerZ) {
        const blinkOn = Math.floor(this.elapsed * 9) % 2 === 0;
        const goingLeft = obs.targetLane < obs.lane;
        const sigMesh = obs.mesh.getObjectByName(goingLeft ? 'sigLeft' : 'sigRight');
        if (sigMesh) sigMesh.visible = blinkOn;
        if (obs.z > obs.switchTriggerZ + 14) {
          obs.switched = true;
          const blocked = this.obstacles.some(
            (other) => other.id !== obs.id && other.lane === obs.targetLane && Math.abs(other.z - obs.z) < 12,
          );
          if (!blocked) {
            obs.lane = obs.targetLane;
          } else {
            const sigL = obs.mesh.getObjectByName('sigLeft');
            const sigR = obs.mesh.getObjectByName('sigRight');
            if (sigL) sigL.visible = false;
            if (sigR) sigR.visible = false;
          }
        }
      }
      obs.x = THREE.MathUtils.damp(obs.x, LANE_POSITIONS[obs.lane]!, 4.2, dt);
      obs.mesh.position.set(obs.x, 0, obs.z);

      if (obs.kind === 'drone') {
        const hull = obs.mesh.getObjectByName('droneHull');
        if (hull) hull.position.y = 1.25 + Math.sin(this.elapsed * 4.5 + obs.id) * 0.2;
      }

      const dz = Math.abs(obs.z);
      const dx = Math.abs(obs.x - this.playerX);

      // Slipstream draft right behind moving vehicle
      if (
        (obs.kind === 'sedan' || obs.kind === 'truck') &&
        obs.z < -4.2 &&
        obs.z > -18.5 &&
        dx < 1.3 &&
        this.playerY <= 0.1
      ) {
        foundDraftTarget = true;
      }

      const clearedByJump = this.playerY > (obs.kind === 'truck' ? 2.6 : 1.75);

      if (
        !clearedByJump &&
        this.invulnTimer <= 0 &&
        dx < playerHalfW + obs.halfW * 0.88 &&
        dz < playerHalfL + obs.halfL * 0.86
      ) {
        if (this.mode === 'zen') {
          this.invulnTimer = 0.55;
          this.shakeIntensity = 0.22;
          this.spawnParticles(obs.x, 0.9, obs.z, 0x38bdf8, 8, 6);
          this.obstaclesGroup.remove(obs.mesh);
          this.obstacles.splice(i, 1);
          continue;
        }

        if (this.shieldActive) {
          this.shieldActive = false;
          this.invulnTimer = 0.65;
          this.hitstopTimer = 0.055;
          this.shakeIntensity = 0.55;
          this.sound.playShieldBreak();
          this.spawnParticles(obs.x, 1.0, obs.z, 0x38bdf8, 16, 12);
          this.obstaclesGroup.remove(obs.mesh);
          this.obstacles.splice(i, 1);
          this.callbacks.onBonusCallout('Shield Saved You', '#38bdf8');
          continue;
        }

        if (this.mode === 'time_attack') {
          this.timeRemaining = Math.max(0, this.timeRemaining - 4);
          this.invulnTimer = 1.2;
          this.shakeIntensity = 0.65;
          this.sound.playShieldBreak();
          this.spawnParticles(obs.x, 0.9, obs.z, 0xfb7185, 16, 11);
          this.obstaclesGroup.remove(obs.mesh);
          this.obstacles.splice(i, 1);
          this.callbacks.onBonusCallout('-4s PENALTY', '#fb7185');
          continue;
        }

        this.triggerCrash(obs.label);
        return;
      }

      if (
        !obs.nearMissed &&
        obs.z > 0.6 &&
        obs.z < 4.5 &&
        ((dx >= playerHalfW + obs.halfW * 0.88 && dx < playerHalfW + obs.halfW + 1.85) ||
          (clearedByJump && dx < playerHalfW + obs.halfW))
      ) {
        obs.nearMissed = true;
        this.nearMisses += 1;
        this.bumpCombo();
        const bonus = (clearedByJump ? 120 : 50) * this.combo;
        this.score += bonus;
        const nitroGain = 22 * Math.sqrt(nitroMult);
        this.nitro = Math.min(100, this.nitro + nitroGain);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.2);
        this.sound.playNearMiss();
        this.spawnParticles((obs.x + this.playerX) * 0.5, clearedByJump ? 1.5 : 0.7, 0.6, 0xffd166, 9, 9);
        this.callbacks.onBonusCallout(
          clearedByJump ? `CLEARED +${bonus}` : `Near Miss +${bonus}`,
          clearedByJump ? '#34d399' : '#fbbf24',
        );
      }

      if (obs.z > 22) {
        this.obstaclesGroup.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Slipstream draft buildup
    const draftMult = 1 + this.tuning.slipstream * 0.12;
    this.isDrafting = foundDraftTarget;
    if (foundDraftTarget) {
      this.draftTimer += dt * draftMult;
      this.nitro = Math.min(100, this.nitro + 14 * draftMult * dt);
      if (this.draftTimer >= 1.1) {
        this.draftTimer = 0;
        this.draftsCompleted += 1;
        this.score += Math.round(75 * draftMult) * this.combo;
        this.bumpCombo();
        this.sound.playBoostPad();
        this.callbacks.onBonusCallout(`DRAFT +${Math.round(75 * draftMult) * this.combo}`, '#38bdf8');
      }
    } else {
      this.draftTimer = Math.max(0, this.draftTimer - dt * 1.6);
    }

    // Collectibles
    const magnetActive = this.magnetTimer > 0;
    const magnetRadius = 32 * (1 + this.tuning.magnet * 0.18);
    const passivePull = this.tuning.magnet > 0 ? 5.0 + this.tuning.magnet * 1.8 : 0;
    const coinValue = this.activeUpgrade?.effectType === 'coin_value' ? 25 * this.activeUpgrade.magnitude : 25;

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i]!;
      col.z += this.currentSpeed * dt;
      col.mesh.rotation.y += dt * (col.kind === 'coin' ? 3.8 : 2.6);

      if (col.kind === 'coin' && col.z > -magnetRadius && col.z < 4) {
        const distToCar = Math.hypot(col.x - this.playerX, col.z);
        if (magnetActive || distToCar < passivePull) {
          col.x = THREE.MathUtils.damp(col.x, this.playerX, 11.5, dt);
          col.z = THREE.MathUtils.damp(col.z, 0, 8, dt);
        }
      }

      col.mesh.position.set(col.x, col.y + Math.sin(this.elapsed * 5 + col.id) * 0.14, col.z);

      const dx = Math.abs(col.x - this.playerX);
      const dz = Math.abs(col.z);
      if (!col.collected && dx < 1.65 && dz < 2.35 && Math.abs(col.y - (this.playerY + 0.9)) < 2.4) {
        col.collected = true;
        if (col.kind === 'coin') {
          this.coins += 1;
          this.score += coinValue * this.combo;
          this.comboTimer = Math.max(this.comboTimer, 3.0);
          this.sound.playCoin(this.combo);
          this.spawnParticles(col.x, col.y, col.z, 0xffc83b, 6, 6);
        } else {
          this.sound.playPowerUp();
          if (col.kind === 'shield') {
            this.shieldActive = true;
            this.callbacks.onBonusCallout('Shield Active', '#38bdf8');
            this.spawnParticles(col.x, col.y, col.z, 0x38bdf8, 12, 8);
          } else if (col.kind === 'magnet') {
            const dur = this.activeUpgrade?.effectType === 'magnet_boost' ? 6 * this.activeUpgrade.magnitude : 6;
            this.magnetTimer = Math.max(this.magnetTimer, dur);
            this.callbacks.onBonusCallout('Coin Magnet', '#f43f5e');
            this.spawnParticles(col.x, col.y, col.z, 0xf43f5e, 12, 8);
          } else {
            const dur = this.activeUpgrade?.effectType === 'slowmo_duration' ? 5 * this.activeUpgrade.magnitude : 5;
            this.slowMoTimer = Math.max(this.slowMoTimer, dur);
            this.callbacks.onBonusCallout('Slow-Mo Active', '#a78bfa');
            this.spawnParticles(col.x, col.y, col.z, 0xa78bfa, 12, 8);
          }
        }
        this.collectiblesGroup.remove(col.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (col.z > 16) {
        this.collectiblesGroup.remove(col.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Dynamic chase camera
    const targetFov =
      (this.cameraMode === 'low' ? 68 : this.cameraMode === 'high' ? 58 : 61) +
      (this.currentSpeed - 34) * 0.24 +
      (this.isBoosting ? 8.5 : 0);
    const nextFov = THREE.MathUtils.damp(this.camera.fov, Math.min(86, targetFov), 6, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 9, dt);
    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;

    const camY = this.cameraMode === 'low' ? 2.15 : this.cameraMode === 'high' ? 7.6 : this.isBoosting ? 4.0 : 4.4;
    const camZ = this.cameraMode === 'low' ? 5.6 : this.cameraMode === 'high' ? 12.2 : this.isBoosting ? 8.3 : 9.2;
    const followFactor = this.cameraMode === 'high' ? 0.45 : 0.65;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerX * followFactor, 7.5, dt) + sx;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY + this.playerY * 0.55, 6, dt) + sy;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 5, dt);
    this.camera.lookAt(this.playerX * 0.4, 1.25 + this.playerY * 0.45, this.cameraMode === 'high' ? -24 : -20);
    this.camRoll = THREE.MathUtils.damp(this.camRoll, -this.playerRoll * 0.14, 8, dt);
    this.camera.rotateZ(this.camRoll);

    this.sound.updateEngine((this.currentSpeed - 20) / 60, this.isBoosting, true);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particlesGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 6;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }
  }

  private triggerCrash(causeOfCrash: string): void {
    const cleanEnd = causeOfCrash === 'Checkered Flag' || causeOfCrash === 'Clean Finish';
    this.phase = 'crashed';
    this.clearHeldInputs();
    this.isBoosting = false;
    this.isBraking = false;
    this.isDrafting = false;
    this.playerRig.leftFlame.visible = false;
    this.playerRig.rightFlame.visible = false;
    this.playerRig.shieldMesh.visible = false;
    this.playerRig.magnetRing.visible = false;
    this.shakeIntensity = cleanEnd ? 0.25 : 0.85;
    this.crashSpin = cleanEnd ? 0 : 2.8;

    if (cleanEnd) {
      this.sound.playMilestone();
    } else {
      this.sound.playCrash();
    }
    this.sound.updateEngine(0, false, false);
    this.spawnParticles(this.playerX, 0.9, -1.2, cleanEnd ? 0xfbbf24 : 0xff5a36, cleanEnd ? 18 : 26, 14);
    this.spawnParticles(this.playerX, 1.1, -1.2, 0xffd166, 14, 11);

    const finalScore = Math.round(this.score);
    if (finalScore > this.highScore) this.highScore = finalScore;
    if (this.distance > this.bestDistance) this.bestDistance = Math.round(this.distance);

    const spec = getCarSpec(this.carId);
    const coinMult = spec.coinMult * (1 + this.tuning.economy * 0.12);
    const milestoneBonus = this.milestoneStage * 4;
    const coinsEarnedBank = Math.max(
      this.coins > 0 || this.milestoneStage > 0 ? 1 : 0,
      Math.floor((this.coins * 0.45 + milestoneBonus) * coinMult),
    );

    this.emitHud();
    this.callbacks.onCrash({
      mode: this.mode,
      distance: Math.round(this.distance),
      score: finalScore,
      topSpeedKmh: this.topSpeedKmh,
      nearMisses: this.nearMisses,
      coins: this.coins,
      coinsEarnedBank,
      missionBonusCoins: 0,
      achievementBonusCoins: 0,
      completedMissionTitles: [],
      unlockedAchievementTitles: [],
      boostPadsHit: this.boostPadsHit,
      jumpsCleared: this.jumpsCleared,
      draftsCompleted: this.draftsCompleted,
      maxCombo: this.maxCombo,
      causeOfCrash,
      themeName: this.theme.name,
      durationSec: Math.round(this.runDuration),
    });
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      timeRemaining: this.timeRemaining,
      score: Math.round(this.score),
      highScore: this.highScore,
      distance: Math.round(this.distance),
      speedKmh: Math.round(this.currentSpeed * 3.6),
      nitro: Math.round(this.nitro),
      isBoosting: this.isBoosting,
      isBraking: this.isBraking,
      isAirborne: this.playerY > 0.15,
      isFever: this.combo === 8,
      isDrafting: this.isDrafting,
      draftProgress: Math.min(1, this.draftTimer / 1.1),
      combo: this.combo,
      comboTimer: Math.min(1, Math.max(0, this.comboTimer / 4.4)),
      nearMisses: this.nearMisses,
      coins: this.coins,
      bankCoins: this.bankCoins,
      boostPadsHit: this.boostPadsHit,
      jumpsCleared: this.jumpsCleared,
      shieldActive: this.shieldActive,
      magnetTimer: this.magnetTimer,
      slowMoTimer: this.slowMoTimer,
      cameraMode: this.cameraMode,
      milestoneStage: this.milestoneStage,
      activeUpgradeName: this.activeUpgrade?.name ?? null,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.phase === 'menu') {
      this.updateAttractMode(dt);
    } else if (this.phase === 'shop') {
      this.updateShopMode(dt);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt);
    } else if (this.phase === 'crashed') {
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 5, dt);
      this.crashSpin = THREE.MathUtils.damp(this.crashSpin, 0, 2.2, dt);
      // Rotate root group so wheels spin WITH the chassis during a crash!
      this.playerRig.group.rotation.y += this.crashSpin * dt;
      this.camera.position.x =
        THREE.MathUtils.damp(this.camera.position.x, this.playerX * 0.4, 3, dt) +
        (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y =
        THREE.MathUtils.damp(this.camera.position.y, 4.9, 3, dt) +
        (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.lookAt(this.playerX, 0.9, 0);
    }

    this.updateParticles(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.phase === 'playing') {
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.055) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('touchstart', this.handleTouchStart);
    canvas.removeEventListener('touchend', this.handleTouchEnd);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);

    this.sound.dispose();
    this.roadTex.dispose();
    this.roadRoughTex.dispose();
    this.groundTex.dispose();
    this.hazardTex.dispose();
    this.shadowTex.dispose();
    this.underglowTex.dispose();
    this.beamTex.dispose();
    this.sunTex.dispose();
    this.envMap.dispose();
    this.particleGeo.dispose();
    this.particleMaterials.forEach((m) => m.dispose());
    this.particleMaterials.clear();

    this.disposeObjectResources(this.scene);

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
