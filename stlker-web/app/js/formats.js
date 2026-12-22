import * as THREE from 'three';
import { unzipSync } from 'three/addons/libs/fflate.module.js';

export const SUPPORTED_EXTENSIONS = new Set([
  'stl',
  '3mf',
  'gcode.3mf',
  'obj',
  'glb',
  'gltf',
  'fbx',
  'ply',
  'dae',
  'step',
  'stp',
  '3dm',
  'usdz',
  'f3d',
  'ipt',
  'sldprt',
  'sldasm',
  'm3d',
  'a3d',
  'gcode',
]);

export const PREVIEW_ONLY_EXTENSIONS = new Set(['f3d', 'ipt', 'sldprt', 'sldasm', 'm3d', 'a3d']);

export function isPreviewOnlyFormat(ext) {
  return PREVIEW_ONLY_EXTENSIONS.has(ext);
}

export function getExtension(filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.gcode.3mf')) return 'gcode.3mf';
  const idx = lower.lastIndexOf('.');
  return idx >= 0 ? lower.slice(idx + 1) : '';
}

export function isSupportedModel(filename) {
  return SUPPORTED_EXTENSIONS.has(getExtension(filename));
}

export function getFormatBadgeClass(ext) {
  switch (ext) {
    case 'stl': return 'fmt-stl';
    case '3mf': return 'fmt-3mf';
    case 'gcode.3mf': return 'fmt-gcode3mf';
    case 'obj': return 'fmt-obj';
    case 'glb':
    case 'gltf': return 'fmt-glb';
    case 'fbx': return 'fmt-fbx';
    case 'ply': return 'fmt-ply';
    case 'dae': return 'fmt-dae';
    case 'step':
    case 'stp': return 'fmt-step';
    case '3dm': return 'fmt-3dm';
    case 'usdz': return 'fmt-usdz';
    case 'f3d': return 'fmt-f3d';
    case 'ipt': return 'fmt-ipt';
    case 'sldprt':
    case 'sldasm': return 'fmt-sld';
    case 'm3d':
    case 'a3d': return 'fmt-kompas';
    case 'gcode': return 'fmt-gcode';
    default: return '';
  }
}

export const FORMAT_APPS_INFO = {
  stl: {
    title: 'STL — Stereolithography Mesh',
    desc: 'Самый популярный формат полигональной сетки для 3D-печати.',
    apps: [
      { name: 'OrcaSlicer / Bambu Studio / PrusaSlicer', tag: 'Слайсер • Бесплатно' },
      { name: 'UltiMaker Cura', tag: 'Слайсер • Бесплатно' },
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
      { name: 'FreeCAD', tag: 'CAD • Бесплатно' },
      { name: 'Autodesk Fusion', tag: 'CAD' },
      { name: 'MeshLab', tag: 'Сетка • Бесплатно' },
    ],
  },
  '3mf': {
    title: '3MF — 3D Manufacturing Format',
    desc: 'Современный формат для 3D-печати: хранит модели, цвета, превью и настройки слайсера.',
    apps: [
      { name: 'Bambu Studio', tag: 'Слайсер • Бесплатно' },
      { name: 'OrcaSlicer', tag: 'Слайсер • Бесплатно' },
      { name: 'PrusaSlicer', tag: 'Слайсер • Бесплатно' },
      { name: 'UltiMaker Cura', tag: 'Слайсер • Бесплатно' },
      { name: 'Microsoft 3D Builder', tag: 'Просмотр • Бесплатно' },
      { name: 'Blender (с аддоном 3MF)', tag: '3D-редактор • Бесплатно' },
    ],
  },
  'gcode.3mf': {
    title: 'GCODE.3MF — Нарезанный файл для 3D-принтера',
    desc: 'Готовый к печати пакет (Bambu Lab / OrcaSlicer): содержит нарезанный G-code, 3D-модель, превью стола и все параметры печати.',
    apps: [
      { name: '3D-принтеры Bambu Lab (SD-карта / LAN / Cloud)', tag: 'Прямая печать' },
      { name: 'Bambu Studio', tag: 'Слайсер • Бесплатно' },
      { name: 'OrcaSlicer', tag: 'Слайсер • Бесплатно' },
      { name: 'Bambu Handy (iOS / Android)', tag: 'Приложение • Бесплатно' },
    ],
  },
  step: {
    title: 'STEP / STP — ISO 10303 CAD',
    desc: 'Точная твердотельная CAD-геометрия (NURBS) для инженерии, ЧПУ и редактирования размеров.',
    apps: [
      { name: 'FreeCAD', tag: 'CAD • Бесплатно' },
      { name: 'Autodesk Fusion', tag: 'CAD' },
      { name: 'SolidWorks', tag: 'CAD' },
      { name: 'КОМПАС-3D', tag: 'CAD' },
      { name: 'Plasticity', tag: 'CAD' },
      { name: 'Bambu Studio / OrcaSlicer / PrusaSlicer', tag: 'Слайсер • Бесплатно' },
    ],
  },
  '3dm': {
    title: '3DM — Rhinoceros 3D (OpenNURBS)',
    desc: 'Родной формат 3D-редактора Rhino для промышленного дизайна, ювелирки, архитектуры и NURBS-моделирования.',
    apps: [
      { name: 'Rhinoceros 3D (Rhino)', tag: 'CAD / NURBS' },
      { name: 'Moi3D / Plasticity', tag: 'NURBS CAD' },
      { name: 'Blender (с аддоном import_3dm)', tag: '3D-редактор • Бесплатно' },
      { name: 'Autodesk Fusion / SolidWorks', tag: 'CAD (импорт)' },
    ],
  },
  obj: {
    title: 'OBJ — Wavefront 3D Object',
    desc: 'Универсальный формат 3D-геометрии, часто идёт в паре с файлом материалов .MTL.',
    apps: [
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
      { name: 'MeshLab', tag: 'Сетка • Бесплатно' },
      { name: 'ZBrush', tag: 'Скульптинг' },
      { name: 'Cinema 4D / 3ds Max / Maya', tag: '3D-редактор' },
      { name: 'OrcaSlicer / PrusaSlicer / Cura', tag: 'Слайсер • Бесплатно' },
    ],
  },
  glb: {
    title: 'GLB / GLTF — GL Transmission Format',
    desc: 'Современный формат с текстурами, PBR-материалами и анимацией для веба и игр.',
    apps: [
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
      { name: 'Godot / Unity / Unreal Engine', tag: 'Игровой движок' },
      { name: 'Microsoft 3D Viewer', tag: 'Просмотр' },
      { name: 'Three.js Editor (онлайн)', tag: 'Веб • Бесплатно' },
    ],
  },
  fbx: {
    title: 'FBX — Autodesk Filmbox',
    desc: 'Индустриальный формат для 3D-графики, геймдева, скелетных анимаций и сцен.',
    apps: [
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
      { name: 'Autodesk Maya / 3ds Max', tag: '3D-редактор' },
      { name: 'Cinema 4D', tag: '3D-редактор' },
      { name: 'Unity / Unreal Engine', tag: 'Игровой движок' },
    ],
  },
  usdz: {
    title: 'USDZ — Universal Scene Description (Apple / Pixar)',
    desc: 'Архивный 3D-формат для AR, экосистемы Apple и современных 3D-пайплайнов.',
    apps: [
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
      { name: 'Apple Quick Look / Preview (macOS, iOS)', tag: 'Просмотр • Встроенно' },
      { name: 'Reality Composer', tag: 'AR • Бесплатно' },
      { name: 'NVIDIA Omniverse', tag: '3D-платформа' },
      { name: 'Autodesk Maya', tag: '3D-редактор' },
    ],
  },
  ply: {
    title: 'PLY — Polygon File Format',
    desc: 'Формат для результатов 3D-сканирования, облаков точек и цветных сеток.',
    apps: [
      { name: 'MeshLab', tag: '3D-сканы • Бесплатно' },
      { name: 'CloudCompare', tag: 'Облака точек • Бесплатно' },
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
    ],
  },
  dae: {
    title: 'DAE — COLLADA',
    desc: 'Открытый XML-формат обмена 3D-моделями и сценами между редакторами.',
    apps: [
      { name: 'Blender', tag: '3D-редактор • Бесплатно' },
      { name: 'SketchUp', tag: '3D-моделирование' },
      { name: 'MeshLab', tag: 'Сетка • Бесплатно' },
      { name: 'Godot / Cinema 4D', tag: '3D / Игры' },
    ],
  },
  f3d: {
    title: 'F3D — Архив проекта Autodesk Fusion',
    desc: 'Фирменный файл проекта Fusion с историей операций, эскизами и параметрами.',
    apps: [
      { name: 'Autodesk Fusion (Fusion 360)', tag: 'CAD • Есть бесплатная версия' },
      { name: 'Autodesk Viewer (онлайн)', tag: 'Просмотр • Бесплатно' },
    ],
  },
  ipt: {
    title: 'IPT — Деталь Autodesk Inventor',
    desc: 'Фирменный CAD-файл детали, созданной в Autodesk Inventor.',
    apps: [
      { name: 'Autodesk Inventor', tag: 'CAD' },
      { name: 'Autodesk Fusion', tag: 'CAD' },
      { name: 'SolidWorks', tag: 'CAD (импорт)' },
      { name: 'Autodesk Viewer (онлайн)', tag: 'Просмотр • Бесплатно' },
    ],
  },
  sldprt: {
    title: 'SLDPRT / SLDASM — Проект SolidWorks',
    desc: 'Фирменный CAD-файл детали (.SLDPRT) или сборки (.SLDASM) из SolidWorks.',
    apps: [
      { name: 'SolidWorks', tag: 'CAD' },
      { name: 'eDrawings Viewer', tag: 'Просмотр • Бесплатно' },
      { name: 'Autodesk Fusion / Inventor', tag: 'CAD (импорт)' },
      { name: 'Onshape', tag: 'Онлайн CAD' },
    ],
  },
  m3d: {
    title: 'M3D / A3D — Проект КОМПАС-3D',
    desc: 'Фирменный CAD-файл 3D-детали (.M3D) или сборки (.A3D) из КОМПАС-3D.',
    apps: [
      { name: 'КОМПАС-3D', tag: 'CAD' },
      { name: 'КОМПАС-3D Viewer', tag: 'Просмотр • Бесплатно' },
      { name: 'КОМПАС-3D Home', tag: 'CAD (домашняя)' },
    ],
  },
  gcode: {
    title: 'G-code — Программа печати для 3D-принтера',
    desc: 'Готовые слои и траектории движения сопла, нарезанные слайсером для 3D-принтера.',
    apps: [
      { name: 'Bambu Studio / OrcaSlicer', tag: 'Слайсер • Бесплатно' },
      { name: 'PrusaSlicer G-code Viewer', tag: 'Просмотр • Бесплатно' },
      { name: 'UltiMaker Cura', tag: 'Слайсер • Бесплатно' },
      { name: 'NCViewer / Kiri:Moto', tag: 'Онлайн • Бесплатно' },
    ],
  },
};

