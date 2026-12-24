import * as THREE from 'three';
import type { MemoryFrame } from '../types/wonderland';
import { getMuseumFramePlacement } from '../utils/wonderlandLogic';
import {
  createCaptionPlaqueTexture,
  createContactShadowTexture,
  createCrimsonWallpaperTexture,
  createGlowSpriteTexture,
  createNameTagTexture,
  createSignBannerTexture,
  createWoodParquetTexture,
} from './textures';

export interface CoupleRig {
  root: THREE.Group;
  herGroup: THREE.Group;
  hisGroup: THREE.Group;
  herLeftLeg: THREE.Mesh;
  herRightLeg: THREE.Mesh;
  hisLeftLeg: THREE.Mesh;
  hisRightLeg: THREE.Mesh;
  herOuterArm: THREE.Mesh;
  hisOuterArm: THREE.Mesh;
  herLabel: THREE.Sprite;
  hisLabel: THREE.Sprite;
  updateLabels: (herName: string, hisName: string) => void;
}

export interface MuseumFrameHandle {
  memoryId: string;
  slotIndex: number;
  photoMesh: THREE.Mesh;
  photoMat: THREE.MeshStandardMaterial;
  plaqueMat: THREE.MeshBasicMaterial;
  glowLight: THREE.Mesh;
  hitMesh: THREE.Mesh;
  standX: number;
  standZ: number;
}

function createStarShape(outerR = 0.72, innerR = 0.3, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildPerson(opts: {
  isHer: boolean;
  coatColor: number;
  pantsColor: number;
  scarfColor: number;
  hairColor: number;
  beanieColor: number;
  bootColor: number;
}): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  outerArm: THREE.Mesh;
} {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4cfb4, roughness: 0.72, metalness: 0.0 });
  const coatMat = new THREE.MeshStandardMaterial({ color: opts.coatColor, roughness: 0.85, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.9, metalness: 0.0 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: opts.scarfColor, roughness: 0.95, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.65, metalness: 0.08 });
  const beanieMat = new THREE.MeshStandardMaterial({ color: opts.beanieColor, roughness: 0.9, metalness: 0.0 });
  const bootMat = new THREE.MeshStandardMaterial({ color: opts.bootColor, roughness: 0.55, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.95, metalness: 0.0 });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xe6919c, roughness: 0.8, metalness: 0.0 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.25, metalness: 0.1 });

  // Legs + boots pivoted at hip
  const legGeo = new THREE.CapsuleGeometry(0.085, 0.34, 6, 10);
  const bootGeo = new THREE.BoxGeometry(0.17, 0.13, 0.24);

  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.11, 0.42, 0);
  leftLeg.castShadow = true;
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(0, -0.25, 0.03);
  leftLeg.add(leftBoot);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.11, 0.42, 0);
  rightLeg.castShadow = true;
  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(0, -0.25, 0.03);
  rightLeg.add(rightBoot);
  group.add(rightLeg);

  // Coat / Torso (flared slightly for her)
  const torsoGeo = opts.isHer
    ? new THREE.CylinderGeometry(0.21, 0.34, 0.72, 16)
    : new THREE.CylinderGeometry(0.25, 0.26, 0.68, 16);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.set(0, 0.88, 0);
  torso.castShadow = true;
  group.add(torso);

  // Cozy hem fur trim
  const hem = new THREE.Mesh(
    new THREE.TorusGeometry(opts.isHer ? 0.33 : 0.25, 0.045, 8, 18),
    trimMat,
  );
  hem.rotation.x = Math.PI / 2;
  hem.position.set(0, 0.54, 0);
  group.add(hem);

  // Scarf wrap & trailing tail
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.075, 10, 18), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 1.24, 0);
  group.add(scarfRing);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.38, 0.05), scarfMat);
  scarfTail.position.set(opts.isHer ? -0.1 : 0.1, 1.07, 0.21);
  scarfTail.rotation.z = opts.isHer ? 0.15 : -0.15;
  group.add(scarfTail);

  // Arms (inner arm reaches to hold hands; outer arm swings)
  const armGeo = new THREE.CapsuleGeometry(0.068, 0.36, 6, 10);
  const innerDir = opts.isHer ? 1 : -1;
  const innerArm = new THREE.Mesh(armGeo, coatMat);
  innerArm.position.set(innerDir * 0.28, 0.99, 0.03);
  innerArm.rotation.z = innerDir * 0.42;
  const innerMitten = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), trimMat);
  innerMitten.position.set(0, -0.24, 0);
  innerArm.add(innerMitten);
  group.add(innerArm);

  const outerArm = new THREE.Mesh(armGeo, coatMat);
  outerArm.position.set(-innerDir * 0.29, 0.98, 0);
  outerArm.rotation.z = -innerDir * 0.16;
  const outerMitten = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), trimMat);
  outerMitten.position.set(0, -0.24, 0);
  outerArm.add(outerMitten);
  group.add(outerArm);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 18, 16), skinMat);
  head.position.set(0, 1.52, 0);
  head.castShadow = true;
  group.add(head);

  // Eyes & rosy cheeks (facing -Z into the world)
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(ex, 0.02, -0.228);
    head.add(eye);
  });
  [-0.145, 0.145].forEach((bx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), blushMat);
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(bx, -0.045, -0.215);
    head.add(cheek);
  });

  // Hair sculpted differently for Sara vs Partner
  if (opts.isHer) {
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 0.62, 14), hairMat);
    hairBack.position.set(0, 1.31, 0.12);
    group.add(hairBack);

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCap.position.set(0, 1.53, 0.02);
    group.add(hairCap);
  } else {
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.268, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairTop.position.set(0, 1.54, 0.02);
    group.add(hairTop);
  }

  // Knit beanie with white pom-pom
  const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.265, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), beanieMat);
  beanie.position.set(0, 1.58, 0.01);
  group.add(beanie);

  const beanieBand = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.042, 8, 18), trimMat);
  beanieBand.rotation.x = Math.PI / 2;
  beanieBand.position.set(0, 1.60, 0.01);
  group.add(beanieBand);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), trimMat);
  pom.position.set(0, 1.87, 0.04);
  group.add(pom);

  return { group, leftLeg, rightLeg, outerArm };
}

