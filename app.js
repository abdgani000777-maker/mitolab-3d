import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('sceneCanvas');
const viewport = document.querySelector('.viewport-panel');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xedf3f8, 0.018);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(10, 6.2, 15);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 4));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 7;
controls.maxDistance = 32;
controls.target.set(0, 0, 0);
controls.autoRotate = false;
controls.autoRotateSpeed = 0.35;

scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c7d8, 1.35));
const keyLight = new THREE.DirectionalLight(0xd9ebff, 2.2);
keyLight.position.set(7, 10, 9);
keyLight.castShadow = true;
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x7b63ff, 22, 30);
rimLight.position.set(-8, 1, -7);
scene.add(rimLight);
const cyanLight = new THREE.PointLight(0x45baff, 15, 25);
cyanLight.position.set(8, -3, 5);
scene.add(cyanLight);

const model = new THREE.Group();
model.rotation.z = -0.08;
scene.add(model);

const selectable = [];
const atpSynthases = [];
const complexGroups = [];
const protonObjects = [];
const electronObjects = [];
const atpObjects = [];

function setSelectable(mesh, key) {
  mesh.userData.infoKey = key;
  selectable.push(mesh);
  return mesh;
}

function makeEllipsoid(radius, scale, material, segments = 96) {
  const geometry = new THREE.SphereGeometry(radius, segments, segments / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i);
    const py = position.getY(i);
    const pz = position.getZ(i);
    const organic =
      1 +
      Math.sin(py * 4.2 + px * 1.4) * 0.012 +
      Math.cos(pz * 5.1 - py * 1.2) * 0.009 +
      Math.sin((px + pz) * 2.8) * 0.006;
    position.setXYZ(i, px * organic, py * organic, pz * organic);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.copy(scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Outer membrane
const outerMat = new THREE.MeshPhysicalMaterial({
  color: 0x6f67a9,
  transparent: true,
  opacity: 0.34,
  roughness: 0.22,
  metalness: 0.08,
  transmission: 0.28,
  clearcoat: 0.35,
  clearcoatRoughness: 0.25,
  side: THREE.DoubleSide,
  depthWrite: false
});
const outer = makeEllipsoid(1, new THREE.Vector3(7.4, 4.45, 4.15), outerMat);
outer.position.set(0, 0, 0);
setSelectable(outer, 'outer');
model.add(outer);


// Matrix, as a slightly smaller glowing volume
const matrixMat = new THREE.MeshPhysicalMaterial({
  color: 0x4a79a8,
  transparent: true,
  opacity: 0.28,
  roughness: 0.42,
  transmission: 0.16,
  clearcoat: 0.2,
  side: THREE.DoubleSide,
  depthWrite: false
});
const matrix = makeEllipsoid(1, new THREE.Vector3(6.95, 3.95, 3.68), matrixMat);
setSelectable(matrix, 'matrix');
model.add(matrix);

// Inner membrane and cristae
const innerMembraneMat = new THREE.MeshPhysicalMaterial({
  color: 0x5ba9d2,
  transparent: true,
  opacity: 0.46,
  roughness: 0.18,
  metalness: 0.16,
  transmission: 0.12,
  clearcoat: 0.32,
  side: THREE.DoubleSide,
  depthWrite: false
});
const innerMembrane = makeEllipsoid(1, new THREE.Vector3(6.72, 3.68, 3.42), innerMembraneMat);
setSelectable(innerMembrane, 'inner');
model.add(innerMembrane);

const innerLineMat = new THREE.MeshPhysicalMaterial({
  color: 0x78c6ed,
  emissive: 0x1d5272,
  emissiveIntensity: 0.12,
  transparent: true,
  opacity: 0.72,
  roughness: 0.24,
  metalness: 0.12,
  side: THREE.DoubleSide
});
function addCrista(x, angle, width = 1.05) {
  const points = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const y = Math.sin(t * Math.PI) * 2.65;
    const z = Math.sin(t * Math.PI * 2) * 0.22;
    points.push(new THREE.Vector3(
      x + Math.sin(t * Math.PI) * 0.34,
      y * Math.cos(angle),
      z
    ));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.065, 10, false), innerLineMat);
  tube.userData.infoKey = 'cristae';
  selectable.push(tube);
  model.add(tube);

  const foldPositions = [];
  const foldIndices = [];
  const rows = 18;
  const columns = 8;
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const cy = Math.sin(t * Math.PI) * 2.65;
    for (let c = 0; c <= columns; c++) {
      const u = c / columns;
      const xOffset = (u - 0.5) * width;
      const zOffset = Math.sin(t * Math.PI * 2) * 0.22 + (u - 0.5) * 0.12;
      foldPositions.push(x + xOffset + Math.sin(t * Math.PI) * 0.34, cy * Math.cos(angle), zOffset);
      if (r < rows && c < columns) {
        const a = r * (columns + 1) + c;
        foldIndices.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
      }
    }
  }
  const foldGeometry = new THREE.BufferGeometry();
  foldGeometry.setAttribute('position', new THREE.Float32BufferAttribute(foldPositions, 3));
  foldGeometry.setIndex(foldIndices);
  foldGeometry.computeVertexNormals();
  const fold = new THREE.Mesh(foldGeometry, innerLineMat);
  fold.userData.infoKey = 'cristae';
  selectable.push(fold);
  model.add(fold);
}
[-4.1, -2.1, 0.1, 2.2, 4.1].forEach((x, i) => addCrista(x, i % 2 ? -0.1 : 0.1, 0.8));

