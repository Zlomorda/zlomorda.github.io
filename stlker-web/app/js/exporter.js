import { zipSync } from 'three/addons/libs/fflate.module.js';
import { PREVIEW_SUBFOLDER_NAME } from './scanner.js';
import { extractEmbeddedCadThumbnail, isPreviewOnlyFormat } from './formats.js';

export function mimeToExtension(mimeType) {
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  return 'png';
}

async function ensureWritePermission(dirHandle) {
  if (!dirHandle) return false;
  if (typeof dirHandle.queryPermission === 'function') {
    const status = await dirHandle.queryPermission({ mode: 'readwrite' });
    if (status === 'granted') return true;
  }
  if (typeof dirHandle.requestPermission === 'function') {
    const status = await dirHandle.requestPermission({ mode: 'readwrite' });
    return status === 'granted';
  }
  return false;
}

async function fileExistsInDir(dirHandle, filename) {
  try {
    await dirHandle.getFileHandle(filename, { create: false });
    return true;
  } catch {
    return false;
  }
}

async function convertBlobToFormat(srcBlob, mimeType, resolution) {
  if (srcBlob.type === mimeType && !resolution) return srcBlob;
  const url = URL.createObjectURL(srcBlob);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const size = resolution || Math.max(img.width, img.height) || 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, size, size);
    }
    ctx.drawImage(img, 0, 0, size, size);
    return await new Promise((resolve) => canvas.toBlob(resolve, mimeType, 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function writeBlobToDir(dirHandle, filename, blob) {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

async function getNestedDirHandle(rootHandle, parts) {
  let current = rootHandle;
  for (const part of parts) {
    if (!part) continue;
    current = await current.getDirectoryHandle(part, { create: true });
  }
  return current;
}

/**
 * Exports preview images for a list of models either directly to disk (Chromium)
 * or as a downloadable ZIP archive preserving the chosen folder structure.
 */
export async function exportPreviews({
  models,
  rootHandle,
  canWriteDirectly,
  renderer,
  placement = 'subfolder-each', // 'subfolder-each' | 'subfolder-root' | 'sibling'
  mimeType = 'image/png',
  resolution = 512,
  skipExisting = true,
  onProgress = () => {},
  shouldAbort = () => false,
}) {
  const imgExt = mimeToExtension(mimeType);
  const directMode = Boolean(canWriteDirectly && (rootHandle || models.some((m) => m.rootHandle)));

  if (directMode) {
    // Request write permission on every unique root handle involved
    const uniqueRoots = new Set();
    if (rootHandle) uniqueRoots.add(rootHandle);
    for (const m of models) {
      if (m.rootHandle) uniqueRoots.add(m.rootHandle);
    }
    for (const rh of uniqueRoots) {
      const granted = await ensureWritePermission(rh);
      if (!granted) {
        throw new Error('Нет разрешения на запись в выбранную папку.');
      }
    }
  }

  const zipEntries = {};
  let written = 0;
  let skipped = 0;
  let failed = 0;
  let aborted = false;

  for (let i = 0; i < models.length; i++) {
    if (shouldAbort()) {
      aborted = true;
      break;
    }
    const model = models[i];
    const modelRoot = model.rootHandle || rootHandle;
    const diskFolder = model.diskFolder !== undefined ? model.diskFolder : model.folder;

    onProgress({
      current: i + 1,
      total: models.length,
      name: model.name,
    });

    const outName =
      placement === 'sibling'
        ? `${model.name}.preview.${imgExt}`
        : `${model.name}.${imgExt}`;

    try {
      // Determine target directory for direct disk write
      let targetDirHandle = null;
      if (directMode && modelRoot) {
        if (placement === 'subfolder-each') {
          const baseDir = model.parentDirHandle || modelRoot;
          targetDirHandle = await baseDir.getDirectoryHandle(PREVIEW_SUBFOLDER_NAME, { create: true });
        } else if (placement === 'subfolder-root') {
          const parts = [PREVIEW_SUBFOLDER_NAME, ...(diskFolder ? diskFolder.split('/') : [])];
          targetDirHandle = await getNestedDirHandle(modelRoot, parts);
        } else {
          targetDirHandle = model.parentDirHandle || modelRoot;
        }

        if (skipExisting && !model.customThumbBlob && (await fileExistsInDir(targetDirHandle, outName))) {
          skipped++;
          continue;
        }
      }

      // Render fresh image at requested resolution/format (or reuse custom angle / embedded CAD preview)
      let blob = null;
      if (model.customThumbBlob) {
        blob = await convertBlobToFormat(model.customThumbBlob, mimeType, resolution);
      } else if (isPreviewOnlyFormat(model.ext) || ((model.ext === '3mf' || model.ext === 'gcode.3mf') && mimeType === 'image/png')) {
        const embedded = await extractEmbeddedCadThumbnail(model.file, model.ext);
        if (embedded) {
          blob = embedded;
        }
      }

      if (!blob) {
        if (isPreviewOnlyFormat(model.ext)) {
          skipped++;
          continue;
        }
        const res = await renderer.renderFile(model.file, model.ext, {
          resolution,
          mimeType,
          quality: 0.92,
        });
        blob = res.blob;
      }

      if (directMode) {
        await writeBlobToDir(targetDirHandle, outName, blob);
      } else {
        let zipPath;
        if (placement === 'subfolder-each') {
          zipPath = model.folder
            ? `${model.folder}/${PREVIEW_SUBFOLDER_NAME}/${outName}`
            : `${PREVIEW_SUBFOLDER_NAME}/${outName}`;
        } else if (placement === 'subfolder-root') {
          zipPath = model.folder
            ? `${PREVIEW_SUBFOLDER_NAME}/${model.folder}/${outName}`
            : `${PREVIEW_SUBFOLDER_NAME}/${outName}`;
        } else {
          zipPath = model.folder ? `${model.folder}/${outName}` : outName;
        }
        const bytes = new Uint8Array(await blob.arrayBuffer());
        zipEntries[zipPath] = bytes;
      }

      written++;
    } catch (err) {
      console.error(`Ошибка экспорта превью для ${model.name}:`, err);
      failed++;
    }

    // Short pause so browser GC keeps memory flat on 1000+ model exports
    await new Promise((r) => setTimeout(r, 15));
  }

  if (!directMode && written > 0) {
    const zipped = zipSync(zipEntries, { level: 1 });
    const zipBlob = new Blob([zipped], { type: 'application/zip' });
    triggerDownload(zipBlob, `${PREVIEW_SUBFOLDER_NAME}.zip`);
  }

  return { written, skipped, failed, aborted, mode: directMode ? 'disk' : 'zip' };
}

/**
 * Safely deletes all `_previews` folders and `*.preview.{png,jpg,jpeg,webp}` files inside rootHandle.
 */
export async function cleanupGeneratedPreviews(rootHandle) {
  if (!rootHandle) {
    throw new Error('Очистка на диске доступна только для локально открытых папок.');
  }

  const granted = await ensureWritePermission(rootHandle);
  if (!granted) {
    throw new Error('Нет разрешения на изменение файлов в папке.');
  }

  let removedDirs = 0;
  let removedFiles = 0;
  const previewFilePattern = /\.preview\.(png|jpg|jpeg|webp)$/i;

  async function walkAndClean(dirHandle) {
    const toRemoveDirs = [];
    const toRemoveFiles = [];
    const subDirs = [];

    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind === 'directory') {
        if (name === PREVIEW_SUBFOLDER_NAME) {
          toRemoveDirs.push(name);
        } else if (!name.startsWith('.')) {
          subDirs.push(handle);
        }
      } else if (handle.kind === 'file' && previewFilePattern.test(name)) {
        toRemoveFiles.push(name);
      }
    }

    for (const dirName of toRemoveDirs) {
      await dirHandle.removeEntry(dirName, { recursive: true });
      removedDirs++;
    }

    for (const fileName of toRemoveFiles) {
      await dirHandle.removeEntry(fileName);
      removedFiles++;
    }

    for (const sub of subDirs) {
      await walkAndClean(sub);
    }
  }

  await walkAndClean(rootHandle);
  return { removedDirs, removedFiles };
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