export function buildCoupleRig(herName: string, hisName: string): CoupleRig {
  const root = new THREE.Group();
  const shadowTex = createContactShadowTexture();

  const her = buildPerson({
    isHer: true,
    coatColor: 0xc24864, // cozy berry rose coat
    pantsColor: 0x26354d,
    scarfColor: 0xf4e3cf,
    hairColor: 0x5c3422,
    beanieColor: 0xd98aa0,
    bootColor: 0x593a28,
  });
  her.group.position.set(-0.42, 0, 0);
  root.add(her.group);

  const him = buildPerson({
    isHer: false,
    coatColor: 0x223859, // warm midnight navy pea coat
    pantsColor: 0x1c212c,
    scarfColor: 0xb83b48,
    hairColor: 0x241914,
    beanieColor: 0x354e6e,
    bootColor: 0x3a2a20,
  });
  him.group.position.set(0.42, 0, 0);
  root.add(him.group);

  // Shared grounding contact shadow beneath the couple
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(1.18, 24),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  const makeLabel = (name: string, accent: string, x: number): THREE.Sprite => {
    const tex = createNameTagTexture(name, accent);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, 2.28, 0);
    sp.scale.set(1.25, 0.35, 1);
    sp.renderOrder = 10;
    return sp;
  };

  const herLabel = makeLabel(herName, '#ff9ab5', -0.42);
  const hisLabel = makeLabel(hisName, '#98c4ff', 0.42);
  root.add(herLabel, hisLabel);

  return {
    root,
    herGroup: her.group,
    hisGroup: him.group,
    herLeftLeg: her.leftLeg,
    herRightLeg: her.rightLeg,
    hisLeftLeg: him.leftLeg,
    hisRightLeg: him.rightLeg,
    herOuterArm: her.outerArm,
    hisOuterArm: him.outerArm,
    herLabel,
    hisLabel,
    updateLabels: (newHer: string, newHis: string) => {
      const oldH = herLabel.material.map;
      herLabel.material.map = createNameTagTexture(newHer || 'Sara', '#ff9ab5');
      herLabel.material.needsUpdate = true;
      oldH?.dispose();

      const oldM = hisLabel.material.map;
      hisLabel.material.map = createNameTagTexture(newHis || 'Me', '#98c4ff');
      hisLabel.material.needsUpdate = true;
      oldM?.dispose();
    },
  };
}