// Central mitochondrial DNA-like glow
const dnaCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.8,-0.8,0.2), new THREE.Vector3(-0.8,0.7,0.8),
  new THREE.Vector3(0.4,-0.6,1.1), new THREE.Vector3(1.5,0.8,0.4)
]);
const dna = new THREE.Mesh(new THREE.TubeGeometry(dnaCurve, 50, 0.035, 7, false), new THREE.MeshBasicMaterial({ color: 0x9c84ff }));
model.add(dna);

// Matrix granules add small dense structures instead of a visually empty matrix
const granuleGeometry = new THREE.SphereGeometry(0.055, 10, 8);
const granuleMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x91aee0,
  emissive: 0x354b78,
  emissiveIntensity: 0.12,
  roughness: 0.38
});
for (let i = 0; i < 90; i++) {
  const u = (i * 0.61803398875) % 1;
  const v = ((i * 0.754877666) % 1) * 2 - 1;
  const angle = u * Math.PI * 2;
  const radius = 0.92 * Math.sqrt(1 - v * v);
  const granule = new THREE.Mesh(granuleGeometry, granuleMaterial);
  granule.position.set(
    6.1 * radius * Math.cos(angle),
    3.2 * v,
    2.95 * radius * Math.sin(angle)
  );
  granule.scale.setScalar(0.75 + (i % 5) * 0.12);
  granule.userData.infoKey = 'matrix';
  selectable.push(granule);
  model.add(granule);
}

// Respiratory chain complexes I-IV on membrane
function makeComplex(x, y, z, color, label, key) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.028, 10, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffd96a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  ring.userData.infoKey = key;
  setSelectable(ring, key);
  ring.visible = false;
  group.add(ring);
  group.userData.ring = ring;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.24, 20),
    new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.15, roughness:0.3, metalness:0.18 })
  );
  base.rotation.z = Math.PI / 2;
  base.userData.infoKey = key;
  setSelectable(base, key);
  group.add(base);
  for (let i = 0; i < 3; i++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.23 - i * 0.025, 16, 10),
      new THREE.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:0.25, roughness:.32 })
    );
    bead.position.set((i - 1) * 0.28, i % 2 ? 0.28 : -0.22, 0.05);
    bead.userData.infoKey = key;
    setSelectable(bead, key);
    group.add(bead);
  }
  group.userData.label = label;
  model.add(group);
  complexGroups.push(group);
  return group;
}
makeComplex(-4.7, 1.15, 3.05, 0x537cf2, 'I', 'chain');
makeComplex(-2.1, -2.2, 3.1, 0x8068ea, 'II', 'chain');
makeComplex(1.1, 2.25, 3.0, 0x36a6e2, 'III', 'chain');
makeComplex(4.15, -1.05, 2.95, 0x54cfbe, 'IV', 'chain');

const electronRoutePoints = [
  new THREE.Vector3(-4.7, 1.15, 3.05),
  new THREE.Vector3(-2.1, -2.2, 3.1),
  new THREE.Vector3(1.1, 2.25, 3.0),
  new THREE.Vector3(4.15, -1.05, 2.95)
];
const electronRouteCurve = new THREE.CatmullRomCurve3(electronRoutePoints);
const electronRoute = new THREE.Mesh(
  new THREE.TubeGeometry(electronRouteCurve, 96, 0.035, 8, false),
  new THREE.MeshBasicMaterial({
    color: 0xffd96a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
electronRoute.userData.infoKey = 'chain';
selectable.push(electronRoute);
model.add(electronRoute);

// ATP synthases
function makeAtpSynthase(x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = -0.1;

  const membrane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.28, 24),
    new THREE.MeshPhysicalMaterial({color:0x7ab7cf,emissive:0x214a61,emissiveIntensity:.25,roughness:.25})
  );
  membrane.userData.baseEmissive = 0x214a61;
  membrane.userData.baseColor = 0x7ab7cf;
  membrane.userData.baseEmissiveIntensity = 0.25;
  membrane.rotation.z = Math.PI / 2;
  membrane.userData.infoKey = 'atpsynthase';
  setSelectable(membrane, 'atpsynthase');
  group.add(membrane);

  const stalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 1.25, 12),
    new THREE.MeshStandardMaterial({color:0xd6edf2,emissive:0x688da3,emissiveIntensity:.18,metalness:.55})
  );
  stalk.userData.baseEmissive = 0x688da3;
  stalk.userData.baseColor = 0xd6edf2;
  stalk.userData.baseEmissiveIntensity = 0.18;
  stalk.position.set(0, -0.72, 0);
  stalk.userData.infoKey = 'atpsynthase';
  setSelectable(stalk, 'atpsynthase');
  group.add(stalk);

  const head = new THREE.Group();
  head.position.set(0, -1.28, 0);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 12),
      new THREE.MeshPhysicalMaterial({color:0xc7e7ef,emissive:0x55798d,emissiveIntensity:.16,roughness:.2,metalness:.25})
    );
    sphere.userData.baseEmissive = 0x55798d;
    sphere.userData.baseColor = 0xc7e7ef;
    sphere.userData.baseEmissiveIntensity = 0.16;
    sphere.position.set(Math.cos(a)*0.52, 0, Math.sin(a)*0.52);
    sphere.userData.infoKey = 'atpsynthase';
    setSelectable(sphere, 'atpsynthase');
    head.add(sphere);
  }
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58,0.58,0.22,24),
    new THREE.MeshPhysicalMaterial({color:0xb8d9e3,emissive:0x55798d,emissiveIntensity:.14,roughness:.2})
  );
  cap.userData.baseEmissive = 0x55798d;
  cap.userData.baseColor = 0xb8d9e3;
  cap.userData.baseEmissiveIntensity = 0.14;
  cap.position.y = -0.03;
  head.add(cap);
  group.add(head);
  group.userData.head = head;
  group.userData.infoKey = 'atpsynthase';
  model.add(group);
  atpSynthases.push(group);
  return group;
}
makeAtpSynthase(-5.7, -0.9, 2.95);
makeAtpSynthase(-1.2, -2.7, 2.75);
makeAtpSynthase(3.45, -2.05, 2.82);
makeAtpSynthase(5.55, 1.15, 2.88);