export function getFormatAppsInfo(ext) {
  const key =
    ext === 'stp' ? 'step' :
    ext === 'gltf' ? 'glb' :
    ext === 'sldasm' ? 'sldprt' :
    ext === 'a3d' ? 'm3d' :
    ext;
  return (
    FORMAT_APPS_INFO[key] || {
      title: `.${ext.toUpperCase()} — 3D-модель`,
      desc: 'Файл 3D-модели.',
      apps: [{ name: 'Blender', tag: '3D-редактор • Бесплатно' }],
    }
  );
}

function createDefaultMaterial(hasVertexColors = false) {
  return new THREE.MeshStandardMaterial({
    color: hasVertexColors ? 0xffffff : 0x94b8d8,
    vertexColors: hasVertexColors,
    metalness: 0.18,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
}

// Lazy-loaded Three.js loaders cache
const loaderCache = {};

async function getLoader(ext) {
  if (loaderCache[ext]) return loaderCache[ext];
  const addons = window.STLKER_THREE || {};

  switch (ext) {
    case 'stl':
      loaderCache[ext] = new addons.STLLoader();
      break;
    case '3mf':
    case 'gcode.3mf':
      loaderCache[ext] = new addons.ThreeMFLoader();
      break;
    case 'obj':
      loaderCache[ext] = new addons.OBJLoader();
      break;
    case 'glb':
    case 'gltf':
      loaderCache[ext] = new addons.GLTFLoader();
      break;
    case 'fbx':
      loaderCache[ext] = new addons.FBXLoader();
      break;
    case 'ply':
      loaderCache[ext] = new addons.PLYLoader();
      break;
    case 'dae':
      loaderCache[ext] = new addons.ColladaLoader();
      break;
    case 'usdz':
      loaderCache[ext] = new addons.USDZLoader();
      break;
    case 'step':
    case 'stp':
      loaderCache[ext] = await getOcctInstance();
      break;
    case '3dm':
      loaderCache[ext] = await getRhinoInstance();
      break;
    case 'gcode':
      loaderCache[ext] = 'gcode-fast';
      break;
    default:
      throw new Error(`Неподдерживаемый формат: .${ext}`);
  }
  return loaderCache[ext];
}

/**
 * Loads a File/Blob into a THREE.Group along with raw model metrics.
 * @param {File} file
 * @param {string} ext
 * @returns {Promise<{ object: THREE.Group, stats: { triangles: number, meshes: number, dimensions: [number, number, number] } }>}
 */
export async function loadModelFromFile(file, ext) {
  const loader = await getLoader(ext);
  let root;

  if (ext === 'stl') {
    const buffer = await file.arrayBuffer();
    const geometry = loader.parse(buffer);
    geometry.computeVertexNormals();
    const hasColors = Boolean(geometry.attributes.color);
    const mesh = new THREE.Mesh(geometry, createDefaultMaterial(hasColors));
    root = new THREE.Group();
    root.add(mesh);
  } else if (ext === 'ply') {
    const buffer = await file.arrayBuffer();
    const geometry = loader.parse(buffer);
    geometry.computeVertexNormals();
    const hasColors = Boolean(geometry.attributes.color);
    const mesh = new THREE.Mesh(geometry, createDefaultMaterial(hasColors));
    root = new THREE.Group();
    root.add(mesh);
  } else if (ext === '3mf' || ext === 'gcode.3mf') {
    const buffer = await file.arrayBuffer();
    root = parse3MFResilient(loader, buffer);
    // 3MF uses Z-up coordinate system (standard in slicers/CAD)
    root.rotation.x = -Math.PI / 2;
  } else if (ext === 'obj') {
    const text = await file.text();
    root = loader.parse(text);
  } else if (ext === 'glb' || ext === 'gltf') {
    const buffer = await file.arrayBuffer();
    const gltf = await new Promise((resolve, reject) => {
      loader.parse(buffer, '', resolve, reject);
    });
    root = gltf.scene || gltf.scenes[0] || new THREE.Group();
  } else if (ext === 'fbx') {
    const buffer = await file.arrayBuffer();
    root = loader.parse(buffer, '');
  } else if (ext === 'dae') {
    const text = await file.text();
    const collada = loader.parse(text, '');
    root = collada.scene || new THREE.Group();
  } else if (ext === 'usdz') {
    const buffer = await file.arrayBuffer();
    // Check if archive contains binary PXR-USDC (unsupported by Three.js USDZLoader)
    try {
      const files = unzipSync(new Uint8Array(buffer));
      const names = Object.keys(files);
      const hasUsdc = names.some((n) => n.toLowerCase().endsWith('.usdc'));
      if (hasUsdc) {
        throw new Error('Бинарный формат USDC внутри USDZ не поддерживается в браузере (нужен текстовый USDA)');
      }
    } catch (e) {
      if (e.message.includes('USDC')) throw e;
    }
    root = loader.parse(buffer);
  } else if (ext === 'step' || ext === 'stp') {
    const buffer = await file.arrayBuffer();
    root = parseStepWithOcct(loader, buffer);
  } else if (ext === '3dm') {
    const buffer = await file.arrayBuffer();
    root = parse3DMWithRhino(loader, buffer);
  } else if (ext === 'gcode') {
    const text = await file.text();
    root = parseGCodeFast(text);
  } else {
    throw new Error(`Формат .${ext} не поддерживается`);
  }

  // Ensure every mesh has a valid material & compute raw stats before scaling
  let triangles = 0;
  let meshes = 0;

  root.traverse((child) => {
    if (child.isLineSegments && child.geometry?.attributes?.position) {
      meshes++;
      triangles += Math.floor(child.geometry.attributes.position.count / 2);
      return;
    }
    if (child.isMesh) {
      meshes++;
      const geom = child.geometry;
      if (geom) {
        if (!geom.attributes.normal) {
          geom.computeVertexNormals();
        }
        if (geom.index) {
          triangles += Math.floor(geom.index.count / 3);
        } else if (geom.attributes.position) {
          triangles += Math.floor(geom.attributes.position.count / 3);
        }
      }

      if (!child.material) {
        child.material = createDefaultMaterial(Boolean(geom?.attributes?.color));
      } else if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => m || createDefaultMaterial());
      } else if (ext === 'obj' && child.material.type === 'MeshPhongMaterial' && !child.material.map) {
        // Give untextured OBJ files a nicer studio shading
        child.material = createDefaultMaterial(Boolean(geom?.attributes?.color));
      }

      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  if (meshes === 0) {
    throw new Error('Внутри файла не найдено 3D-геометрии (0 мешей)');
  }

  // STL files from CAD/slicers are commonly Z-up — check & keep consistent orientation
  // Compute original bounding box in model units
  root.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);

  const dimensions = [
    Number(rawSize.x.toFixed(1)),
    Number(rawSize.y.toFixed(1)),
    Number(rawSize.z.toFixed(1)),
  ];

  // Wrap in a normalized pivot group centered on XZ and resting on Y=0
  const wrapper = new THREE.Group();
  wrapper.add(root);

  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
  if (maxDim > 0 && Number.isFinite(maxDim)) {
    const scale = 2.0 / maxDim;
    root.scale.multiplyScalar(scale);
    root.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= scaledBox.min.y;
  }

  return {
    object: wrapper,
    stats: {
      triangles,
      meshes,
      dimensions,
      gcode: root.userData?.gcodeInfo || null,
    },
  };
}

/**
 * Lazy-loads local offline OpenCASCADE WebAssembly (vendor/occt-import-js.js + vendor/occt-wasm.js)
 * for STEP/STP CAD files. Works 100% offline including on file:// without CORS errors.
 */
let occtPromise = null;

function loadLocalScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Не найден локальный модуль ${src}`));
    document.head.appendChild(s);
  });
}

function getOcctInstance() {
  if (occtPromise) return occtPromise;
  occtPromise = (async () => {
    if (typeof window.occtimportjs !== 'function') {
      await loadLocalScript('vendor/occt-import-js.js');
    }
    if (typeof window.STLKER_OCCT_WASM_B64 !== 'string') {
      await loadLocalScript('vendor/occt-wasm.js');
    }
    if (typeof window.occtimportjs !== 'function' || typeof window.STLKER_OCCT_WASM_B64 !== 'string') {
      throw new Error('Не удалось инициализировать локальный модуль STEP (проверьте папку vendor/)');
    }

    const binStr = atob(window.STLKER_OCCT_WASM_B64);
    // Free ~10MB base64 string immediately after decoding to save RAM on weak PCs
    delete window.STLKER_OCCT_WASM_B64;
    const wasmBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      wasmBytes[i] = binStr.charCodeAt(i);
    }

    return await window.occtimportjs({ wasmBinary: wasmBytes });
  })();
  return occtPromise;
}

/**
 * Lazy-loads local offline rhino3dm WebAssembly (vendor/rhino3dm.js + vendor/rhino3dm-wasm.js)
 * for Rhinoceros 3D (.3dm) files. Works 100% offline including on file:// without CORS errors.
 */
let rhinoPromise = null;

function getRhinoInstance() {
  if (rhinoPromise) return rhinoPromise;
  rhinoPromise = (async () => {
    if (typeof window.rhino3dm !== 'function') {
      await loadLocalScript('vendor/rhino3dm.js');
    }
    if (typeof window.STLKER_RHINO_WASM_B64 !== 'string') {
      await loadLocalScript('vendor/rhino3dm-wasm.js');
    }
    if (typeof window.rhino3dm !== 'function' || typeof window.STLKER_RHINO_WASM_B64 !== 'string') {
      throw new Error('Не удалось инициализировать локальный модуль Rhino 3DM (проверьте папку vendor/)');
    }

    const binStr = atob(window.STLKER_RHINO_WASM_B64);
    delete window.STLKER_RHINO_WASM_B64;
    const wasmBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      wasmBytes[i] = binStr.charCodeAt(i);
    }

    return await window.rhino3dm({ wasmBinary: wasmBytes });
  })();
  return rhinoPromise;
}

function parse3DMWithRhino(rhino, buffer) {
  const bytes = new Uint8Array(buffer);
  const doc = rhino.File3dm.fromByteArray(bytes);
  if (!doc) {
    throw new Error('Не удалось прочитать файл Rhino .3dm');
  }

  const group = new THREE.Group();
  const geomLoader = new THREE.BufferGeometryLoader();

  const addRhinoMesh = (rMesh, colorHex = 0x94b8d8) => {
    if (!rMesh) return;
    try {
      const json = rMesh.toThreejsJSON();
      const geometry = geomLoader.parse(json);
      if (!geometry.attributes?.position || geometry.attributes.position.count === 0) {
        geometry.dispose();
        return;
      }
      if (!geometry.attributes.normal) {
        geometry.computeVertexNormals();
      }
      const hasVertexColors = Boolean(geometry.attributes.color);
      const mat = new THREE.MeshStandardMaterial({
        color: hasVertexColors ? 0xffffff : colorHex,
        vertexColors: hasVertexColors,
        metalness: 0.2,
        roughness: 0.45,
        side: THREE.DoubleSide,
      });
      group.add(new THREE.Mesh(geometry, mat));
    } catch {
      // skip malformed mesh
    }
  };

  try {
    const objects = doc.objects();
    const layers = doc.layers();
    const count = objects.count;

    for (let i = 0; i < count; i++) {
      const obj = objects.get(i);
      const geom = obj.geometry();
      const attrs = obj.attributes();
      if (!geom) {
        obj.delete();
        continue;
      }

      // Resolve object or layer color
      let colorHex = 0x94b8d8;
      try {
        let c = attrs.drawColor(doc);
        if (!c || (c.r === 0 && c.g === 0 && c.b === 0)) {
          const layer = layers.get(attrs.layerIndex);
          if (layer) {
            c = layer.color;
            layer.delete();
          }
        }
        if (c && (c.r > 10 || c.g > 10 || c.b > 10)) {
          colorHex = (c.r << 16) | (c.g << 8) | c.b;
        }
      } catch {
        // default studio color
      }

      try {
        const type = geom.objectType;
        if (type === rhino.ObjectType.Mesh) {
          addRhinoMesh(geom, colorHex);
        } else if (type === rhino.ObjectType.Brep) {
          const faces = geom.faces();
          for (let f = 0; f < faces.count; f++) {
            const face = faces.get(f);
            const m = face.getMesh(rhino.MeshType.Any);
            if (m) {
              addRhinoMesh(m, colorHex);
              m.delete();
            }
            face.delete();
          }
          faces.delete();
        } else if (type === rhino.ObjectType.Extrusion) {
          const m = geom.getMesh(rhino.MeshType.Any);
          if (m) {
            addRhinoMesh(m, colorHex);
            m.delete();
          }
        } else if (type === rhino.ObjectType.SubD && rhino.Mesh?.createFromSubDControlNet) {
          try {
            if (typeof geom.subdivide === 'function') geom.subdivide(2);
          } catch {
            // proceed with control net as-is
          }
          let m = null;
          try {
            m = rhino.Mesh.createFromSubDControlNet(geom, false);
          } catch {
            m = rhino.Mesh.createFromSubDControlNet(geom);
          }
          if (m) {
            addRhinoMesh(m, colorHex);
            m.delete();
          }
        }
      } catch {
        // skip unsupported or malformed object without failing the whole .3dm file
      }

      geom.delete();
      attrs.delete();
      obj.delete();
    }

    layers.delete();
    objects.delete();
  } finally {
    doc.delete();
  }

  if (group.children.length === 0) {
    throw new Error('Внутри .3dm нет полигональных/рендер-мешей (сохраните файл в Rhino с включённым затенением / render mesh)');
  }

  // Rhino is Z-up
  group.rotation.x = -Math.PI / 2;
  return group;
}

function parseStepWithOcct(occt, buffer) {
  const bytes = new Uint8Array(buffer);
  const result = occt.ReadStepFile(bytes, null);
  if (!result || !result.success || !result.meshes || result.meshes.length === 0) {
    throw new Error('Не удалось прочитать геометрию STEP-файла');
  }

  const group = new THREE.Group();
  for (const m of result.meshes) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(m.attributes.position.array, 3)
    );
    if (m.attributes.normal?.array) {
      geometry.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute(m.attributes.normal.array, 3)
      );
    }
    if (m.index?.array) {
      geometry.setIndex(new THREE.Uint32BufferAttribute(m.index.array, 1));
    }
    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }

    let color = 0x94b8d8;
    if (Array.isArray(m.color) && m.color.length >= 3) {
      color = new THREE.Color(m.color[0], m.color[1], m.color[2]);
    }
    const mat = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.22,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(geometry, mat));
  }

  // STEP files from CAD are commonly Z-up
  group.rotation.x = -Math.PI / 2;
  return group;
}

/**
 * Extracts embedded PNG thumbnail from Fusion 360 (.f3d) ZIP archive or Autodesk Inventor (.ipt) binary.
 */
export async function extractEmbeddedCadThumbnail(file, ext) {
  if (ext === '3mf' || ext === 'gcode.3mf') {
    return extract3MFEmbeddedThumbnail(file);
  }

  if (ext === 'gcode') {
    return extractGCodeEmbeddedThumbnail(file);
  }

  if (ext === 'f3d') {
    try {
      const buffer = await file.arrayBuffer();
      const extracted = unzipSync(new Uint8Array(buffer), {
        filter(info) {
          const p = info.name.toLowerCase();
          return p.includes('preview') && /\.(png|jpg|jpeg)$/.test(p);
        },
      });
      const entries = Object.entries(extracted);
      if (entries.length === 0) return null;
      // Prefer big.png over small.png
      entries.sort((a, b) => {
        const aBig = a[0].toLowerCase().includes('big') ? 1 : 0;
        const bBig = b[0].toLowerCase().includes('big') ? 1 : 0;
        return bBig - aBig || b[1].length - a[1].length;
      });
      const [bestPath, imgBytes] = entries[0];
      const mime = bestPath.toLowerCase().endsWith('.jpg') || bestPath.toLowerCase().endsWith('.jpeg')
        ? 'image/jpeg'
        : 'image/png';
      return new Blob([imgBytes], { type: mime });
    } catch {
      return null;
    }
  }

  if (ext === 'ipt' || ext === 'sldprt' || ext === 'sldasm' || ext === 'm3d' || ext === 'a3d') {
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      // 1. If the CAD file is a ZIP container (e.g. KOMPAS-3D v17+), extract embedded preview image
      if (bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
        try {
          const extracted = unzipSync(bytes, {
            filter(info) {
              return /\.(png|jpg|jpeg|bmp|webp)$/i.test(info.name);
            },
          });
          const entries = Object.entries(extracted);
          if (entries.length > 0) {
            entries.sort((a, b) => {
              const score = (n) => {
                const l = n.toLowerCase();
                return (l.includes('preview') || l.includes('thumb') ? 100 : 0) + (l.endsWith('.png') ? 20 : 0);
              };
              return score(b[0]) - score(a[0]) || b[1].length - a[1].length;
            });
            const [bestPath, imgBytes] = entries[0];
            const low = bestPath.toLowerCase();
            const mime = low.endsWith('.jpg') || low.endsWith('.jpeg')
              ? 'image/jpeg'
              : low.endsWith('.bmp')
                ? 'image/bmp'
                : low.endsWith('.webp')
                  ? 'image/webp'
                  : 'image/png';
            return new Blob([imgBytes], { type: mime });
          }
        } catch {
          // fall through to raw binary scan
        }
      }

      // 2. Scan raw binary / OLE2 container (Inventor .ipt, SolidWorks .sldprt/.sldasm, older KOMPAS)
      const findBytes = (arr, pat, from = 0) => {
        outer: for (let i = from; i <= arr.length - pat.length; i++) {
          for (let j = 0; j < pat.length; j++) {
            if (arr[i + j] !== pat[j]) continue outer;
          }
          return i;
        }
        return -1;
      };

      const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const iendSig = [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
      const pngStart = findBytes(bytes, pngSig, 0);
      if (pngStart >= 0) {
        const pngEnd = findBytes(bytes, iendSig, pngStart + 8);
        if (pngEnd > pngStart) {
          return new Blob([bytes.subarray(pngStart, pngEnd + 8)], { type: 'image/png' });
        }
      }

      // Fallback: check embedded JPEG
      const jpgSig = [0xff, 0xd8, 0xff];
      const jpgEndSig = [0xff, 0xd9];
      const jpgStart = findBytes(bytes, jpgSig, 0);
      if (jpgStart >= 0) {
        const jpgEnd = findBytes(bytes, jpgEndSig, jpgStart + 64);
        if (jpgEnd > jpgStart + 500) {
          return new Blob([bytes.subarray(jpgStart, jpgEnd + 2)], { type: 'image/jpeg' });
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Extracts embedded Base64 PNG thumbnail from G-code header (PrusaSlicer / OrcaSlicer / Cura).
 * Reads only the first 350 KB so huge G-code files take ~2 ms and ~0 RAM.
 */
async function extractGCodeEmbeddedThumbnail(file) {
  try {
    const head = await file.slice(0, 350 * 1024).text();
    const re = /;\s*thumbnail(?:_PNG)?\s+begin\s+\d+x\d+\s+\d+\r?\n([\s\S]*?);\s*thumbnail(?:_PNG)?\s+end/gi;
    let bestB64 = '';
    let match;
    while ((match = re.exec(head)) !== null) {
      const b64 = match[1].replace(/^\s*;\s*/gm, '').replace(/\s+/g, '');
      if (b64.length > bestB64.length) bestB64 = b64;
    }
    if (!bestB64) return null;
    const bin = atob(bestB64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: 'image/png' });
  } catch {
    return null;
  }
}

function parseGCodeMetadata(text) {
  const head = text.slice(0, 65000);
  const tail = text.length > 65000 ? text.slice(-65000) : '';
  const sample = head + '\n' + tail;

  const pick = (patterns) => {
    for (const re of patterns) {
      const m = re.exec(sample);
      if (m && m[1]) return m[1].trim();
    }
    return null;
  };

  const printTime = pick([
    /total estimated time:\s*([^\r\n;]+)/i,
    /estimated printing time[^=:]*[=:]\s*([^\r\n;]+)/i,
    /;\s*TIME:\s*(\d+)/i,
  ]);
  let formattedTime = printTime;
  if (formattedTime && /^\d+$/.test(formattedTime)) {
    const sec = parseInt(formattedTime, 10);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    formattedTime = h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  const weightG = pick([
    /total filament weight\s*\[g\]\s*:\s*([0-9.]+)/i,
    /filament used\s*\[g\]\s*=\s*([0-9.]+)/i,
  ]);

  const lengthMm = pick([
    /total filament length\s*\[mm\]\s*:\s*([0-9.]+)/i,
    /filament used\s*\[mm\]\s*=\s*([0-9.]+)/i,
  ]);
  const lengthM = pick([/filament used\s*\[m\]\s*=\s*([0-9.]+)/i]);
  let filamentLength = null;
  if (lengthM) filamentLength = `${Number(lengthM).toFixed(1)} м`;
  else if (lengthMm) filamentLength = `${(Number(lengthMm) / 1000).toFixed(1)} м`;

  const material = pick([
    /;\s*filament_type\s*=\s*([^\r\n;]+)/i,
    /set_filament_type:([^\r\n;\s]+)/i,
  ]);

  const layerHeight = pick([
    /;\s*layer_height\s*=\s*([0-9.]+)/i,
    /;\s*Layer height:\s*([0-9.]+)/i,
  ]);

  const nozzleDiameter = pick([
    /;\s*nozzle_diameter\s*=\s*([0-9.]+)/i,
    /;\s*extruder_nozzle_diameter\s*=\s*([0-9.]+)/i,
  ]);

  const nozzleTemp = pick([
    /;\s*nozzle_temperature\s*=\s*([0-9.]+)/i,
    /;\s*temperature\s*=\s*([0-9.]+)/i,
    /M104\s+S([1-3]\d\d)/,
  ]);

  const bedTemp = pick([
    /;\s*(?:textured_plate_temp|hot_plate_temp|cool_plate_temp|bed_temperature)\s*=\s*([0-9.]+)/i,
    /M140\s+S(\d{2,3})/,
  ]);

  const printer = pick([
    /;\s*printer_model\s*=\s*([^\r\n;]+)/i,
    /;\s*printer_settings_id\s*=\s*([^\r\n;]+)/i,
  ]);

  return {
    printTime: formattedTime,
    filamentWeight: weightG ? `${Number(weightG).toFixed(1)} г` : null,
    filamentLength,
    material: material ? material.split(/[;,]/)[0].trim() : null,
    layerHeight: layerHeight ? `${layerHeight} мм` : null,
    nozzleDiameter: nozzleDiameter ? `Ø${nozzleDiameter} мм` : null,
    nozzleTemp: nozzleTemp ? `${nozzleTemp}°C` : null,
    bedTemp: bedTemp ? `${bedTemp}°C` : null,
    printer,
  };
}

function getFeatureColorRGB(featureName) {
  const f = (featureName || '').toLowerCase();
  if (f.includes('outer') || f.includes('external') || f.includes('wall-outer')) {
    return [1.0, 0.57, 0.17]; // Bright orange — outer wall
  }
  if (f.includes('inner') || f.includes('wall') || f.includes('perimeter')) {
    return [1.0, 0.83, 0.23]; // Warm yellow — inner wall
  }
  if (f.includes('support') || f.includes('skirt') || f.includes('brim') || f.includes('raft')) {
    return [0.20, 0.83, 0.60]; // Emerald — supports/brim
  }
  if (f.includes('top') || f.includes('bottom') || f.includes('solid') || f.includes('skin')) {
    return [0.94, 0.40, 0.58]; // Coral pink — top/bottom solid
  }
  if (f.includes('bridge') || f.includes('overhang')) {
    return [0.65, 0.55, 0.98]; // Violet — bridge/overhang
  }
  if (f.includes('infill') || f.includes('fill')) {
    return [0.22, 0.74, 0.97]; // Electric cyan — infill
  }
  return [0.35, 0.78, 0.98]; // Default cyan
}

/**
 * Fast, low-memory G-code extrusion path parser with feature coloring & layer indexing.
 */
function parseGCodeFast(text) {
  const MAX_SEGMENTS = 160000;
  const approxLines = Math.max(1, Math.floor(text.length / 32));
  const step = Math.max(1, Math.floor(approxLines / MAX_SEGMENTS));

  const meta = parseGCodeMetadata(text);
  const coords = new Float32Array(MAX_SEGMENTS * 6);
  const colors = new Float32Array(MAX_SEGMENTS * 6);
  let ptr = 0;
  const layerEnds = [];

  let x = 0, y = 0, z = 0, e = 0;
  let lastExtrudeZ = -1;
  let relativePos = false;
  let relativeE = false;
  let currentFeature = '';
  let currentColor = getFeatureColorRGB('');
  let lineIdx = 0;

  let pos = 0;
  const len = text.length;
  while (pos < len) {
    let nl = text.indexOf('\n', pos);
    if (nl === -1) nl = len;

    let start = pos;
    while (start < nl && (text.charCodeAt(start) === 32 || text.charCodeAt(start) === 9)) start++;
    pos = nl + 1;
    if (start >= nl) continue;

    const c0 = text.charCodeAt(start);

    // Parse feature / type comments for slicer-style coloring
    if (c0 === 59) {
      if (nl - start < 90) {
        const comment = text.slice(start + 1, nl).trim();
        if (comment.startsWith('FEATURE:') || comment.startsWith('TYPE:')) {
          currentFeature = comment.slice(comment.indexOf(':') + 1).trim();
          currentColor = getFeatureColorRGB(currentFeature);
        }
      }
      continue;
    }

    if (c0 !== 71 && c0 !== 77 && c0 !== 103 && c0 !== 109) continue;

    let end = text.indexOf(';', start);
    if (end === -1 || end > nl) end = nl;
    const line = text.slice(start, end).trim();
    if (!line) continue;

    if (line.startsWith('G90')) { relativePos = false; continue; }
    if (line.startsWith('G91')) { relativePos = true; continue; }
    if (line.startsWith('M82')) { relativeE = false; continue; }
    if (line.startsWith('M83')) { relativeE = true; continue; }
    if (line.startsWith('G92')) {
      const mE = /E([-+]?\d*\.?\d+)/i.exec(line);
      if (mE) e = parseFloat(mE[1]);
      continue;
    }

    if (line.startsWith('G1 ') || line.startsWith('G0 ')) {
      const isG1 = line.charCodeAt(1) === 49;
      let nx = x, ny = y, nz = z, ne = e;
      let hasE = false;

      const tokens = line.split(/\s+/);
      for (let i = 1; i < tokens.length; i++) {
        const tok = tokens[i];
        if (tok.length < 2) continue;
        const code = tok.charCodeAt(0);
        const val = parseFloat(tok.slice(1));
        if (!Number.isFinite(val)) continue;
        if (code === 88 || code === 120) nx = relativePos ? x + val : val;
        else if (code === 89 || code === 121) ny = relativePos ? y + val : val;
        else if (code === 90 || code === 122) nz = relativePos ? z + val : val;
        else if (code === 69 || code === 101) {
          ne = relativeE ? e + val : val;
          hasE = true;
        }
      }

      const extruding = isG1 && hasE && ne > e && (nx !== x || ny !== y || nz !== z);
      if (extruding) {
        if (nz > lastExtrudeZ + 0.04) {
          if (ptr > 0) {
            layerEnds.push(ptr / 3);
          }
          lastExtrudeZ = nz;
        }

        if (lineIdx % step === 0 && ptr + 6 <= coords.length) {
          coords[ptr] = x;
          coords[ptr + 1] = y;
          coords[ptr + 2] = z;
          coords[ptr + 3] = nx;
          coords[ptr + 4] = ny;
          coords[ptr + 5] = nz;
          colors[ptr] = currentColor[0];
          colors[ptr + 1] = currentColor[1];
          colors[ptr + 2] = currentColor[2];
          colors[ptr + 3] = currentColor[0];
          colors[ptr + 4] = currentColor[1];
          colors[ptr + 5] = currentColor[2];
          ptr += 6;
        }
        lineIdx++;
      }

      x = nx; y = ny; z = nz; e = ne;
    }
  }

  if (ptr === 0) {
    throw new Error('В G-code не найдено траекторий экструзии');
  }

  const totalVertices = ptr / 3;
  if (layerEnds.length === 0 || layerEnds[layerEnds.length - 1] !== totalVertices) {
    layerEnds.push(totalVertices);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coords.slice(0, ptr), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors.slice(0, ptr), 3));
  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });
  const lines = new THREE.LineSegments(geometry, material);

  const group = new THREE.Group();
  group.add(lines);
  group.rotation.x = -Math.PI / 2;
  group.userData.gcodeInfo = {
    layersCount: layerEnds.length,
    layerEnds,
    lineSegments: lines,
    meta,
  };
  return group;
}

/**
 * Extracts rich metadata from .3mf files (Bambu Studio, OrcaSlicer, PrusaSlicer, MakerWorld, CAD).
 * Uses fflate filter to read only tiny config/json/model header files — fast & low RAM.
 */
export async function extract3MFMetadata(file) {
  try {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    const extracted = unzipSync(bytes, {
      filter(info) {
        const p = info.name.toLowerCase();
        return (
          p === '3d/3dmodel.model' ||
          p.endsWith('slice_info.config') ||
          p.endsWith('project_settings.config') ||
          p.endsWith('plate_1.json') ||
          p.endsWith('prusaslicer.ini') ||
          p.endsWith('slic3r_pe.config')
        );
      },
    });

    const decoder = new TextDecoder('utf-8');
    const meta = {};

    const formatDurationSec = (sec) => {
      const s = Math.round(Number(sec));
      if (!Number.isFinite(s) || s <= 0) return null;
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      return h > 0 ? `${h}h ${m}m` : `${m}m`;
    };

    for (const [rawPath, data] of Object.entries(extracted)) {
      const low = rawPath.toLowerCase();

      // 1. 3D/3dmodel.model <metadata name="...">value</metadata> (read only first 20KB)
      if (low === '3d/3dmodel.model') {
        const head = decoder.decode(data.subarray(0, Math.min(data.length, 24000)));
        const re = /<metadata[^>]+name=["']([^"']+)["'][^>]*>([^<]+)<\/metadata>/gi;
        let m;
        while ((m = re.exec(head)) !== null) {
          const k = m[1].trim().toLowerCase();
          const v = m[2].trim();
          if (!v) continue;
          if (k === 'title' && !meta.title) meta.title = v;
          else if (k === 'application' && !meta.application) meta.application = v;
          else if ((k === 'designer' || k === 'author') && !meta.designer) meta.designer = v;
          else if (k === 'license' && !meta.license) meta.license = v;
          else if (k === 'creationdate' && !meta.createdDate) meta.createdDate = v;
        }
      }

      // 2. Metadata/slice_info.config (Bambu Studio / OrcaSlicer XML)
      else if (low.endsWith('slice_info.config')) {
        const xml = decoder.decode(data);
        const pickAttr = (key) => {
          const r = new RegExp(`key=["']${key}["'][^>]+value=["']([^"']+)["']`, 'i');
          const m = r.exec(xml);
          return m ? m[1].trim() : null;
        };
        const pred = pickAttr('prediction');
        if (pred && !meta.printTime) meta.printTime = formatDurationSec(pred);
        const weight = pickAttr('weight');
        if (weight && !meta.filamentWeight) meta.filamentWeight = `${Number(weight).toFixed(1)} g`;
        const nozzle = pickAttr('nozzle_diameters');
        if (nozzle && !meta.nozzleDiameter) meta.nozzleDiameter = `Ø${nozzle} mm`;

        const filMatch = /<filament\b([^>]+)/i.exec(xml);
        if (filMatch) {
          const attrs = filMatch[1];
          const getA = (a) => {
            const mm = new RegExp(`${a}=["']([^"']+)["']`, 'i').exec(attrs);
            return mm ? mm[1].trim() : null;
          };
          const fType = getA('type');
          const fColor = getA('color');
          const usedM = getA('used_m');
          const usedG = getA('used_g');
          if (fType && !meta.material) meta.material = fType;
          if (fColor && !meta.filamentColor) meta.filamentColor = fColor;
          if (usedM && !meta.filamentLength) meta.filamentLength = `${Number(usedM).toFixed(1)} m`;
          if (usedG && !meta.filamentWeight) meta.filamentWeight = `${Number(usedG).toFixed(1)} g`;
        }
      }

      // 3. Metadata/plate_1.json
      else if (low.endsWith('plate_1.json')) {
        try {
          const obj = JSON.parse(decoder.decode(data));
          if (obj.bed_type && !meta.bedType) meta.bedType = obj.bed_type;
          if (obj.nozzle_diameter && !meta.nozzleDiameter) {
            meta.nozzleDiameter = `Ø${Number(obj.nozzle_diameter).toFixed(2).replace(/0$/, '')} mm`;
          }
          if (Array.isArray(obj.filament_colors) && obj.filament_colors[0] && !meta.filamentColor) {
            meta.filamentColor = obj.filament_colors[0];
          }
          if (Array.isArray(obj.bbox_objects) && obj.bbox_objects[0]?.layer_height && !meta.layerHeight) {
            meta.layerHeight = `${Number(obj.bbox_objects[0].layer_height).toFixed(2).replace(/0$/, '')} mm`;
          }
        } catch {
          // ignore malformed JSON
        }
      }

      // 4. Metadata/project_settings.config (JSON in Bambu/Orca)
      else if (low.endsWith('project_settings.config')) {
        try {
          const cfg = JSON.parse(decoder.decode(data));
          const firstVal = (v) => (Array.isArray(v) ? v[0] : v);

          if (cfg.printer_model && !meta.printer) meta.printer = String(cfg.printer_model);
          else if (cfg.printer_settings_id && !meta.printer) meta.printer = String(cfg.printer_settings_id);

          const fType = firstVal(cfg.filament_type);
          if (fType && !meta.material) meta.material = String(fType);

          if (cfg.layer_height && !meta.layerHeight) meta.layerHeight = `${cfg.layer_height} mm`;
          const nd = firstVal(cfg.nozzle_diameter);
          if (nd && !meta.nozzleDiameter) meta.nozzleDiameter = `Ø${nd} mm`;

          if (cfg.wall_loops) meta.walls = String(cfg.wall_loops);
          if (cfg.sparse_infill_density) {
            meta.infill = cfg.sparse_infill_pattern
              ? `${cfg.sparse_infill_density} (${cfg.sparse_infill_pattern})`
              : String(cfg.sparse_infill_density);
          }

          if (cfg.enable_support !== undefined) {
            meta.support = String(cfg.enable_support) === '1' || cfg.enable_support === true ? 'on' : 'off';
          }

          const nTemp = firstVal(cfg.nozzle_temperature);
          if (nTemp && Number(nTemp) > 0) meta.nozzleTemp = `${nTemp}°C`;
          const bTemp =
            firstVal(cfg.textured_plate_temp) ||
            firstVal(cfg.hot_plate_temp) ||
            firstVal(cfg.cool_plate_temp) ||
            firstVal(cfg.bed_temperature);
          if (bTemp && Number(bTemp) > 0) meta.bedTemp = `${bTemp}°C`;
          if (cfg.curr_bed_type && !meta.bedType) meta.bedType = String(cfg.curr_bed_type);
        } catch {
          // ignore non-JSON
        }
      }

      // 5. PrusaSlicer INI config
      else if (low.endsWith('prusaslicer.ini') || low.endsWith('slic3r_pe.config')) {
        const ini = decoder.decode(data);
        const pickIni = (k) => {
          const m = new RegExp(`^;?\\s*${k}\\s*=\\s*(.+)$`, 'im').exec(ini);
          return m ? m[1].trim() : null;
        };
        const pr = pickIni('printer_model') || pickIni('printer_settings_id');
        if (pr && !meta.printer) meta.printer = pr;
        const ft = pickIni('filament_type');
        if (ft && !meta.material) meta.material = ft.split(/[;,]/)[0].trim();
        const lh = pickIni('layer_height');
        if (lh && !meta.layerHeight) meta.layerHeight = `${lh} mm`;
        const fd = pickIni('fill_density');
        if (fd && !meta.infill) meta.infill = fd;
        const sup = pickIni('support_material');
        if (sup !== null && !meta.support) meta.support = sup === '1' ? 'on' : 'off';
      }
    }

    return Object.keys(meta).length > 0 ? meta : null;
  } catch {
    return null;
  }
}