export function buildGrandChristmasTree(): {
  group: THREE.Group;
  star: THREE.Mesh;
  bulbMaterials: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();

  // Plaza stone plinth around tree
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.9, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: 0xd9e1ec, roughness: 0.88, metalness: 0.02 }),
  );
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  group.add(plinth);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.56, 1.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x4b2f1f, roughness: 0.92 }),
  );
  trunk.position.y = 0.8;
  group.add(trunk);

  // 6 lush layered evergreen tiers with snow accents
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1e5638, roughness: 0.84, metalness: 0.02 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf0f5fb, roughness: 0.92, metalness: 0.0 });
  const tiers = [
    { y: 2.0, r: 2.35, h: 2.1 },
    { y: 3.15, r: 1.98, h: 1.95 },
    { y: 4.25, r: 1.62, h: 1.8 },
    { y: 5.25, r: 1.28, h: 1.6 },
    { y: 6.15, r: 0.94, h: 1.4 },
    { y: 6.95, r: 0.62, h: 1.15 },
  ];
  tiers.forEach((t, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14), foliageMat);
    cone.position.y = t.y;
    cone.rotation.y = idx * 0.45;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    const snowTrim = new THREE.Mesh(new THREE.TorusGeometry(t.r * 0.84, 0.09, 6, 14), snowCapMat);
    snowTrim.rotation.x = Math.PI / 2;
    snowTrim.position.y = t.y - t.h * 0.34;
    group.add(snowTrim);
  });

  // Glowing golden ornaments & burgundy baubles
  const ornamentColors = [0xe8b94f, 0xb82e47, 0xffd79e, 0xe05a70];
  const bulbMaterials: THREE.MeshStandardMaterial[] = ornamentColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 1.2,
        roughness: 0.2,
        metalness: 0.7,
      }),
  );

  const orbGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const totalOrbs = 44;
  for (let i = 0; i < totalOrbs; i++) {
    const t = i / totalOrbs;
    const angle = t * Math.PI * 10;
    const y = 1.4 + t * 5.6;
    const radius = (2.15 * (1 - t * 0.76)) + 0.08;
    const orb = new THREE.Mesh(orbGeo, bulbMaterials[i % bulbMaterials.length]);
    orb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    group.add(orb);
  }

  // Wrapped gifts sitting around the tree plinth
  const giftSpecs = [
    { x: -1.5, z: 1.4, w: 0.68, h: 0.52, d: 0.68, color: 0xb32e44, ribbon: 0xf2c96c },
    { x: -0.7, z: 1.85, w: 0.52, h: 0.42, d: 0.52, color: 0x265445, ribbon: 0xf4e3cf },
    { x: 0.9, z: 1.75, w: 0.76, h: 0.48, d: 0.58, color: 0xd9a84c, ribbon: 0x7d1f32 },
    { x: 1.65, z: 1.05, w: 0.56, h: 0.62, d: 0.56, color: 0x3b4d78, ribbon: 0xf5d484 },
    { x: -1.75, z: -0.8, w: 0.64, h: 0.46, d: 0.64, color: 0xe6d3b5, ribbon: 0x9c283e },
    { x: 1.5, z: -1.1, w: 0.58, h: 0.5, d: 0.58, color: 0x8f2d4b, ribbon: 0xffe4ad },
  ];
  giftSpecs.forEach((g, idx) => {
    const gift = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(g.w, g.h, g.d),
      new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.65 }),
    );
    box.position.y = g.h / 2;
    box.castShadow = true;
    const ribMat = new THREE.MeshStandardMaterial({ color: g.ribbon, roughness: 0.3, metalness: 0.4 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.03, g.h + 0.02, 0.08), ribMat);
    r1.position.y = g.h / 2;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, g.h + 0.02, g.d + 0.03), ribMat);
    r2.position.y = g.h / 2;
    gift.add(box, r1, r2);
    gift.position.set(g.x, 0.24, g.z);
    gift.rotation.y = idx * 0.55;
    group.add(gift);
  });

  // Glowing extruded golden topper star
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.68, 0.28, 5), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  starGeo.center();
  const star = new THREE.Mesh(
    starGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffe28a,
      emissive: 0xffc84a,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.8,
    }),
  );
  star.position.y = 7.92;
  group.add(star);

  // Soft halo glow sprite behind star
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#ffd56b'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.set(0, 7.92, 0);
  halo.scale.set(3.2, 3.2, 1);
  group.add(halo);

  return { group, star, bulbMaterials };
}