const redRingMaterial = () => new THREE.MeshBasicMaterial({
  color: 0xff2147,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide
});

const protonHighlightRing = new THREE.Mesh(
  new THREE.TorusGeometry(4.55, 0.055, 12, 96),
  redRingMaterial()
);
protonHighlightRing.rotation.y = Math.PI / 2;
protonHighlightRing.scale.set(1.25, 0.72, 1);
protonHighlightRing.position.set(-1.2, 0, 3.15);
protonHighlightRing.visible = false;
model.add(protonHighlightRing);

const atpHighlightRings = atpSynthases.map((synthase) => {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.06, 12, 64),
    redRingMaterial()
  );
  ring.position.copy(synthase.position);
  ring.position.y -= 1.25;
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  model.add(ring);
  return ring;
});

const innerHighlightRing = new THREE.Mesh(
  new THREE.TorusGeometry(4.92, 0.065, 12, 160),
  redRingMaterial()
);
innerHighlightRing.rotation.y = Math.PI / 2;
innerHighlightRing.scale.set(1.48, 0.88, 1);
innerHighlightRing.visible = false;
model.add(innerHighlightRing);

const fullHighlightRing = new THREE.Mesh(
  new THREE.TorusGeometry(5.18, 0.07, 12, 160),
  redRingMaterial()
);
fullHighlightRing.rotation.y = Math.PI / 2;
fullHighlightRing.scale.set(1.48, 0.9, 1);
fullHighlightRing.visible = false;
model.add(fullHighlightRing);

function makeTextSprite(text, color = '#ffffff') {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0,0,size,size);
  ctx.beginPath(); ctx.arc(128,128,48,0,Math.PI*2);
  ctx.fillStyle = 'rgba(9,15,42,.92)'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = color; ctx.font = '700 62px Manrope, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,133);
  const texture = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
  sprite.scale.set(0.72,0.72,0.72);
  return sprite;
}

const labelSpecs = [
  ['I',-4.7,1.15,3.05],['II',-2.1,-2.2,3.1],['III',1.1,2.25,3.0],['IV',4.15,-1.05,2.95]
];
labelSpecs.forEach(([text,x,y,z]) => {
  const label = makeTextSprite(text, '#cfe6ff');
  label.position.set(x,y+0.8,z+0.1);
  model.add(label);
});

const protonGeo = new THREE.SphereGeometry(0.105, 16, 10);
const protonMat = new THREE.MeshBasicMaterial({ color: 0x55baff });
const protonGlowMat = new THREE.SpriteMaterial({
  map: createGlowTexture('#65bdff'), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false
});
function createGlowTexture(color) {
  const c = document.createElement('canvas'); c.width=c.height=64;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(32,32,2,32,32,32);
  g.addColorStop(0,'#ffffff'); g.addColorStop(.18,color); g.addColorStop(.55,`${color}99`); g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}

for (let i = 0; i < 44; i++) {
  const protonGroup = new THREE.Group();
  const ball = new THREE.Mesh(protonGeo, protonMat);
  const glow = new THREE.Sprite(protonGlowMat);
  glow.scale.set(.48,.48,.48);
  protonGroup.add(ball, glow);
  protonGroup.userData.phase = Math.random();
  protonGroup.userData.zone = i % 3;
  protonObjects.push(protonGroup);
  model.add(protonGroup);
}