/**
 * Fast embedded thumbnail extraction for .3mf files (Bambu Studio, OrcaSlicer, PrusaSlicer, Cura).
 * Uses fflate filter so heavy 3D/*.model XML files are NEVER decompressed.
 * Returns a Blob if an embedded thumbnail image is found, or null otherwise.
 */
export async function extract3MFEmbeddedThumbnail(file) {
  try {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    const extracted = unzipSync(bytes, {
      filter(info) {
        const p = info.name.toLowerCase();
        if (!/\.(png|jpg|jpeg|webp)$/.test(p)) return false;
        // Skip tiny icons or masks if any, match standard slicer thumbnail paths
        return (
          p.includes('plate_1') ||
          p.includes('thumbnail') ||
          p.includes('preview') ||
          p.startsWith('metadata/')
        );
      },
    });

    const entries = Object.entries(extracted);
    if (entries.length === 0) return null;

    // Score candidates to pick the best main preview image
    const scorePath = (p) => {
      const l = p.toLowerCase();
      if (l.endsWith('plate_1.png') || l.endsWith('plate_1.jpg')) return 100;
      if (l.includes('thumbnail.png') || l.includes('thumbnail.jpg')) return 95;
      if (l.includes('thumbnail_middle')) return 90;
      if (l.includes('plate_1_small')) return 80;
      if (l.includes('top_1')) return 40;
      if (l.includes('pick_1')) return 10; // Bambu pick ID map — avoid!
      return 50;
    };

    entries.sort((a, b) => scorePath(b[0]) - scorePath(a[0]));
    const [bestPath, imgBytes] = entries[0];
    if (!imgBytes || imgBytes.length < 100 || bestPath.toLowerCase().includes('pick_')) {
      return null;
    }

    const mime = bestPath.toLowerCase().endsWith('.jpg') || bestPath.toLowerCase().endsWith('.jpeg')
      ? 'image/jpeg'
      : bestPath.toLowerCase().endsWith('.webp')
        ? 'image/webp'
        : 'image/png';

    return new Blob([imgBytes], { type: mime });
  } catch {
    return null;
  }
}