export function buildCozyCottage(opts: {
  wallColor: number;
  roofColor: number;
  trimColor?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const trimCol = opts.trimColor ?? 0x5c3c28;
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7382, roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({ color: opts.wallColor, roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: opts.roofColor, roughness: 0.75 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f6fc, roughness: 0.92 });
  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0xffdc9a,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Stone base foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 3.8), stoneMat);
  base.position.y = 0.25;
  base.receiveShadow = true;
  g.add(base);

  // Main house body
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.7, 3.5), wallMat);
  body.position.y = 1.85;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner timber posts
  [[-2.05, -1.75], [2.05, -1.75], [-2.05, 1.75], [2.05, 1.75]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 0.24), trimMat);
    post.position.set(px, 1.85, pz);
    g.add(post);
  });

  // Cozy pitched gable roof with snug snow blanket on both slopes
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.2, 4.15), roofMat);
  roofLeft.position.set(-1.12, 3.88, 0);
  roofLeft.rotation.z = 0.62;
  roofLeft.castShadow = true;
  g.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.2, 4.15), roofMat);
  roofRight.position.set(1.12, 3.88, 0);
  roofRight.rotation.z = -0.62;
  roofRight.castShadow = true;
  g.add(roofRight);

  const snowLeft = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.14, 4.22), snowMat);
  snowLeft.position.set(-1.12, 4.02, 0);
  snowLeft.rotation.z = 0.62;
  g.add(snowLeft);

  const snowRight = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.14, 4.22), snowMat);
  snowRight.position.set(1.12, 4.02, 0);
  snowRight.rotation.z = -0.62;
  g.add(snowRight);

  // Gable triangle wall fillers front & back
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.05, 0);
  gableShape.lineTo(2.05, 0);
  gableShape.lineTo(0, 1.48);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 3.48, bevelEnabled: false });
  gableGeo.translate(0, 0, -1.74);
  const gableFill = new THREE.Mesh(gableGeo, wallMat);
  gableFill.position.y = 3.18;
  g.add(gableFill);

  // Roof ridge snow roll
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.24, 10), snowMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 4.78, 0);
  g.add(ridge);

  // Cozy brick chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.65, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x7b3a36, roughness: 0.9 }),
  );
  chimney.position.set(1.1, 4.4, -0.5);
  g.add(chimney);

  const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.74), snowMat);
  chimneySnow.position.set(1.1, 5.25, -0.5);
  g.add(chimneySnow);

  // Front doorway & wreath
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.62, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x6b2630, roughness: 0.65 }),
  );
  door.position.set(0, 1.31, 1.76);
  g.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.065, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x245e3c, roughness: 0.8 }),
  );
  wreath.position.set(0, 1.62, 1.85);
  g.add(wreath);

  // Warm glowing windows
  [
    [-1.2, 1.9, 1.77],
    [1.2, 1.9, 1.77],
  ].forEach(([wx, wy, wz]) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.86, 0.08), windowGlow);
    win.position.set(wx, wy, wz);
    g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.14), trimMat);
    frame.position.set(wx, wy - 0.45, wz + 0.03);
    g.add(frame);
  });

  // Fairy lights tucked along eave
  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf8c });
  for (let x = -2.1; x <= 2.1; x += 0.6) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, 3.16, 1.95);
    g.add(bulb);
  }

  return g;
}

export function buildFerrisWheel(): { group: THREE.Group; wheel: THREE.Group } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd9e1ec, roughness: 0.35, metalness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b85c,
    emissive: 0xb87e28,
    emissiveIntensity: 0.5,
    roughness: 0.25,
    metalness: 0.8,
  });

  // Base platform
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.5, 0.38, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b4863, roughness: 0.78 }),
  );
  base.position.y = 0.19;
  group.add(base);

  // A-frame legs
  [-1.25, 1.25].forEach((zOff) => {
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 8.2, 8), steelMat);
      leg.position.set(side * 1.9, 3.85, zOff);
      leg.rotation.z = side * 0.38;
      group.add(leg);
    });
  });

  const wheel = new THREE.Group();
  wheel.position.set(0, 7.2, 0);

  [-0.7, 0.7].forEach((zOff) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.14, 10, 32), goldMat);
    rim.position.z = zOff;
    wheel.add(rim);
  });

  const gondolaColors = [0xc9425d, 0xf2b94e, 0x3f88b5, 0x3b8a64];
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 10.2, 6), steelMat);
    spoke.rotation.z = angle;
    wheel.add(spoke);

    const gx = Math.cos(angle) * 5.1;
    const gy = Math.sin(angle) * 5.1;
    const cab = new THREE.Group();
    cab.position.set(gx, gy, 0);

    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.78, 1.15),
      new THREE.MeshStandardMaterial({ color: gondolaColors[i % gondolaColors.length], roughness: 0.45 }),
    );
    const windowGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.79, 0.32, 0.75),
      new THREE.MeshBasicMaterial({ color: 0xffe4a1 }),
    );
    windowGlow.position.y = 0.06;
    cab.add(pod, windowGlow);
    wheel.add(cab);

    // Warm rim light bulb
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd578 : 0xff97b2 }),
    );
    bulb.position.set(Math.cos(angle) * 5.15, Math.sin(angle) * 5.15, 0.86);
    wheel.add(bulb);
  }

  group.add(wheel);
  return { group, wheel };
}