const electronGeo = new THREE.SphereGeometry(0.09, 12, 8);
const electronMat = new THREE.MeshBasicMaterial({ color: 0xffdd66 });
const electronGlowMat = new THREE.SpriteMaterial({map:createGlowTexture('#ffd76a'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
for (let i = 0; i < 18; i++) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(electronGeo,electronMat));
  const glow=new THREE.Sprite(electronGlowMat);glow.scale.set(.38,.38,.38);g.add(glow);
  g.userData.phase=i/18;
  electronObjects.push(g);model.add(g);
}

const atpGeo = new THREE.OctahedronGeometry(0.14,0);
const atpMat = new THREE.MeshPhysicalMaterial({color:0x72efbd,emissive:0x42a67e,emissiveIntensity:.7,roughness:.2});
for (let i=0;i<8;i++) {
  const m=new THREE.Mesh(atpGeo,atpMat);m.visible=false;m.userData.phase=i/8;
  atpObjects.push(m);model.add(m);
}

const particleLimit = document.createElement('canvas');

function resize() {
  const rect = viewport.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let running = false;
let elapsed = 0;
let currentProcess = 'protons';
let electronChainActive = false;
let activeHighlight = 'none';
let gradientStrength = 75;
let phValue = 7.2;
let voltageValue = 150;
let atpRate = 42;
let experimentMode = 'custom';
const clock = new THREE.Clock();

function getAtpRate() {
  const gradientFactor = Math.max(0, gradientStrength / 100);
  const voltageFactor = Math.pow(Math.max(0, (voltageValue - 50) / 170), 0.82);
  const phFactor = 1 - Math.pow(Math.abs(phValue - 7.2) / 3.2, 1.4);
  const raw = 58 * Math.pow(gradientFactor, 0.72) * (0.18 + 0.82 * voltageFactor) * Math.max(.12, phFactor);
  return THREE.MathUtils.clamp(raw, 0, 60);
}

function resetParticles() {
  protonObjects.forEach((p,i)=> {
    p.position.set(-5.8+(i%7)*1.65,-2.7+(i%5)*1.18, 2.45+(i%4)*.12);
  });
}
resetParticles();

function animateProtons(t) {
  const speed = .12 + gradientStrength/100*.34;
  protonObjects.forEach((p,i)=>{
    const phase=(p.userData.phase+t*speed*.12)%1;
    if (i % 3 === 0) {
      const angle=phase*Math.PI*2+(i*.8);
      p.position.set(-5.8+phase*11.2, 0.55*Math.sin(angle)+1.1+(i%4)*.4, 3.18+0.16*Math.cos(angle));
    } else if (i % 3 === 1) {
      p.position.set(5.5-phase*11.1,-2.2+phase*1.7,3.28);
    } else {
      p.position.set(-1.2+Math.cos(phase*Math.PI*2+i)*1.1,-2.95+((phase*4)%1)*2.1,2.78);
    }
  });
}

function animateElectrons(t) {
  const complexes=[[-4.7,1.15,3.05],[-2.1,-2.2,3.1],[1.1,2.25,3.0],[4.15,-1.05,2.95]];
  electronObjects.forEach((e,i)=>{
    e.visible = electronChainActive;
    const phase=(e.userData.phase+t*.16)%1;
    const seg=Math.floor(phase*3);
    const local=(phase*3)%1;
    const a=complexes[seg],b=complexes[seg+1]||complexes[0];
    e.position.lerpVectors(new THREE.Vector3(...a),new THREE.Vector3(...b),local);
    e.scale.setScalar(electronChainActive ? 1 + Math.sin(t * 5 + i) * 0.18 : 0);
  });
  complexGroups.forEach((g,i)=>{
    const activePulse = electronChainActive ? 1 + Math.sin(t * 4.5 + i * 0.9) * 0.12 : 1;
    g.scale.setScalar(activePulse);
    if (g.userData.ring) {
      g.userData.ring.material.opacity = electronChainActive
        ? 0.46 + Math.sin(t * 4.5 + i * 0.9) * 0.28
        : 0;
      g.userData.ring.scale.setScalar(
        electronChainActive ? 1 + Math.sin(t * 3.5 + i) * 0.12 : 1
      );
    }
  });
  electronRoute.material.opacity = electronChainActive
    ? 0.58 + Math.sin(t * 3.2) * 0.22
    : 0;
}

function applyHighlight(process, t = 0) {
  const pulse = 0.5 + Math.sin(t * 5.2) * 0.5;

  protonMat.color.setHex(process === 'protons' ? 0xff2f4f : 0x55baff);
  protonGlowMat.color.setHex(process === 'protons' ? 0xff2f4f : 0x65bdff);
  protonObjects.forEach((particle) => {
    particle.scale.setScalar(process === 'protons' ? 1.12 + pulse * 0.25 : 1);
  });

  electronChainActive = process === 'electrons';
  electronMat.color.setHex(process === 'electrons' ? 0xff3658 : 0xffdd66);
  electronGlowMat.color.setHex(process === 'electrons' ? 0xff3658 : 0xffd76a);
  electronRoute.material.color.setHex(process === 'electrons' ? 0xff3658 : 0xffd96a);
  complexGroups.forEach((group) => {
    if (group.userData.ring) {
      group.userData.ring.material.color.setHex(
        process === 'electrons' ? 0xff3658 : 0xffd96a
      );
    }
  });

  innerMembraneMat.color.setHex(
    process === 'inner' ? 0xff3155 :
    process === 'full' ? 0xff3155 :
    0x5ba9d2
  );
  innerMembraneMat.emissive?.setHex(process === 'inner' ? 0x7a1027 : 0x000000);
  innerMembraneMat.emissiveIntensity = process === 'inner' ? 0.45 + pulse * 0.35 : 0;
  innerMembraneMat.opacity = (process === 'inner' || process === 'full')
    ? 0.58 + pulse * 0.22
    : 0.46;

  outerMat.color.setHex(process === 'full' ? 0xff3155 : 0x6f67a9);
  matrixMat.color.setHex(process === 'full' ? 0xff3155 : 0x4a79a8);
  innerLineMat.color.setHex(
    process === 'inner' || process === 'full' ? 0xff3155 : 0x78c6ed
  );
  innerLineMat.emissive?.setHex(
    process === 'inner' || process === 'full' ? 0x9d102c : 0x1d5272
  );
  innerLineMat.emissiveIntensity =
    process === 'inner' || process === 'full' ? 0.75 + pulse * 0.45 : 0.12;

  outerMat.emissive?.setHex(process === 'full' ? 0x8b1630 : 0x000000);
  outerMat.emissiveIntensity = process === 'full' ? 0.24 + pulse * 0.34 : 0;
  matrixMat.emissive?.setHex(process === 'full' ? 0x6d1029 : 0x000000);
  matrixMat.emissiveIntensity = process === 'full' ? 0.18 + pulse * 0.26 : 0;
  innerMembraneMat.emissive?.setHex(
    process === 'inner' ? 0x7a1027 : process === 'full' ? 0x6d1029 : 0x000000
  );

  atpSynthases.forEach((group) => {
    group.traverse((object) => {
      if (!object.isMesh || !object.material || !object.material.emissive) return;
      if (process === 'atp') {
        object.material.color?.setHex(0xff4a68);
        object.material.emissive.setHex(0xb91f42);
        object.material.emissiveIntensity = 0.45 + pulse * 0.55;
      } else if (typeof object.userData.baseEmissive === 'number') {
        object.material.color?.setHex(object.userData.baseColor || 0xc7e7ef);
        object.material.emissive.setHex(object.userData.baseEmissive);
        object.material.emissiveIntensity = 0.14;
      }
    });
  });

  atpMat.color.setHex(process === 'atp' ? 0xff4a68 : 0x72efbd);
  atpMat.emissive.setHex(process === 'atp' ? 0x8f1630 : 0x42a67e);
  atpMat.emissiveIntensity = process === 'atp' ? 0.55 + pulse * 0.5 : 0.7;

  protonHighlightRing.material.opacity =
    0;
  protonHighlightRing.visible = false;
  protonHighlightRing.scale.set(
    1.25 + pulse * 0.08,
    0.72 + pulse * 0.05,
    1
  );

  atpHighlightRings.forEach((ring, i) => {
    ring.material.opacity =
      0;
    ring.visible = false;
    ring.scale.setScalar(
      process === 'atp' ? 1 + pulse * 0.14 + i * 0.012 : 1
    );
  });

  innerHighlightRing.material.opacity =
    0;
  innerHighlightRing.visible = false;
  innerHighlightRing.scale.set(
    1.48 + pulse * 0.04,
    0.88 + pulse * 0.04,
    1
  );

  fullHighlightRing.material.opacity =
    0;
  fullHighlightRing.visible = false;
  fullHighlightRing.scale.set(
    1.48 + pulse * 0.05,
    0.9 + pulse * 0.05,
    1
  );
}

function animateAtp(t) {
  const rateScale=.5+atpRate/60;
  const activeCount=Math.max(1,Math.round(atpRate/60*atpObjects.length));
  atpSynthases.forEach((group,i)=>{
    group.userData.head.rotation.y += (running ? .018*rateScale : .002);
  });
  atpObjects.forEach((m,i)=>{
    const synth=atpSynthases[i%atpSynthases.length];
    const phase=(m.userData.phase+t*(.06+.0009*atpRate))%1;
    m.visible=(running || currentProcess==='atp') && i<activeCount && phase>.12;
    m.position.copy(synth.position);
    m.position.y-=1.75+phase*2.0;
    m.position.x+=Math.sin(phase*Math.PI*2+i)*.55;
    m.position.z+=.2;
    m.rotation.x=t*2+i;
    m.scale.setScalar(.7+Math.sin(phase*Math.PI)*.7);
  });
}

function setProcess(process) {
  currentProcess=process;
  activeHighlight=process;
  electronChainActive = process === 'electrons';
  document.querySelectorAll('.process-btn').forEach(b=>b.classList.toggle('active',b.dataset.process===process));
  if (process==='inner') {
    controls.autoRotate=false;
    camera.position.set(7.8,2.2,8.8); controls.target.set(1.5,0,1.3);
  } else if (process==='full') {
    controls.autoRotate=false;
    camera.position.set(10,6.2,15); controls.target.set(0,0,0);
  } else if (process==='protons' || process==='electrons') {
    camera.position.set(10,5.5,13); controls.target.set(0,0,0); controls.autoRotate=false;
  } else if (process==='atp') {
    camera.position.set(8,3.2,9); controls.target.set(-.8,-1,2.2); controls.autoRotate=false;
  }
  controls.update();
  updateStatus(
    process==='inner'?'Ішкі мембрана көрінісі':
    process==='full'?'Толық митохондрия':
    process==='atp'?'АТФ синтезі':
    process==='electrons'?'Электрон тасымалдау тізбегі':
    'Анимация таңдалды'
  );
}

function resetProcessColors() {
  activeHighlight = 'none';
  electronChainActive = false;
  currentProcess = 'none';

  document.querySelectorAll('.process-btn').forEach((button) => {
    button.classList.remove('active');
  });

  protonMat.color.setHex(0x55baff);
  protonGlowMat.color.setHex(0x65bdff);
  protonObjects.forEach((particle) => particle.scale.setScalar(1));

  electronMat.color.setHex(0xffdd66);
  electronGlowMat.color.setHex(0xffd76a);
  electronRoute.material.color.setHex(0xffd96a);
  electronRoute.material.opacity = 0;
  electronObjects.forEach((electron) => {
    electron.visible = false;
  });

  complexGroups.forEach((group) => {
    group.scale.setScalar(1);
    if (group.userData.ring) {
      group.userData.ring.material.color.setHex(0xffd96a);
      group.userData.ring.material.opacity = 0;
      group.userData.ring.scale.setScalar(1);
    }
  });

  outerMat.color.setHex(0x6f67a9);
  outerMat.emissive.setHex(0x000000);
  outerMat.emissiveIntensity = 0;
  matrixMat.color.setHex(0x4a79a8);
  matrixMat.emissive.setHex(0x000000);
  matrixMat.emissiveIntensity = 0;
  innerMembraneMat.color.setHex(0x5ba9d2);
  innerMembraneMat.emissive.setHex(0x000000);
  innerMembraneMat.emissiveIntensity = 0;
  innerMembraneMat.opacity = 0.46;
  innerLineMat.color.setHex(0x78c6ed);
  innerLineMat.emissive.setHex(0x1d5272);
  innerLineMat.emissiveIntensity = 0.12;

  atpMat.color.setHex(0x72efbd);
  atpMat.emissive.setHex(0x42a67e);
  atpMat.emissiveIntensity = 0.7;

  atpSynthases.forEach((group) => {
    group.traverse((object) => {
      if (!object.isMesh || !object.material || !object.material.emissive) return;
      if (typeof object.userData.baseEmissive === 'number') {
        object.material.color?.setHex(object.userData.baseColor || 0xc7e7ef);
        object.material.emissive.setHex(object.userData.baseEmissive);
        object.material.emissiveIntensity =
          typeof object.userData.baseEmissiveIntensity === 'number'
            ? object.userData.baseEmissiveIntensity
            : 0.14;
      }
    });
  });

  protonHighlightRing.material.opacity = 0;
  atpHighlightRings.forEach((ring) => {
    ring.material.opacity = 0;
    ring.scale.setScalar(1);
  });
  innerHighlightRing.material.opacity = 0;
  fullHighlightRing.material.opacity = 0;

  updateStatus('Процесстер түстері қалпына келтірілді');
}

function updateStatus(text) {
  document.querySelector('#statusPill span').textContent=text;
}

function updatePhase() {
  const p=Math.min(100,(elapsed/18)*100);
  document.getElementById('progressPercent').textContent=`${Math.floor(p)}%`;
  document.getElementById('progressBar').style.width=`${p}%`;
  let phase='Бастауға дайын';
  if (elapsed<3) phase='Электрон тасымалдау тізбегі';
  else if(elapsed<7) phase='Протондар мембранааралық кеңістікке айдалады';
  else if(elapsed<11) phase='Протондық потенциал қалыптасуда';
  else if(elapsed<15) phase='Протондар АТФ-синтаза арқылы өтуде';
  else phase='АДФ + Pi → АТФ';
  document.getElementById('phaseLabel').textContent=phase;
  if(elapsed>=18) elapsed=0;
}

function animate() {
  requestAnimationFrame(animate);
  const dt=clock.getDelta();
  const t=clock.elapsedTime;
  if(running) elapsed+=dt;
  if(running) updatePhase();
  applyHighlight(activeHighlight, t);
  animateElectrons(t);
  if(running||currentProcess==='protons') animateProtons(t);
  if(running||currentProcess==='atp') animateAtp(t);
  controls.update();
  renderer.render(scene,camera);
}
animate();

document.getElementById('startBtn').addEventListener('click',()=>{running=true;updateStatus('Жүйе жұмыс істеп тұр')});
document.getElementById('pauseBtn').addEventListener('click',()=>{running=false;updateStatus('Анимация тоқтатылды')});
document.getElementById('restartBtn').addEventListener('click',()=>{elapsed=0;running=true;resetParticles();updateStatus('Қайта басталды')});
document.querySelectorAll('.process-btn').forEach(b=>b.addEventListener('click',()=>setProcess(b.dataset.process)));
document.getElementById('resetColorsBtn').addEventListener('click',resetProcessColors);

document.getElementById('rotateBtn').addEventListener('click',(e)=>{
  controls.autoRotate=!controls.autoRotate;e.currentTarget.classList.toggle('active',controls.autoRotate);
});
document.getElementById('zoomInBtn').addEventListener('click',()=>{camera.position.multiplyScalar(.88);controls.update()});
document.getElementById('zoomOutBtn').addEventListener('click',()=>{camera.position.multiplyScalar(1.13);controls.update()});
document.getElementById('resetViewBtn').addEventListener('click',()=>{camera.position.set(10,6.2,15);controls.target.set(0,0,0);controls.autoRotate=false;document.getElementById('rotateBtn').classList.remove('active');controls.update()});

document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-page').forEach(p=>p.classList.remove('active'));
  tab.classList.add('active');
  document.getElementById(tab.dataset.tab+'Page').classList.add('active');
}));