/**
 * Resilient 3MF parser:
 * Decompresses ONLY .model files when using the manual parser to save RAM/CPU.
 */
function parse3MFResilient(loader, buffer) {
  const bytes = new Uint8Array(buffer);

  // Quick check: if the archive has external 3D/Objects/*.model (Bambu/Orca Production Extension),
  // go straight to our manual parser without wasting RAM on ThreeMFLoader first.
  let hasExternalObjects = false;
  try {
    unzipSync(bytes, {
      filter(info) {
        if (info.name.toLowerCase().includes('3d/objects/')) {
          hasExternalObjects = true;
        }
        return false; // inspect headers only, decompress nothing!
      },
    });
  } catch {
    // ignore
  }

  if (!hasExternalObjects) {
    try {
      const parsed = loader.parse(buffer);
      let meshCount = 0;
      parsed.traverse((c) => {
        if (c.isMesh && c.geometry?.attributes?.position?.count > 0) meshCount++;
      });
      if (meshCount > 0) return parsed;
    } catch (err) {
      console.info('ThreeMFLoader fallback -> manual 3MF parser:', err?.message);
    }
  }

  return parse3MFManual(bytes);
}

function normalize3MFPath(p) {
  return (p || '').replace(/^\/+/, '').replace(/\\/g, '/').toLowerCase();
}

