import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadModelFromFile, disposeObject3D } from './formats.js';

/**
 * Interactive 3D Viewer mounted inside the modal dialog.
 */
export class ModelViewer {
  constructor(containerEl) {
    this.container = containerEl;
    this.currentObject = null;
    this.animFrameId = null;
    this.wireframe = false;
    this.autoRotate = false;
    this.showGrid = true;
    this.isActive = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1320);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.01, 200);
    this.camera.position.set(2.4, 1.8, 2.7);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.prepend(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 2.0;

    // On-demand rendering: keeps GPU at 0% when model is idle on weak PCs
    this.needsRender = true;
    this.controlsActive = false;
    this.controls.addEventListener('change', () => {
      this.needsRender = true;
    });
    this.controls.addEventListener('start', () => {
      this.controlsActive = true;
      this.needsRender = true;
    });
    this.controls.addEventListener('end', () => {
      this.controlsActive = false;
      this.needsRender = true;
    });

    // Studio lights
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(5, 8, 6);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.8);
    fillLight.position.set(-6, 4, 3);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(0, 5, -6);
    this.scene.add(rimLight);

    this.grid = new THREE.GridHelper(6, 16, 0x334155, 0x1e293b);
    this.grid.position.y = -0.002;
    this.scene.add(this.grid);

    this._onResize = () => this.resize();
    this.resizeObserver = new ResizeObserver(this._onResize);
    this.resizeObserver.observe(this.container);
  }

  resize() {
    if (!this.isActive) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.needsRender = true;
  }

  requestRender() {
    this.needsRender = true;
  }

  start() {
    if (this.isActive) return;
    this.isActive = true;
    this.needsRender = true;
    this.resize();
    const tick = () => {
      if (!this.isActive) return;
      this.animFrameId = requestAnimationFrame(tick);
      if (this.autoRotate || this.controlsActive) {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.needsRender = false;
      } else if (this.needsRender) {
        const moved = this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.needsRender = Boolean(moved);
      }
    };
    tick();
  }

  stop() {
    this.isActive = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.clearModel();
  }

  clearModel() {
    if (this.currentObject) {
      this.scene.remove(this.currentObject);
      disposeObject3D(this.currentObject);
      this.currentObject = null;
    }
    if (this.renderer) {
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
    }
    this.needsRender = false;
  }

  async loadModel(file, ext) {
    this.clearModel();
    const { object, stats } = await loadModelFromFile(file, ext);
    this.currentObject = object;
    this.applyWireframe(this.wireframe);
    this.scene.add(object);
    this.resetCamera();
    return stats;
  }

  resetCamera() {
    if (!this.currentObject) return;
    const box = new THREE.Box3().setFromObject(this.currentObject);
    const center = new THREE.Vector3();
    const sphere = new THREE.Sphere();
    box.getCenter(center);
    box.getBoundingSphere(sphere);

    const radius = Math.max(sphere.radius, 0.1);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = (radius / Math.sin(fovRad / 2)) * 1.3;

    const dir = new THREE.Vector3(0.75, 0.56, 0.85).normalize();
    this.camera.position.copy(center).addScaledVector(dir, dist);
    this.controls.target.copy(center);
    this.camera.near = Math.max(0.01, dist * 0.005);
    this.camera.far = dist * 40;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.needsRender = true;
  }

  applyWireframe(enabled) {
    this.wireframe = enabled;
    if (!this.currentObject) return;
    this.currentObject.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if ('wireframe' in m) m.wireframe = enabled;
        }
      }
    });
    this.needsRender = true;
  }

  setGridVisible(visible) {
    this.showGrid = visible;
    this.grid.visible = visible;
    this.needsRender = true;
  }

  setAutoRotate(enabled) {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
    this.needsRender = true;
  }

  setGCodeLayer(gcodeInfo, layerNumber) {
    if (!gcodeInfo || !gcodeInfo.lineSegments || !gcodeInfo.layerEnds?.length) return;
    const clamped = Math.max(1, Math.min(layerNumber, gcodeInfo.layersCount));
    const endVertex = gcodeInfo.layerEnds[clamped - 1];
    gcodeInfo.lineSegments.geometry.setDrawRange(0, endVertex);
    this.needsRender = true;
  }

  /**
   * Captures a square 512x512 snapshot from the current interactive camera angle.
   */
  async captureSnapshot(mimeType = 'image/webp', size = 512) {
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;

    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const ctx = out.getContext('2d');

    // Center-crop square from viewer canvas
    const minSide = Math.min(src.width, src.height);
    const sx = (src.width - minSide) / 2;
    const sy = (src.height - minSide) / 2;
    ctx.drawImage(src, sx, sy, minSide, minSide, 0, 0, size, size);

    return new Promise((resolve, reject) => {
      out.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Ошибка захвата кадра'))),
        mimeType,
        0.92
      );
    });
  }
}
