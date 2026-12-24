import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { MemoryFrame, SceneZone, WalkSpeedMode, WonderlandHudState } from '../types/wonderland';
import {
  distanceXZ,
  headingAngleDeg,
  MUSEUM_DOOR_POS,
  MUSEUM_DOOR_TRIGGER_RADIUS,
  resolveMuseumMovement,
  resolveVillageMovement,
} from '../utils/wonderlandLogic';
import {
  buildCoupleRig,
  buildCozyCottage,
  buildFerrisWheel,
  buildGrandChristmasTree,
  buildMiniTrain,
  buildMuseumExterior,
  buildMuseumInterior,
  buildSantaSleigh,
  buildSnowyForestRing,
  buildStreetLamp,
  type CoupleRig,
  type MuseumFrameHandle,
} from './builders';
import {
  createCaptionPlaqueTexture,
  createCobblePathTexture,
  createGlowSpriteTexture,
  createHeartSpriteTexture,
  createSnowTextures,
  createStarfieldTexture,
} from './textures';

interface HeartParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface FireworkParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: WonderlandHudState) => void;
  onSelectFrame: (memoryId: string) => void;
}

// Reusable scratch vectors (zero GC in tick loop)
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class WonderlandEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private lastTickMs = performance.now();
  private textureLoader = new THREE.TextureLoader();

  private villageGroup = new THREE.Group();
  private museumGroup = new THREE.Group();
  private couple: CoupleRig;
  private ferrisWheel: THREE.Group;
  private trainGroup: THREE.Group;
  private treeStar: THREE.Mesh;
  private bulbMaterials: THREE.MeshStandardMaterial[];
  private museumBeacon: THREE.Mesh;
  private santaGroup: THREE.Group;
  private ceilingStars: THREE.Mesh[];
  private frameHandles: MuseumFrameHandle[];
  private frameHitMeshes: THREE.Mesh[];

  private snowPoints: THREE.Points;
  private snowPositions: Float32Array;
  private hearts: HeartParticle[] = [];
  private fireworkParticles: FireworkParticle[] = [];
  private heartTex: THREE.CanvasTexture;
  private glowTextures: THREE.CanvasTexture[] = [];
  private santaTrailTimer = 0;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;

  // Game state
  private zone: SceneZone = 'village';
  private speedMode: WalkSpeedMode = 1;
  private playerX = 0;
  private playerZ = 7.4;
  private playerYaw = 0; // 0 = facing -Z (toward tree & museum!)
  private walkPhase = 0;
  private camYawOffset = 0;
  private camZoom = 0.56; // 0 close, 1 far
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastDragX = 0;
  private dragMoved = false;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;

  private hugTimer = 0;
  private hugCount = 0;
  private santaProgress = 0.62; // Start fully visible in open right sky, clear of top HUD pill!
  private santaCooldown = 4;
  private musicPlaying = false;
  private activeFrameId: string | null = null;
  private visitedFrames = new Set<string>();
  private lastHudEmit = 0;
  private elapsed = 0;

  private frameId = 0;
  private disposed = false;
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();

  private pmremGenerator: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;

  constructor(
    container: HTMLElement,
    initialMemories: MemoryFrame[],
    initialHerName: string,
    initialHisName: string,
    initialVisited: string[],
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    initialVisited.forEach((id) => this.visitedFrames.add(id));

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1a33);
    this.scene.fog = new THREE.FogExp2(0x111e38, 0.0175);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    this.camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      200,
    );
    this.camera.position.set(0, 5.2, 18.8);

    // Warm/cool balanced lighting (gentle cool night ambience so warm bulbs shine)
    this.hemiLight = new THREE.HemisphereLight(0x88a8e3, 0x2c2126, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffdfb0, 1.55);
    this.keyLight.position.set(16, 26, 18);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.left = -26;
      this.keyLight.shadow.camera.right = 26;
      this.keyLight.shadow.camera.top = 26;
      this.keyLight.shadow.camera.bottom = -26;
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 70;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    // Shared procedural assets
    this.heartTex = createHeartSpriteTexture();
    this.glowTextures = ['#ffc93c', '#ff4d88', '#3cf0bd', '#ff7c3a', '#a884ff', '#62d0ff'].map((hex) =>
      createGlowSpriteTexture(hex),
    );

    // Build sky dome & moon in outdoor village
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 24, 16),
      new THREE.MeshBasicMaterial({ map: createStarfieldTexture(), side: THREE.BackSide, fog: false }),
    );
    this.villageGroup.add(skyDome);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3cf, fog: false }),
    );
    moon.position.set(24, 34, -52);
    this.villageGroup.add(moon);

    const moonGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('#ffe6a3'),
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    moonGlow.position.copy(moon.position);
    moonGlow.scale.set(18, 18, 1);
    this.villageGroup.add(moonGlow);

    // Snowy ground extending seamlessly into twilight fog
    const snowTextures = createSnowTextures(maxAniso);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(90, 48),
      new THREE.MeshStandardMaterial({
        map: snowTextures.map,
        bumpMap: snowTextures.bumpMap,
        bumpScale: 0.14,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.villageGroup.add(ground);

    // Cobblestone cozy promenade linking spawn -> tree -> Museum of Us
    const cobbleTex = createCobblePathTexture(maxAniso);
    const pathNorth = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 24),
      new THREE.MeshStandardMaterial({
        map: cobbleTex,
        color: 0xffffff,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    pathNorth.rotation.x = -Math.PI / 2;
    pathNorth.position.set(0, 0.03, -2);
    pathNorth.receiveShadow = true;
    this.villageGroup.add(pathNorth);

    // Plaza ring beneath train track
    const trackRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.9, 0.09, 6, 48),
      new THREE.MeshStandardMaterial({ color: 0x3b4459, roughness: 0.5, metalness: 0.5 }),
    );
    trackRing.rotation.x = Math.PI / 2;
    trackRing.position.set(0, 0.04, -2.2);
    this.villageGroup.add(trackRing);

    // Grand Central Christmas Tree (hero landmark!)
    const tree = buildGrandChristmasTree();
    tree.group.position.set(0, 0, -2.2);
    this.villageGroup.add(tree.group);
    this.treeStar = tree.star;
    this.bulbMaterials = tree.bulbMaterials;

    // Warm plaza accent light near the tree
    const treeLight = new THREE.PointLight(0xffcb74, 4.2, 18, 1.5);
    treeLight.position.set(0, 4.5, -2.2);
    this.villageGroup.add(treeLight);

    // Mini orbiting holiday train
    const train = buildMiniTrain();
    train.group.position.set(0, 0, -2.2);
    this.villageGroup.add(train.group);
    this.trainGroup = train.group;

    // Cozy cottages framing the town square
    const cottageSpecs = [
      { x: -12.5, z: -6.5, rotY: 0.65, wall: 0xf1e6d8, roof: 0x7c2d3b },
      { x: 12.8, z: -7.5, rotY: -0.7, wall: 0xeadcd1, roof: 0x2c4b41 },
      { x: -15.5, z: 6.5, rotY: 1.05, wall: 0xf3e4d0, roof: 0x455370 },
      { x: 15.2, z: 6.0, rotY: -1.1, wall: 0xf0dfce, roof: 0x7a343b },
    ];
    cottageSpecs.forEach((s) => {
      const c = buildCozyCottage({ wallColor: s.wall, roofColor: s.roof });
      c.position.set(s.x, 0, s.z);
      c.rotation.y = s.rotY;
      this.villageGroup.add(c);
    });

    // Festive Ferris wheel glowing on the horizon left
    const fw = buildFerrisWheel();
    fw.group.position.set(-18, 0, -16);
    fw.group.rotation.y = 0.45;
    this.villageGroup.add(fw.group);
    this.ferrisWheel = fw.wheel;

    // Museum of Us Exterior Pavilion (offset subtly right-north so both the tree & Museum sign shine)
    const museumExt = buildMuseumExterior();
    museumExt.group.position.set(0, 0, -19.5);
    this.villageGroup.add(museumExt.group);
    this.museumBeacon = museumExt.beaconRing;

    const museumLamp = new THREE.PointLight(0xffcb78, 4.4, 18, 1.4);
    museumLamp.position.set(0, 4.2, -14.8);
    this.villageGroup.add(museumLamp);

    // Vintage street lamps lining the walkway
    [
      [-3.2, 5.2],
      [3.2, 5.2],
      [-3.8, -9.8],
      [3.8, -9.8],
      [-9.5, 2.2],
      [9.5, 2.2],
    ].forEach(([lx, lz]) => {
      const lamp = buildStreetLamp();
      lamp.position.set(lx, 0, lz);
      this.villageGroup.add(lamp);
    });

    // Instanced snow-covered pine forest perimeter
    this.villageGroup.add(buildSnowyForestRing());

    // Santa's Sleigh & Reindeer immediately soaring in the open starry sky
    this.santaGroup = buildSantaSleigh();
    this.santaGroup.visible = true;
    this.santaGroup.position.set(4.5, 8.9, -20.5);
    this.santaGroup.rotation.y = Math.PI / 2;
    this.villageGroup.add(this.santaGroup);

    // Falling snow particle field
    const snowCount = 520;
    this.snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 68;
      this.snowPositions[i * 3 + 1] = Math.random() * 26;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 68;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.villageGroup.add(this.snowPoints);

    // Build Museum of Us Interior Room
    const museumInt = buildMuseumInterior(initialMemories, maxAniso, this.textureLoader);
    this.museumGroup.add(museumInt.group);
    this.frameHandles = museumInt.frameHandles;
    this.frameHitMeshes = museumInt.hitMeshes;
    this.ceilingStars = museumInt.ceilingStars;

    // Warm gallery point lights inside Museum of Us
    const mLight1 = new THREE.PointLight(0xffdba2, 5.2, 22, 1.2);
    mLight1.position.set(-5.5, 4.8, -1.5);
    const mLight2 = new THREE.PointLight(0xffdba2, 5.2, 22, 1.2);
    mLight2.position.set(5.5, 4.8, -1.5);
    const mLight3 = new THREE.PointLight(0xffd0c4, 3.8, 18, 1.2);
    mLight3.position.set(0, 4.8, 4.2);
    this.museumGroup.add(mLight1, mLight2, mLight3);
    this.museumGroup.visible = false;

    // Couple rig shared between village and museum
    this.couple = buildCoupleRig(initialHerName, initialHisName);
    this.couple.root.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.couple.root);

    this.scene.add(this.villageGroup);
    this.scene.add(this.museumGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.attachEvents();
    this.emitHud(true);
    this.tick();
  }

  private attachEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastDragX = e.clientX;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastDragX;
    this.lastDragX = e.clientX;
    if (Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 6) {
      this.dragMoved = true;
    }
    this.camYawOffset -= dx * 0.0055;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const wasClick = !this.dragMoved;
    this.isDragging = false;
    if (wasClick && this.zone === 'museum') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.frameHitMeshes, false);
      if (hits.length > 0) {
        const memId = hits[0].object.userData.memoryId as string | undefined;
        if (memId) {
          this.markFrameVisited(memId);
          this.callbacks.onSelectFrame(memId);
        }
      }
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    this.camZoom = Math.max(0.05, Math.min(1, this.camZoom + e.deltaY * 0.0005));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (k === 'e' && this.zone === 'village') {
      if (distanceXZ(this.playerX, this.playerZ, MUSEUM_DOOR_POS.x, MUSEUM_DOOR_POS.z) <= MUSEUM_DOOR_TRIGGER_RADIUS) {
        this.setZone('museum');
      }
    } else if (k === 'e' && this.zone === 'museum' && this.activeFrameId) {
      this.callbacks.onSelectFrame(this.activeFrameId);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  // Public API called from React UI
  public setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public setZoom(z: number): void {
    this.camZoom = Math.max(0, Math.min(1, z));
  }

  public setSpeedMode(mode: WalkSpeedMode): void {
    this.speedMode = mode;
    this.emitHud(true);
  }

  public setMusicPlaying(playing: boolean): void {
    this.musicPlaying = playing;
    this.emitHud(true);
  }

  public setZone(nextZone: SceneZone): void {
    if (this.zone === nextZone) return;
    this.zone = nextZone;
    this.activeFrameId = null;

    if (nextZone === 'museum') {
      this.villageGroup.visible = false;
      this.museumGroup.visible = true;
      this.scene.background = new THREE.Color(0x280d16);
      this.scene.fog = new THREE.FogExp2(0x2d0f18, 0.022);
      this.hemiLight.color.setHex(0xffdfc4);
      this.hemiLight.groundColor.setHex(0x4a1d28);
      this.hemiLight.intensity = 1.05;
      this.playerX = 0;
      this.playerZ = 1.6;
      this.playerYaw = 0;
      this.camYawOffset = 0;
      this.camera.position.set(0, 3.3, 7.6);
    } else {
      this.villageGroup.visible = true;
      this.museumGroup.visible = false;
      this.scene.background = new THREE.Color(0x0f1a33);
      this.scene.fog = new THREE.FogExp2(0x111e38, 0.0175);
      this.hemiLight.color.setHex(0x88a8e3);
      this.hemiLight.groundColor.setHex(0x2c2126);
      this.hemiLight.intensity = 0.78;
      this.playerX = 0;
      this.playerZ = -10.2;
      this.playerYaw = Math.PI;
      this.camYawOffset = Math.PI;
      this.camera.position.set(0, 6.2, 0.5);
    }
    this.couple.root.position.set(this.playerX, 0, this.playerZ);
    this.couple.root.rotation.y = this.playerYaw;
    this.emitHud(true);
  }

  public triggerHug(): void {
    this.hugTimer = 1.65;
    this.hugCount += 1;
    const basePos = this.couple.root.position;
    for (let i = 0; i < 14; i++) {
      this.spawnHeart(
        basePos.x + (Math.random() - 0.5) * 1.1,
        1.5 + Math.random() * 0.5,
        basePos.z + (Math.random() - 0.5) * 0.8,
      );
    }
    this.emitHud(true);
  }

  public launchFireworks(): void {
    if (this.zone === 'museum') {
      // Celebratory gold heart confetti burst inside museum
      for (let i = 0; i < 22; i++) {
        this.spawnHeart(
          this.playerX + (Math.random() - 0.5) * 3.4,
          2.1 + Math.random() * 1.4,
          this.playerZ - 1.5 + (Math.random() - 0.5) * 1.8,
        );
      }
      return;
    }

    // Launch 3 vivid colorful chrysanthemum cracker bursts framed in clear sky above the village
    const bursts: Array<{ x: number; y: number; z: number; palette: number[] }> = [
      { x: this.playerX - 7.8, y: 8.4, z: -13.5, palette: [1, 0, 1] }, // Rose Pink & Gold
      { x: this.playerX + 0.6, y: 10.6, z: -18.5, palette: [0, 3, 0] }, // Warm Gold & Amber
      { x: this.playerX + 8.4, y: 8.2, z: -14.0, palette: [2, 5, 4] }, // Emerald Mint, Ice Blue & Lavender
    ];

    bursts.forEach((orig) => {
      // Soft brief flash ring (low opacity so it never whites out the burst)
      const flashMat = new THREE.SpriteMaterial({
        map: this.glowTextures[orig.palette[0]],
        transparent: true,
        opacity: 0.55,
        blending: THREE.NormalBlending,
        depthWrite: false,
      });
      const flash = new THREE.Sprite(flashMat);
      flash.position.set(orig.x, orig.y, orig.z);
      flash.scale.set(1.2, 1.2, 1);
      this.villageGroup.add(flash);
      this.fireworkParticles.push({
        sprite: flash,
        vx: 0,
        vy: 0.1,
        vz: 0,
        life: 0,
        maxLife: 0.32,
        baseScale: 1.4,
      });

      // Outer colorful starburst ring
      const outerCount = 34;
      for (let i = 0; i < outerCount; i++) {
        const tex = this.glowTextures[orig.palette[i % orig.palette.length]];
        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.96,
          blending: THREE.NormalBlending,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(mat);
        const angle = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const ringDepth = (Math.random() - 0.5) * 0.6;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const speed = 4.6 + (i % 3) * 1.15 + Math.random() * 0.6;
        const startOffset = 0.75 + Math.random() * 0.45;
        sprite.position.set(orig.x + dx * startOffset, orig.y + dy * startOffset, orig.z + ringDepth);
        const baseScale = 0.46 + Math.random() * 0.24;
        sprite.scale.set(baseScale, baseScale, 1);
        this.villageGroup.add(sprite);
        this.fireworkParticles.push({
          sprite,
          vx: dx * speed,
          vy: dy * speed + 0.5,
          vz: ringDepth * 2.2,
          life: 0,
          maxLife: 1.7 + Math.random() * 0.65,
          baseScale,
        });
      }

      // Inner twinkling golden sparkle core
      const innerCount = 18;
      for (let i = 0; i < innerCount; i++) {
        const tex = this.glowTextures[i % 2 === 0 ? 0 : orig.palette[1]];
        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.95,
          blending: THREE.NormalBlending,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(mat);
        const angle = (i / innerCount) * Math.PI * 2 + Math.random() * 0.25;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const speed = 2.0 + Math.random() * 1.6;
        sprite.position.set(orig.x + dx * 0.25, orig.y + dy * 0.25, orig.z + (Math.random() - 0.5) * 0.4);
        const baseScale = 0.34 + Math.random() * 0.16;
        sprite.scale.set(baseScale, baseScale, 1);
        this.villageGroup.add(sprite);
        this.fireworkParticles.push({
          sprite,
          vx: dx * speed,
          vy: dy * speed + 0.3,
          vz: (Math.random() - 0.5) * 1.2,
          life: 0,
          maxLife: 1.2 + Math.random() * 0.5,
          baseScale,
        });
      }
    });
  }

  public triggerSantaRide(): void {
    if (this.zone === 'museum') {
      this.setZone('village');
    }
    this.santaProgress = 0.58;
    this.santaGroup.visible = true;
    this.santaGroup.position.set(3.2, 8.9, -20.5);
    this.santaGroup.rotation.y = Math.PI / 2;
    this.launchFireworks();
    this.emitHud(true);
  }

  public updateNames(herName: string, hisName: string): void {
    this.couple.updateLabels(herName, hisName);
  }

  public updateMemories(memories: MemoryFrame[]): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    memories.forEach((mem) => {
      const handle = this.frameHandles.find((h) => h.memoryId === mem.id);
      if (!handle) return;

      const oldMap = handle.photoMat.map;
      this.textureLoader.load(mem.imageUrl, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = maxAniso;
        handle.photoMat.map = loaded;
        handle.photoMat.needsUpdate = true;
        oldMap?.dispose();
      });

      const oldPlaque = handle.plaqueMat.map;
      handle.plaqueMat.map = createCaptionPlaqueTexture(mem.title, mem.dateLabel);
      handle.plaqueMat.needsUpdate = true;
      oldPlaque?.dispose();
    });
  }

  private markFrameVisited(memoryId: string): void {
    if (!this.visitedFrames.has(memoryId)) {
      this.visitedFrames.add(memoryId);
      this.emitHud(true);
    }
  }

  private spawnHeart(x: number, y: number, z: number): void {
    const mat = new THREE.SpriteMaterial({
      map: this.heartTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(0.32, 0.32, 1);
    this.scene.add(sprite);
    this.hearts.push({
      sprite,
      vx: (Math.random() - 0.5) * 0.7,
      vy: 1.05 + Math.random() * 0.7,
      vz: (Math.random() - 0.5) * 0.7,
      life: 0,
      maxLife: 1.45 + Math.random() * 0.45,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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

    const nowMs = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastTickMs) / 1000));
    this.lastTickMs = nowMs;
    this.elapsed += dt;

    // Gather movement input (WASD + Arrows + Virtual Joystick)
    let moveForward = this.joyY;
    let moveRight = this.joyX;
    if (this.keys.has('w') || this.keys.has('arrowup')) moveForward += 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) moveForward -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) moveRight += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) moveRight -= 1;

    const inputMag = Math.hypot(moveForward, moveRight);
    const speedMult = this.speedMode === 1 ? 3.8 : this.speedMode === 2 ? 6.2 : 8.6;

    if (inputMag > 0.08) {
      const clampedF = moveForward / Math.max(1, inputMag);
      const clampedR = moveRight / Math.max(1, inputMag);
      // Camera-relative movement direction
      _forward.set(-Math.sin(this.camYawOffset), 0, -Math.cos(this.camYawOffset));
      _right.set(Math.cos(this.camYawOffset), 0, -Math.sin(this.camYawOffset));

      const vx = (_forward.x * clampedF + _right.x * clampedR) * speedMult;
      const vz = (_forward.z * clampedF + _right.z * clampedR) * speedMult;

      const resolved =
        this.zone === 'village'
          ? resolveVillageMovement(this.playerX + vx * dt, this.playerZ + vz * dt)
          : resolveMuseumMovement(this.playerX + vx * dt, this.playerZ + vz * dt);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const targetYaw = Math.atan2(-vx, -vz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-10 * dt));

      this.walkPhase += dt * (4.5 + this.speedMode * 2.8);
      const swing = Math.sin(this.walkPhase) * 0.48;
      this.couple.herLeftLeg.rotation.x = swing;
      this.couple.herRightLeg.rotation.x = -swing;
      this.couple.hisLeftLeg.rotation.x = -swing;
      this.couple.hisRightLeg.rotation.x = swing;
      this.couple.herOuterArm.rotation.x = -swing * 0.7;
      this.couple.hisOuterArm.rotation.x = swing * 0.7;
      this.couple.root.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.08;
    } else {
      // Gentle idle settle
      const damp = 1 - Math.exp(-8 * dt);
      this.couple.herLeftLeg.rotation.x *= 1 - damp;
      this.couple.herRightLeg.rotation.x *= 1 - damp;
      this.couple.hisLeftLeg.rotation.x *= 1 - damp;
      this.couple.hisRightLeg.rotation.x *= 1 - damp;
      this.couple.herOuterArm.rotation.x *= 1 - damp;
      this.couple.hisOuterArm.rotation.x *= 1 - damp;
      this.couple.root.position.y = Math.sin(this.elapsed * 2) * 0.025;
    }

    // Cozy hug animation
    if (this.hugTimer > 0) {
      this.hugTimer = Math.max(0, this.hugTimer - dt);
      const closeness = Math.sin((this.hugTimer / 1.65) * Math.PI);
      this.couple.herGroup.position.x = -0.42 + closeness * 0.14;
      this.couple.hisGroup.position.x = 0.42 - closeness * 0.14;
      this.couple.herGroup.rotation.y = -closeness * 0.35;
      this.couple.hisGroup.rotation.y = closeness * 0.35;
    } else {
      this.couple.herGroup.position.x = -0.42;
      this.couple.hisGroup.position.x = 0.42;
      this.couple.herGroup.rotation.y = 0;
      this.couple.hisGroup.rotation.y = 0;
    }

    this.couple.root.position.x = this.playerX;
    this.couple.root.position.z = this.playerZ;
    this.couple.root.rotation.y = this.playerYaw;

    // Ambient outdoor animations
    if (this.zone === 'village') {
      this.ferrisWheel.rotation.z += dt * 0.14;
      this.trainGroup.rotation.y += dt * 0.34;
      this.treeStar.rotation.y = Math.sin(this.elapsed * 1.1) * 0.32;
      this.museumBeacon.scale.setScalar(1 + Math.sin(this.elapsed * 2.5) * 0.09);

      // Twinkling Christmas tree ornaments
      for (let i = 0; i < this.bulbMaterials.length; i++) {
        this.bulbMaterials[i].emissiveIntensity = 1.0 + Math.sin(this.elapsed * 3.1 + i * 1.5) * 0.5;
      }

      // Gentle falling snow
      const arr = this.snowPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * (1.25 + (i % 5) * 0.18);
        arr[i] += Math.sin(this.elapsed + i) * dt * 0.22;
        if (arr[i + 1] < 0) arr[i + 1] = 26;
      }
      this.snowPoints.geometry.attributes.position.needsUpdate = true;

      // Santa's sleigh soaring right across the visible starlit sky above the tree & cottages
      if (this.santaProgress >= 0) {
        this.santaProgress += dt * 0.048;
        if (this.santaProgress > 1) {
          this.santaProgress = 0.04;
          this.emitHud(true);
        } else {
          const p = this.santaProgress;
          const sx = THREE.MathUtils.lerp(-18, 18, p);
          const sy = 8.2 + Math.sin(p * Math.PI) * 1.1;
          const sz = -20.5 + Math.sin(p * Math.PI * 2) * 1.2;
          this.santaGroup.position.set(sx, sy, sz);
          this.santaGroup.rotation.y = Math.PI / 2;
          this.santaGroup.rotation.z = Math.cos(p * Math.PI) * 0.05;

          // Crisp golden stardust trail behind Santa
          this.santaTrailTimer += dt;
          if (this.santaTrailTimer > 0.14) {
            this.santaTrailTimer = 0;
            const mat = new THREE.SpriteMaterial({
              map: this.glowTextures[0],
              transparent: true,
              opacity: 0.85,
              blending: THREE.NormalBlending,
              depthWrite: false,
            });
            const dust = new THREE.Sprite(mat);
            dust.position.set(sx - 1.5, sy + 0.5 + (Math.random() - 0.5) * 0.35, sz);
            dust.scale.set(0.38, 0.38, 1);
            this.villageGroup.add(dust);
            this.fireworkParticles.push({
              sprite: dust,
              vx: -0.4 + (Math.random() - 0.5) * 0.4,
              vy: -0.18 + Math.random() * 0.25,
              vz: (Math.random() - 0.5) * 0.2,
              life: 0,
              maxLife: 0.95,
              baseScale: 0.42,
            });
          }
        }
      } else {
        this.santaCooldown -= dt;
        if (this.santaCooldown <= 0) {
          this.santaProgress = 0.08;
          this.santaGroup.visible = true;
          this.emitHud(true);
        }
      }
    } else {
      // Gentle spinning stars inside Museum of Us
      for (let i = 0; i < this.ceilingStars.length; i++) {
        this.ceilingStars[i].rotation.y += dt * (0.4 + i * 0.07);
      }

      // Check proximity to nearest framed memory inside Museum
      let closestId: string | null = null;
      let closestDist = 3.1;
      for (let i = 0; i < this.frameHandles.length; i++) {
        const fh = this.frameHandles[i];
        const d = distanceXZ(this.playerX, this.playerZ, fh.standX, fh.standZ);
        if (d < closestDist) {
          closestDist = d;
          closestId = fh.memoryId;
        }
      }
      if (closestId !== this.activeFrameId) {
        this.activeFrameId = closestId;
        if (closestId) {
          this.visitedFrames.add(closestId);
          const fh = this.frameHandles.find((h) => h.memoryId === closestId);
          if (fh) {
            for (let j = 0; j < 3; j++) {
              this.spawnHeart(fh.standX + (Math.random() - 0.5) * 0.9, 2.2, fh.standZ + (Math.random() - 0.5) * 0.6);
            }
          }
        }
        this.emitHud(true);
      }
    }

    // Update heart particles
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.life += dt;
      if (h.life >= h.maxLife) {
        this.scene.remove(h.sprite);
        h.sprite.material.dispose();
        this.hearts.splice(i, 1);
      } else {
        h.sprite.position.x += h.vx * dt;
        h.sprite.position.y += h.vy * dt;
        h.sprite.position.z += h.vz * dt;
        const fade = 1 - h.life / h.maxLife;
        h.sprite.material.opacity = fade;
        h.sprite.scale.setScalar(0.28 + (1 - fade) * 0.25);
      }
    }

    // Update glowing firework & stardust particles
    for (let i = this.fireworkParticles.length - 1; i >= 0; i--) {
      const f = this.fireworkParticles[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.villageGroup.remove(f.sprite);
        f.sprite.material.dispose();
        this.fireworkParticles.splice(i, 1);
      } else {
        const drag = Math.exp(-1.15 * dt);
        f.vx *= drag;
        f.vz *= drag;
        f.vy = f.vy * drag - 1.45 * dt;
        f.sprite.position.x += f.vx * dt;
        f.sprite.position.y += f.vy * dt;
        f.sprite.position.z += f.vz * dt;
        const fade = Math.max(0, 1 - f.life / f.maxLife);
        f.sprite.material.opacity = fade * fade;
        const s = f.baseScale * (0.45 + fade * 0.65);
        f.sprite.scale.set(s, s, 1);
      }
    }

    // Smooth camera follow with exponential damping & indoor wall clamp
    const dist =
      this.zone === 'village'
        ? THREE.MathUtils.lerp(7.5, 17.5, this.camZoom)
        : THREE.MathUtils.lerp(4.0, 6.2, this.camZoom);
    const height =
      this.zone === 'village'
        ? THREE.MathUtils.lerp(3.4, 7.6, this.camZoom)
        : THREE.MathUtils.lerp(2.7, 3.9, this.camZoom);

    _camGoal.set(
      this.playerX + Math.sin(this.camYawOffset) * dist,
      height,
      this.playerZ + Math.cos(this.camYawOffset) * dist,
    );
    if (this.zone === 'museum') {
      _camGoal.x = Math.max(-9.6, Math.min(9.6, _camGoal.x));
      _camGoal.z = Math.max(-5.8, Math.min(9.2, _camGoal.z));
    }
    _lookGoal.set(
      this.playerX,
      this.zone === 'village' ? 2.85 : 2.35,
      this.zone === 'village' ? this.playerZ - 1.2 : this.playerZ - 2.4,
    );

    const camDamp = 1 - Math.exp(-6.5 * dt);
    this.camera.position.lerp(_camGoal, camDamp);
    this.camera.lookAt(_lookGoal);

    this.renderer.render(this.scene, this.camera);

    if (this.elapsed - this.lastHudEmit > 0.16) {
      this.emitHud(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private emitHud(force: boolean): void {
    if (!force && this.elapsed - this.lastHudEmit < 0.12) return;
    this.lastHudEmit = this.elapsed;
    const distToMuseum = distanceXZ(this.playerX, this.playerZ, MUSEUM_DOOR_POS.x, MUSEUM_DOOR_POS.z);
    this.callbacks.onHudUpdate({
      zone: this.zone,
      speedMode: this.speedMode,
      distanceToMuseum: distToMuseum,
      nearMuseumDoor: this.zone === 'village' && distToMuseum <= MUSEUM_DOOR_TRIGGER_RADIUS,
      activeFrameId: this.activeFrameId,
      visitedFrameIds: Array.from(this.visitedFrames),
      santaActive: this.santaProgress >= 0,
      hugCount: this.hugCount,
      musicPlaying: this.musicPlaying,
      headingToMuseumDeg: headingAngleDeg(this.playerX, this.playerZ, MUSEUM_DOOR_POS.x, MUSEUM_DOOR_POS.z),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    dom.removeEventListener('wheel', this.handleWheel);

    this.pmremGenerator.dispose();
    this.envRT.dispose();
    this.heartTex.dispose();
    this.glowTextures.forEach((t) => t.dispose());
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