export function buildMiniTrain(): { group: THREE.Group; trackRadius: number } {
  const trackRadius = 4.9;
  const group = new THREE.Group();

  // Engine
  const loco = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xa62639, roughness: 0.42, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x202735, roughness: 0.55, metalness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2b653, roughness: 0.25, metalness: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.25, 1.55), darkMat);
  chassis.position.y = 0.24;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 12), redMat);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.56, 0.22);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.65, 0.58), redMat);
  cab.position.set(0, 0.68, -0.44);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.36, 10), brassMat);
  stack.position.set(0, 0.92, 0.5);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe49c }),
  );
  lamp.position.set(0, 0.56, 0.72);
  loco.add(chassis, boiler, cab, stack, lamp);

  // Place along track circle
  const placeOnCircle = (obj: THREE.Group, angle: number) => {
    obj.position.set(Math.cos(angle) * trackRadius, 0, Math.sin(angle) * trackRadius);
    obj.rotation.y = -angle;
  };
  placeOnCircle(loco, 0);
  group.add(loco);

  // Two cozy glowing passenger cars
  for (let i = 1; i <= 2; i++) {
    const car = new THREE.Group();
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.6, 1.15),
      new THREE.MeshStandardMaterial({ color: i === 1 ? 0x265943 : 0xa62639, roughness: 0.5 }),
    );
    carBody.position.y = 0.48;
    const carWin = new THREE.Mesh(
      new THREE.BoxGeometry(0.71, 0.22, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xffdf99 }),
    );
    carWin.position.y = 0.54;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.1, 1.24), brassMat);
    roof.position.y = 0.81;
    car.add(carBody, carWin, roof);
    placeOnCircle(car, -i * 0.31);
    group.add(car);
  }

  return { group, trackRadius };
}

export function buildStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e2533, roughness: 0.45, metalness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.35, 10), ironMat);
  base.position.y = 0.175;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.1, 10), ironMat);
  post.position.y = 1.75;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 8), ironMat);
  cap.position.y = 3.55;
  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.38, 0.26),
    new THREE.MeshStandardMaterial({
      color: 0xffdf99,
      emissive: 0xffc15c,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    }),
  );
  lantern.position.y = 3.28;
  g.add(base, post, lantern, cap);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#ffca68'),
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.position.y = 3.28;
  glow.scale.set(1.15, 1.15, 1);
  g.add(glow);

  return g;
}