function parse3MFTransform(str) {
  if (!str) return null;
  const nums = str.trim().split(/\s+/).map(Number);
  if (nums.length !== 12 || nums.some((n) => !Number.isFinite(n))) return null;
  const mat = new THREE.Matrix4();
  mat.set(
    nums[0], nums[3], nums[6], nums[9],
    nums[1], nums[4], nums[7], nums[10],
    nums[2], nums[5], nums[8], nums[11],
    0, 0, 0, 1
  );
  return mat;
}

function getAttrIgnoreNS(el, localName) {
  if (el.hasAttribute(localName)) return el.getAttribute(localName);
  for (const attr of el.attributes) {
    if (attr.localName === localName || attr.name.endsWith(`:${localName}`)) {
      return attr.value;
    }
  }
  return null;
}

function parse3MFMeshElement(meshEl) {
  const vertexEls = meshEl.getElementsByTagNameNS('*', 'vertex');
  const triEls = meshEl.getElementsByTagNameNS('*', 'triangle');
  if (!vertexEls.length || !triEls.length) return null;

  const verts = new Float32Array(vertexEls.length * 3);
  for (let i = 0; i < vertexEls.length; i++) {
    const v = vertexEls[i];
    verts[i * 3] = parseFloat(v.getAttribute('x')) || 0;
    verts[i * 3 + 1] = parseFloat(v.getAttribute('y')) || 0;
    verts[i * 3 + 2] = parseFloat(v.getAttribute('z')) || 0;
  }

  const positions = new Float32Array(triEls.length * 9);
  let out = 0;
  for (let i = 0; i < triEls.length; i++) {
    const t = triEls[i];
    const i1 = parseInt(t.getAttribute('v1'), 10) * 3;
    const i2 = parseInt(t.getAttribute('v2'), 10) * 3;
    const i3 = parseInt(t.getAttribute('v3'), 10) * 3;
    positions[out++] = verts[i1];
    positions[out++] = verts[i1 + 1];
    positions[out++] = verts[i1 + 2];
    positions[out++] = verts[i2];
    positions[out++] = verts[i2 + 1];
    positions[out++] = verts[i2 + 2];
    positions[out++] = verts[i3];
    positions[out++] = verts[i3 + 1];
    positions[out++] = verts[i3 + 2];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function parse3MFManual(bytes) {
  // Decompress ONLY .model XML files — skip gcode, pngs, configs to save RAM
  const files = unzipSync(bytes, {
    filter(info) {
      return info.name.toLowerCase().endsWith('.model');
    },
  });
  const decoder = new TextDecoder('utf-8');
  const parser = new DOMParser();

  // Map: normalizedPath -> Map(objectId -> { geometries: BufferGeometry[], components: [...] })
  const modelsByPath = new Map();
  const buildItems = [];
  const allGeometries = [];

  for (const [rawPath, bytes] of Object.entries(files)) {
    const normPath = normalize3MFPath(rawPath);
    if (!normPath.endsWith('.model')) continue;

    const xmlText = decoder.decode(bytes);
    const doc = parser.parseFromString(xmlText, 'application/xml');
    const objectsMap = new Map();
    modelsByPath.set(normPath, objectsMap);

    const objectEls = doc.getElementsByTagNameNS('*', 'object');
    for (let i = 0; i < objectEls.length; i++) {
      const objEl = objectEls[i];
      const id = objEl.getAttribute('id');
      if (!id) continue;

      const entry = { geometries: [], components: [] };
      const meshEls = objEl.getElementsByTagNameNS('*', 'mesh');
      for (let j = 0; j < meshEls.length; j++) {
        const geom = parse3MFMeshElement(meshEls[j]);
        if (geom) {
          entry.geometries.push(geom);
          allGeometries.push(geom);
        }
      }

      const compEls = objEl.getElementsByTagNameNS('*', 'component');
      for (let j = 0; j < compEls.length; j++) {
        const compEl = compEls[j];
        const compId = compEl.getAttribute('objectid');
        const extPath = getAttrIgnoreNS(compEl, 'path');
        const transform = parse3MFTransform(compEl.getAttribute('transform'));
        if (compId) {
          entry.components.push({
            path: extPath ? normalize3MFPath(extPath) : normPath,
            objectId: compId,
            transform,
          });
        }
      }

      objectsMap.set(id, entry);
    }

    // Collect <build><item .../></build>
    const buildEls = doc.getElementsByTagNameNS('*', 'build');
    for (let i = 0; i < buildEls.length; i++) {
      const itemEls = buildEls[i].getElementsByTagNameNS('*', 'item');
      for (let j = 0; j < itemEls.length; j++) {
        const itemEl = itemEls[j];
        const objId = itemEl.getAttribute('objectid');
        const extPath = getAttrIgnoreNS(itemEl, 'path');
        const transform = parse3MFTransform(itemEl.getAttribute('transform'));
        if (objId) {
          buildItems.push({
            path: extPath ? normalize3MFPath(extPath) : normPath,
            objectId: objId,
            transform,
          });
        }
      }
    }
  }

  const root = new THREE.Group();
  const baseMat = createDefaultMaterial(false);

  function buildNode(path, objectId, depth = 0) {
    if (depth > 16) return null;
    const objMap = modelsByPath.get(path);
    const entry = objMap?.get(objectId);
    if (!entry) return null;

    const group = new THREE.Group();
    for (const geom of entry.geometries) {
      group.add(new THREE.Mesh(geom.clone(), baseMat.clone()));
    }
    for (const comp of entry.components) {
      const child = buildNode(comp.path, comp.objectId, depth + 1);
      if (child) {
        if (comp.transform) child.applyMatrix4(comp.transform);
        group.add(child);
      }
    }
    return group;
  }

  for (const item of buildItems) {
    const node = buildNode(item.path, item.objectId, 0);
    if (node) {
      if (item.transform) node.applyMatrix4(item.transform);
      root.add(node);
    }
  }

  // Check if build produced meshes; if not, fall back to adding all parsed geometries directly
  let builtMeshes = 0;
  root.traverse((c) => {
    if (c.isMesh) builtMeshes++;
  });

  if (builtMeshes === 0 && allGeometries.length > 0) {
    for (const geom of allGeometries) {
      root.add(new THREE.Mesh(geom, baseMat.clone()));
    }
  } else {
    // Dispose original uncloned geometries
    for (const geom of allGeometries) geom.dispose();
  }

  if (root.children.length === 0) {
    // Sliced .gcode.3mf files (Bambu Studio / OrcaSlicer) store geometry inside Metadata/plate_*.gcode
    const gcodeFiles = unzipSync(bytes, {
      filter(info) {
        return info.name.toLowerCase().endsWith('.gcode');
      },
    });
    const gcodeEntries = Object.entries(gcodeFiles);
    if (gcodeEntries.length > 0) {
      gcodeEntries.sort((a, b) => a[0].localeCompare(b[0]));
      const gcodeText = decoder.decode(gcodeEntries[0][1]);
      return parseGCodeFast(gcodeText);
    }
    throw new Error('Внутри 3MF не найдено 3D-геометрии');
  }

  return root;
}

/**
 * Properly disposes all geometries, materials, and textures in a THREE.Object3D tree.
 */
export function disposeObject3D(object) {
  if (!object) return;
  object.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const key of Object.keys(mat)) {
          const val = mat[key];
          if (val && typeof val === 'object' && typeof val.dispose === 'function') {
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