document.getElementById('fullscreenBtn').addEventListener('click',async()=>{
  if(!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  else await document.exitFullscreen?.();
});

// Raycast selection
const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
canvas.addEventListener('click',(event)=>{
  if (event.detail > 1) return;
  const rect=canvas.getBoundingClientRect();
  pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(selectable,false);
  if(hits.length) openInfo(hits[0].object.userData.infoKey);
});

const infoData={
  mitochondria:['Митохондрия','Митохондрия — жасушаның жасушаішілік энергия өндірушісі. Ол оттекпен тыныс алудағы энергияны АТФ химиялық байланыстарына жинайды.'],
  outer:['Сыртқы мембрана','Сыртқы мембрана митохондрияны қоршайды және белоктық каналдар арқылы заттардың өтімін реттейді.'],
  inner:['Ішкі мембрана','Ішкі мембрана арқылы протондар айдалып, протондық потенциал жасалады. Бұл мембранада АТФ-синтаза және электрон тасымалдау кешендері орналасқан.'],
  cristae:['Кристалар','Кристалар — ішкі мембрананың бетінің ауданы мен фермент сыйымдылығын арттыруға арналған қатпарлары.'],
  matrix:['Матрикс','Матрикс — ішкі мембрананың ішіндегі ширақ ортасы; АТФ синтезінен кейін АДФ және Pi осы жаққа қайта оралуы мүмкін.'],
  gradient:['Протондық градиент','Электрон тасымалдау кезінде H⁺ мембранааралық кеңістікке айдалады. Осында протондардың жоғары концентрациясы градиент жасайды.'],
  potential:['Протондық потенциал ΔμH⁺','ΔμH⁺ — мембраналық потенциал және pH айырмасы арқылы түзілетін кеңейтілген тұтқыр қозғалыс күші. Бұл энергия АТФ синтезінде қолданылады.'],
  atpsynthase:['АТФ-синтаза','АТФ-синтаза протондар ағынын механикалық айналу энергиясына айналдырады. F₁ бөлімі АДФ мен Pi-ден АТФ синтездейді.'],
  adp:['АДФ','АДФ — аденозиндифосфат. Ол фосфат және АТФ-синтаза ферментінің айналу механизмі арқылы АТФ-ге айналады.'],
  atp:['АТФ','АТФ — жасушадағы универсалды энергия тасымалдаушы. АТФ-синтаза АДФ мен Pi біріктіріп АТФ шығарады.'],
  chain:['Электрон тасымалдау тізбегі','I, II, III және IV кешендері электрондарды ретпен қабылдап, тасымалдайды. Бұл процесстің энергиясы протондарды ішкі мембрана арқылы айдау үшін қолданылады.']
};
function openInfo(key){
  const data=infoData[key];if(!data)return;
  document.getElementById('modalKicker').textContent='Модель элементі';
  document.getElementById('modalTitle').textContent=data[0];
  document.getElementById('modalText').textContent=data[1];
  document.getElementById('infoModal').classList.add('open');
  document.getElementById('infoModal').setAttribute('aria-hidden','false');
}
document.querySelectorAll('[data-info]').forEach(b=>b.addEventListener('click',()=>openInfo(b.dataset.info)));
document.getElementById('modalClose').addEventListener('click',closeModal);
document.querySelector('.modal-backdrop').addEventListener('click',closeModal);
function closeModal(){document.getElementById('infoModal').classList.remove('open');document.getElementById('infoModal').setAttribute('aria-hidden','true')}

// Sliders and charts
const phSlider=document.getElementById('phSlider');
const gradientSlider=document.getElementById('gradientSlider');
const voltageSlider=document.getElementById('voltageSlider');

function setRangeFill(input){
  const pct=(input.value-input.min)/(input.max-input.min)*100;
  input.style.background=`linear-gradient(90deg,#568ffc ${pct}%,rgba(255,255,255,.09) ${pct}% )`;
}
function updateExperiment(){
  phValue=Number(phSlider.value);gradientStrength=Number(gradientSlider.value);voltageValue=Number(voltageSlider.value);
  atpRate=getAtpRate();
  document.getElementById('phValue').textContent=phValue.toFixed(1);
  document.getElementById('gradientValue').textContent=`${gradientStrength}%`;
  document.getElementById('voltageValue').textContent=`${voltageValue} mV`;
  document.getElementById('atpRate').textContent=atpRate.toFixed(1);
  document.getElementById('ratePercent').textContent=`${Math.round(atpRate/60*100)}%`;
  document.getElementById('rateRing').style.background=`radial-gradient(circle,#fff 54%,transparent 55%),conic-gradient(#68cda9 ${atpRate/60*100}%,rgba(82,106,148,.10) 0)`;
  const phEfficiency=Math.max(0,1-Math.abs(phValue-7.2)/3.2);
  const deltaPh=(gradientStrength/100)*phEfficiency;
  const deltaMu=voltageValue+59*deltaPh;
  document.getElementById('deltaPsi').textContent=`${voltageValue} mV`;
  document.getElementById('deltaPh').textContent=deltaPh.toFixed(2);
  document.getElementById('deltaMu').textContent=`${deltaMu.toFixed(2)} mV`;
  document.getElementById('formulaSubstitution').textContent=
    `ΔμH⁺ = ${voltageValue} + 59 × ${deltaPh.toFixed(2)} = ${deltaMu.toFixed(2)} mV`;
  let level='Жеке параметр';
  let expectation='Параметрлер әсерін модельді анимацияда бақылаңыз';
  if (experimentMode==='low') {
    level='1-тәжірибе: аз протондық потенциал';
    expectation='АТФ аз түзіледі';
  } else if (experimentMode==='medium') {
    level='2-тәжірибе: орташа потенциал';
    expectation='АТФ түзілуі артады';
  } else if (experimentMode==='high') {
    level='3-тәжірибе: жоғары потенциал';
    expectation='АТФ түзілуі жоғарылайды';
  }
  document.getElementById('experimentLevel').textContent=level;
  document.getElementById('experimentExpect').textContent=expectation;
  document.querySelectorAll('.experiment-presets button').forEach((button)=>{
    button.classList.toggle('active',button.dataset.experiment===experimentMode);
  });
  [phSlider,gradientSlider,voltageSlider].forEach(setRangeFill);
  updateCharts();
}
[phSlider,gradientSlider,voltageSlider].forEach(input=>input.addEventListener('input',()=>{
  experimentMode='custom';
  updateExperiment();
}));

document.querySelectorAll('[data-experiment]').forEach((button)=>{
  button.addEventListener('click',()=>{
    experimentMode=button.dataset.experiment;
    const presets={
      low:{ph:7.2,gradient:20,voltage:80},
      medium:{ph:7.2,gradient:50,voltage:130},
      high:{ph:7.2,gradient:80,voltage:180}
    };
    const preset=presets[experimentMode];
    phSlider.value=preset.ph;
    gradientSlider.value=preset.gradient;
    voltageSlider.value=preset.voltage;
    updateExperiment();
    setProcess('atp');
  });
});

Chart.defaults.color='#738198';
Chart.defaults.font.family='Manrope';
const chartOptions=(label)=>({
  responsive:true,maintainAspectRatio:false,
  animation:{duration:350},
  plugins:{legend:{display:false},tooltip:{displayColors:false,backgroundColor:'#263650',titleFont:{size:9},bodyFont:{size:9}}},
  scales:{
    x:{ticks:{color:'#8995a6',font:{size:8},maxTicksLimit:5},grid:{color:'rgba(82,106,148,.10)',drawTicks:false},border:{display:false}},
    y:{ticks:{color:'#8995a6',font:{size:8},maxTicksLimit:4},grid:{color:'rgba(82,106,148,.10)',drawTicks:false},border:{display:false},min:0,max:60,
      title:{display:true,text:label,color:'#8995a6',font:{size:8}}
    }
  }
});

function calculatePointPotential(potential){
  const voltageNorm=potential/220;
  const phNorm=1-Math.pow(Math.abs(phValue-7.2)/3.2,1.4);
  return 60*Math.pow(potential/220,.78)*Math.max(.15,phNorm)*(0.55+0.45*voltageNorm);
}
function calculatePointPh(pH){
  const grad=gradientStrength/100;
  const voltage=(voltageValue-40)/180;
  const phNorm=1-Math.pow(Math.abs(pH-7.2)/3.2,1.4);
  return 48*Math.pow(grad,.72)*(0.45+.55*Math.max(0,voltage))*Math.max(.15,phNorm);
}
const potentialChart=new Chart(document.getElementById('potentialChart'),{
  type:'line',
  data:{labels:[50,80,110,140,170,200,220],datasets:[{label:'АТФ',data:[50,80,110,140,170,200,220].map(calculatePointPotential),borderColor:'#63b1ff',backgroundColor:'rgba(99,177,255,.12)',fill:true,tension:.38,pointRadius:2,borderWidth:1.5}]},
  options:chartOptions('mV')
});
const phChart=new Chart(document.getElementById('phChart'),{
  type:'line',
  data:{labels:[6.2,6.5,6.8,7.2,7.5,7.8,8.2],datasets:[{label:'АТФ',data:[6.2,6.5,6.8,7.2,7.5,7.8,8.2].map(calculatePointPh),borderColor:'#82dfb4',backgroundColor:'rgba(130,223,180,.10)',fill:true,tension:.38,pointRadius:2,borderWidth:1.5}]},
  options:chartOptions('бірлік/с')
});
function updateCharts(){
  potentialChart.data.datasets[0].data=potentialChart.data.labels.map(calculatePointPotential);
  phChart.data.datasets[0].data=phChart.data.labels.map(calculatePointPh);
  potentialChart.update();
  phChart.update();
}
updateExperiment();