export function buildMuseumExterior(): {
  group: THREE.Group;
  beaconRing: THREE.Mesh;
} {
  const group = new THREE.Group();

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd5, roughness: 0.72, metalness: 0.05 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x6e1b2d, roughness: 0.68, metalness: 0.05 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b252, roughness: 0.28, metalness: 0.82 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f6fc, roughness: 0.92 });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4aa,
    emissive: 0xffae42,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  // Elevated grand steps
  const steps = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.42, 7.6), marbleMat);
  steps.position.y = 0.21;
  steps.receiveShadow = true;
  group.add(steps);

  // Main pavilion walls
  const hall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.2, 6.4), crimsonMat);
  hall.position.set(0, 3.0, -0.3);
  hall.castShadow = true;
  group.add(hall);

  // Classical portico pillars
  [-3.2, -1.65, 1.65, 3.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.9, 14), marbleMat);
    col.position.set(px, 2.85, 3.05);
    col.castShadow = true;
    group.add(col);
  });

  // Golden cornice & snow-dusted dome roof
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.45, 7.2), goldMat);
  cornice.position.set(0, 5.65, -0.1);
  group.add(cornice);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.5, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    snowMat,
  );
  dome.scale.set(1.22, 0.72, 0.85);
  dome.position.set(0, 5.8, -0.3);
  group.add(dome);

  // Warm glowing doorway invitation
  const doorway = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.1, 0.2), doorGlowMat);
  doorway.position.set(0, 1.97, 2.94);
  group.add(doorway);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.28, 0.32), goldMat);
  doorFrame.position.set(0, 3.6, 2.98);
  group.add(doorFrame);

  // Illuminated "Museum of Us" sign board raised clearly above the doorway
  const signTex = createSignBannerTexture('Museum of Us');
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.25),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  signMesh.position.set(0, 5.15, 3.35);
  group.add(signMesh);

  // Glowing golden circle beacon placed in front of the entrance at world z = -13.5 (local z = 6.0)
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.52, 40),
    new THREE.MeshBasicMaterial({
      color: 0xffd770,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.set(0, 0.06, 6.0);
  group.add(beaconRing);

  const innerBeacon = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 36),
    new THREE.MeshBasicMaterial({
      color: 0xffc65c,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  innerBeacon.rotation.x = -Math.PI / 2;
  innerBeacon.position.set(0, 0.05, 6.0);
  group.add(innerBeacon);

  return { group, beaconRing };
}

export function buildMuseumInterior(
  memories: MemoryFrame[],
  maxAnisotropy: number,
  textureLoader: THREE.TextureLoader,
): {
  group: THREE.Group;
  frameHandles: MuseumFrameHandle[];
  hitMeshes: THREE.Mesh[];
  ceilingStars: THREE.Mesh[];
} {
  const group = new THREE.Group();

  const wallTex = createCrimsonWallpaperTexture(maxAnisotropy);
  const floorTex = createWoodParquetTexture(maxAnisotropy);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.04,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b1820, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb156, roughness: 0.26, metalness: 0.84 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x8d1b33, roughness: 0.9 });

  // Warm walnut parquet floor extended south so camera stays comfortably inside
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 1.6;
  floor.receiveShadow = true;
  group.add(floor);

  // Plush crimson velvet carpet runner down the center
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 16.4), velvetMat);
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.025, 1.1);
  runner.receiveShadow = true;
  group.add(runner);

  // Four enclosing walls (south wall pushed back to z=10.6 so follow camera never clips outside)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(22.2, 6.2, 0.35), wallMat);
  backWall.position.set(0, 3.1, -7.4);
  group.add(backWall);

  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 18.4), wallMat);
  westWall.position.set(-11.1, 3.1, 1.6);
  group.add(westWall);

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 18.4), wallMat);
  eastWall.position.set(11.1, 3.1, 1.6);
  group.add(eastWall);

  const southWall = new THREE.Mesh(new THREE.BoxGeometry(22.2, 6.2, 0.35), wallMat);
  southWall.position.set(0, 3.1, 10.6);
  group.add(southWall);

  // Dark mahogany ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(23, 19.2),
    new THREE.MeshStandardMaterial({ color: 0x2a1019, roughness: 0.9 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 6.15, 1.6);
  group.add(ceiling);

  // Wainscoting baseboard trim
  const baseboardN = new THREE.Mesh(new THREE.BoxGeometry(22, 0.65, 0.45), trimMat);
  baseboardN.position.set(0, 0.325, -7.22);
  group.add(baseboardN);

  // Wing Banners: "Sara's Gallery" (West) & "Our Moments" (East)
  const saraBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.88),
    new THREE.MeshBasicMaterial({ map: createSignBannerTexture("Sara's Gallery") }),
  );
  saraBanner.position.set(-10.8, 5.15, 0);
  saraBanner.rotation.y = Math.PI / 2;
  group.add(saraBanner);

  const usBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.88),
    new THREE.MeshBasicMaterial({ map: createSignBannerTexture('Our Moments') }),
  );
  usBanner.position.set(10.8, 5.15, 0);
  usBanner.rotation.y = -Math.PI / 2;
  group.add(usBanner);

  // Exit Archway decoration on South Wall
  const exitBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.78),
    new THREE.MeshBasicMaterial({ map: createSignBannerTexture('To Snowy Village') }),
  );
  exitBanner.position.set(0, 4.35, 10.38);
  exitBanner.rotation.y = Math.PI;
  group.add(exitBanner);

  // Brass stanchions & crimson velvet rope barrier along West, North, East walls
  const addStanchion = (x: number, z: number) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.92, 8), goldMat);
    pole.position.set(x, 0.46, z);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), goldMat);
    knob.position.set(x, 0.96, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.06, 12), goldMat);
    base.position.set(x, 0.03, z);
    group.add(pole, knob, base);
  };
  const addRope = (a: THREE.Vector3, b: THREE.Vector3) => {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mid.y -= 0.18;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 6, false), velvetMat);
    group.add(tube);
  };

  const ropeNorth = [-9.3, -4.6, 0, 4.6, 9.3].map((rx) => new THREE.Vector3(rx, 0.85, -5.6));
  ropeNorth.forEach((p, i) => {
    addStanchion(p.x, p.z);
    if (i > 0) addRope(ropeNorth[i - 1], p);
  });

  // Hanging golden 3D stars from ceiling
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.32, 0.13, 5), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  starGeo.center();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffc44d,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.8,
  });
  const ceilingStars: THREE.Mesh[] = [];
  [
    [-6.5, 4.9, -2.5],
    [-2.5, 5.2, 0.8],
    [2.5, 5.0, -1.5],
    [6.5, 4.8, 1.4],
    [0, 5.2, 3.2],
  ].forEach(([sx, sy, sz]) => {
    const s = new THREE.Mesh(starGeo, starMat);
    s.position.set(sx, sy, sz);
    group.add(s);
    ceilingStars.push(s);
  });

  // Cozy festive garland & string lights along the top cornice
  const bulbColors = [0xffdf8c, 0xff8ea6, 0x8be2b4, 0xffe8a3];
  for (let x = -10; x <= 10; x += 1.4) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: bulbColors[Math.abs(Math.round(x)) % bulbColors.length] }),
    );
    bulb.position.set(x, 5.65, -7.1);
    group.add(bulb);
  }

  // 10 Gilded Gold-Framed Memory Portraits (6 Sara Solo + 4 Us Together)
  const frameHandles: MuseumFrameHandle[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  memories.forEach((mem) => {
    const place = getMuseumFramePlacement(mem.slotIndex);
    const frameGroup = new THREE.Group();
    frameGroup.position.set(place.x, place.y, place.z);
    frameGroup.rotation.y = place.rotY;

    // Ornate double-step gold frame
    const outer = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.22, 0.16), goldMat);
    frameGroup.add(outer);

    const backing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.44, 1.82),
      new THREE.MeshStandardMaterial({ color: 0x24161a, roughness: 0.9 }),
    );
    backing.position.z = 0.085;
    frameGroup.add(backing);

    const photoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.0,
    });
    const tex = textureLoader.load(mem.imageUrl, (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = maxAnisotropy;
      photoMat.map = loaded;
      photoMat.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    photoMat.map = tex;

    const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.78), photoMat);
    photoMesh.position.z = 0.095;
    photoMesh.userData = { memoryId: mem.id };
    frameGroup.add(photoMesh);
    hitMeshes.push(photoMesh);

    // Brass gallery picture lamp above frame
    const lampBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.18), goldMat);
    lampBar.position.set(0, 1.24, 0.24);
    frameGroup.add(lampBar);

    const glowLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: mem.category === 'sara' ? 0xffa8bf : 0xffe08a }),
    );
    glowLight.position.set(0, 1.2, 0.28);
    frameGroup.add(glowLight);

    // Caption plaque beneath frame
    const plaqueMat = new THREE.MeshBasicMaterial({
      map: createCaptionPlaqueTexture(mem.title, mem.dateLabel),
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), plaqueMat);
    plaque.position.set(0, -1.42, 0.06);
    frameGroup.add(plaque);

    group.add(frameGroup);
    frameHandles.push({
      memoryId: mem.id,
      slotIndex: mem.slotIndex,
      photoMesh,
      photoMat,
      plaqueMat,
      glowLight,
      hitMesh: photoMesh,
      standX: place.standX,
      standZ: place.standZ,
    });
  });

  return { group, frameHandles, hitMeshes, ceilingStars };
}

