import * as THREE from 'three';
import { loadModelFromFile, disposeObject3D } from './formats.js';

/**
 * Single shared offscreen WebGLRenderer for generating consistent studio thumbnails.
 * Sequential rendering avoids WebGL context limits and keeps the UI responsive.
 */
export class ThumbnailRenderer {
  constructor() {
    this.size = 256;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.size, this.size, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x131b2b);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.01, 100);

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(4, 6, 5);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    fillLight.position.set(-5, 3, 2);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.6);
    rimLight.position.set(0, 4, -5);
    this.scene.add(rimLight);

    // Subtle studio floor grid
    const grid = new THREE.GridHelper(4.4, 12, 0x334155, 0x1e293b);
    grid.position.y = -0.002;
    this.scene.add(grid);
  }

  /**
   * Renders a model file to an image Blob + model stats.
   */
  async renderFile(file, ext, options = {}) {
    const resolution = options.resolution || 256;
    const mimeType = options.mimeType || 'image/webp';
    const quality = options.quality ?? 0.84;

    if (this.size !== resolution) {
      this.size = resolution;
      this.renderer.setSize(resolution, resolution, false);
    }

    const { object, stats } = await loadModelFromFile(file, ext);
    this.scene.add(object);

    try {
      // Frame the normalized object (height/width <= 2.0, resting on Y=0)
      const box = new THREE.Box3().setFromObject(object);
      const center = new THREE.Vector3();
      const sphere = new THREE.Sphere();
      box.getCenter(center);
      box.getBoundingSphere(sphere);

      const radius = Math.max(sphere.radius, 0.1);
      const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const dist = (radius / Math.sin(fovRad / 2)) * 1.18;

      // Isometric 3/4 view angle
      const dir = new THREE.Vector3(0.75, 0.56, 0.85).normalize();
      this.camera.position.copy(center).addScaledVector(dir, dist);
      this.camera.lookAt(center);
      this.camera.near = Math.max(0.01, dist * 0.01);
      this.camera.far = dist * 20;
      this.camera.updateProjectionMatrix();

      this.renderer.render(this.scene, this.camera);

      const blob = await new Promise((resolve, reject) => {
        this.canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Не удалось создать изображение'))),
          mimeType,
          quality
        );
      });

      return { blob, stats };
    } finally {
      this.scene.remove(object);
      disposeObject3D(object);
    }
  }
}