export function buildSantaSleigh(): THREE.Group {
  const g = new THREE.Group();
  const sleighMat = new THREE.MeshStandardMaterial({
    color: 0xd9263e,
    emissive: 0x701020,
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd66b,
    emissive: 0xc98a22,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.85,
  });
  const brownMat = new THREE.MeshStandardMaterial({
    color: 0xa46c42,
    emissive: 0x3b2210,
    emissiveIntensity: 0.45,
    roughness: 0.75,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf2,
    emissive: 0x544b3e,
    emissiveIntensity: 0.35,
    roughness: 0.85,
  });

  // Sleigh body & brass runners
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.95, 2.55), sleighMat);
  body.position.y = 0.68;
  g.add(body);

  // Curved gilded runners
  [-0.78, 0.78].forEach((rx) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.25), goldMat);
    runner.position.set(rx, 0.08, 0.18);
    g.add(runner);
  });

  // Gift sack in back
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x2f8556, emissive: 0x0e3b22, emissiveIntensity: 0.5, roughness: 0.8 }),
  );
  sack.position.set(0, 1.25, -0.62);
  g.add(sack);

  // Bright golden sleigh lantern
  const sleighLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffeaa1 }),
  );
  sleighLamp.position.set(0, 1.35, 1.25);
  g.add(sleighLamp);

  // Santa figure
  const santaTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.88, 12), sleighMat);
  santaTorso.position.set(0, 1.38, 0.45);
  const santaHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf6d0b4, emissive: 0x3b2416, emissiveIntensity: 0.35, roughness: 0.7 }),
  );
  santaHead.position.set(0, 1.98, 0.45);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), whiteMat);
  beard.position.set(0, 1.85, 0.62);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 10), sleighMat);
  hat.position.set(0, 2.34, 0.38);
  hat.rotation.x = -0.25;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), whiteMat);
  pom.position.set(0, 2.58, 0.28);
  g.add(santaTorso, santaHead, beard, hat, pom);

  // Golden harness reins linking sleigh to reindeer
  [-0.58, 0.58].forEach((hx) => {
    const rein = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 4.4), goldMat);
    rein.position.set(hx, 0.95, 3.25);
    g.add(rein);
  });

  // Two pairs of leaping reindeer ahead of sleigh
  const addReindeer = (x: number, z: number, isLead: boolean) => {
    const r = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 1.18), brownMat);
    torso.position.y = 0.78;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.54), brownMat);
    head.position.set(0, 1.2, 0.62);
    const antlerL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.48, 6), goldMat);
    antlerL.position.set(-0.2, 1.48, 0.5);
    antlerL.rotation.z = 0.45;
    const antlerR = antlerL.clone();
    antlerR.position.x = 0.2;
    antlerR.rotation.z = -0.45;
    r.add(torso, head, antlerL, antlerR);

    if (isLead) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff3b5c }),
      );
      nose.position.set(0, 1.2, 0.95);
      r.add(nose);

      const noseGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowSpriteTexture('#ff4d6d'),
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      noseGlow.position.set(0, 1.2, 0.98);
      noseGlow.scale.set(1.6, 1.6, 1);
      r.add(noseGlow);
    }
    r.position.set(x, 0, z);
    g.add(r);
  };

  addReindeer(-0.68, 3.4, false);
  addReindeer(0.68, 3.4, false);
  addReindeer(-0.68, 5.4, true);
  addReindeer(0.68, 5.4, false);

  // Soft warm magical aura under sleigh & reindeer
  const trailGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#ffd97d'),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  trailGlow.position.set(0, 0.9, 1.2);
  trailGlow.scale.set(6.2, 2.4, 1);
  g.add(trailGlow);

  g.scale.setScalar(0.78);
  return g;
}

export function buildSnowyForestRing(): THREE.Group {
  const group = new THREE.Group();
  const count = 48;

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.0, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1f, roughness: 0.94 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);

  const lowerGeo = new THREE.ConeGeometry(1.7, 3.2, 10);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x22523d, roughness: 0.86 });
  const lowers = new THREE.InstancedMesh(lowerGeo, foliageMat, count);

  const upperGeo = new THREE.ConeGeometry(1.25, 2.5, 10);
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effa, roughness: 0.92 });
  const uppers = new THREE.InstancedMesh(upperGeo, snowMat, count);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.sin(i * 3.1) * 0.08);
    const radius = 31 + (i % 4) * 3.8 + Math.sin(i * 1.7) * 2.2;
    const scale = 0.82 + (i % 5) * 0.14;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    dummy.position.set(x, scale * 1.0, z);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.y = i * 1.2;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, scale * 3.0, z);
    dummy.updateMatrix();
    lowers.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.41 + (i % 3) * 0.02, 0.36, 0.22 + (i % 4) * 0.03);
    lowers.setColorAt(i, color);

    dummy.position.set(x, scale * 4.55, z);
    dummy.scale.set(scale * 0.92, scale * 0.68, scale * 0.92);
    dummy.updateMatrix();
    uppers.setMatrixAt(i, dummy.matrix);
  }

  trunks.computeBoundingSphere();
  lowers.computeBoundingSphere();
  uppers.computeBoundingSphere();
  if (lowers.instanceColor) lowers.instanceColor.needsUpdate = true;

  group.add(trunks, lowers, uppers);
  return group;
}
