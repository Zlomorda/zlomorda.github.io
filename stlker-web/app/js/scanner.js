import { getExtension, isSupportedModel } from './formats.js';

export const PREVIEW_SUBFOLDER_NAME = '_stlker_previews';

const IGNORED_DIRS = new Set([
  PREVIEW_SUBFOLDER_NAME,
  '.git',
  '.svn',
  'node_modules',
  '__MACOSX',
  '$RECYCLE.BIN',
  'System Volume Information',
]);

export function supportsFileSystemAccess() {
  return typeof window.showDirectoryPicker === 'function';
}

const PREVIEW_IMAGE_EXTS = ['png', 'webp', 'jpg', 'jpeg'];

async function tryGetFileFromDir(dirHandle, filename) {
  try {
    const fh = await dirHandle.getFileHandle(filename, { create: false });
    return await fh.getFile();
  } catch {
    return null;
  }
}

/**
 * Checks if a preview image already exists on disk for this exact model (including its format extension):
 * 1. <modelFolder>/_stlker_previews/<model.name>.{png,webp,jpg,jpeg}
 * 2. <root>/_stlker_previews/<modelFolder>/<model.name>.{png,webp,jpg,jpeg}
 * 3. <modelFolder>/<model.name>.preview.{png,webp,jpg,jpeg}
 */
export async function findExistingDiskPreview(model, rootHandle) {
  const effectiveRoot = model.rootHandle || rootHandle;
  const diskFolder = model.diskFolder !== undefined ? model.diskFolder : model.folder;

  // 1. Subfolder _stlker_previews inside model's own folder
  if (model.parentDirHandle) {
    try {
      const previewsDir = await model.parentDirHandle.getDirectoryHandle(PREVIEW_SUBFOLDER_NAME, { create: false });
      for (const ext of PREVIEW_IMAGE_EXTS) {
        const f = await tryGetFileFromDir(previewsDir, `${model.name}.${ext}`);
        if (f) return f;
      }
    } catch {
      // no _stlker_previews folder here
    }
  }

  // 2. Root _stlker_previews/<diskFolder>/<model.name>.*
  if (effectiveRoot) {
    try {
      let dir = await effectiveRoot.getDirectoryHandle(PREVIEW_SUBFOLDER_NAME, { create: false });
      if (diskFolder) {
        for (const part of diskFolder.split('/')) {
          dir = await dir.getDirectoryHandle(part, { create: false });
        }
      }
      for (const ext of PREVIEW_IMAGE_EXTS) {
        const f = await tryGetFileFromDir(dir, `${model.name}.${ext}`);
        if (f) return f;
      }
    } catch {
      // no root _stlker_previews match
    }
  }

  // 3. Sibling <model.name>.preview.*
  if (model.parentDirHandle) {
    for (const ext of PREVIEW_IMAGE_EXTS) {
      const f = await tryGetFileFromDir(model.parentDirHandle, `${model.name}.preview.${ext}`);
      if (f) return f;
    }
  }

  return null;
}

/**
 * Lists all generated preview image files inside `_previews` folders and `*.preview.*` files on disk.
 */
export async function listAllDiskPreviews(rootHandle) {
  if (!rootHandle) return [];
  const results = [];
  const imgExtRe = /\.(png|jpg|jpeg|webp)$/i;
  const siblingPreviewRe = /\.preview\.(png|jpg|jpeg|webp)$/i;

  async function collectInsidePreviewsDir(dirHandle, relDir, modelFolderHint) {
    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind === 'directory') {
        const nextRel = relDir ? `${relDir}/${name}` : name;
        const nextHint = modelFolderHint ? `${modelFolderHint}/${name}` : name;
        await collectInsidePreviewsDir(handle, nextRel, nextHint);
      } else if (handle.kind === 'file' && imgExtRe.test(name)) {
        try {
          const file = await handle.getFile();
          const modelName = name.slice(0, name.lastIndexOf('.'));
          results.push({
            name,
            modelName,
            baseName: modelName.includes('.') ? modelName.slice(0, modelName.lastIndexOf('.')) : modelName,
            relPath: relDir ? `${relDir}/${name}` : name,
            modelFolder: modelFolderHint,
            file,
            size: file.size,
            lastModified: file.lastModified,
            fileHandle: handle,
            parentDirHandle: dirHandle,
          });
        } catch {
          // skip unreadable
        }
      }
    }
  }

  async function walk(dirHandle, relDir) {
    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind === 'directory') {
        if (name === PREVIEW_SUBFOLDER_NAME) {
          const preRel = relDir ? `${relDir}/${name}` : name;
          await collectInsidePreviewsDir(handle, preRel, relDir);
        } else if (!IGNORED_DIRS.has(name) && !name.startsWith('.')) {
          const nextRel = relDir ? `${relDir}/${name}` : name;
          await walk(handle, nextRel);
        }
      } else if (handle.kind === 'file' && siblingPreviewRe.test(name)) {
        try {
          const file = await handle.getFile();
          const modelName = name.replace(siblingPreviewRe, '');
          results.push({
            name,
            modelName,
            baseName: modelName.includes('.') ? modelName.slice(0, modelName.lastIndexOf('.')) : modelName,
            relPath: relDir ? `${relDir}/${name}` : name,
            modelFolder: relDir,
            file,
            size: file.size,
            lastModified: file.lastModified,
            fileHandle: handle,
            parentDirHandle: dirHandle,
          });
        } catch {
          // skip unreadable
        }
      }
    }
  }

  await walk(rootHandle, '');
  return results;
}

/**
 * Deletes a single disk preview file after ensuring write permission on rootHandle.
 */
export async function deleteSingleDiskPreview(entry, rootHandle) {
  if (!entry?.parentDirHandle || !rootHandle) {
    throw new Error('Нет доступа для удаления файла.');
  }
  if (typeof rootHandle.queryPermission === 'function') {
    const status = await rootHandle.queryPermission({ mode: 'readwrite' });
    if (status !== 'granted' && typeof rootHandle.requestPermission === 'function') {
      const req = await rootHandle.requestPermission({ mode: 'readwrite' });
      if (req !== 'granted') throw new Error('Нет разрешения на изменение файлов.');
    }
  }
  await entry.parentDirHandle.removeEntry(entry.name);
}

let nextScannedModelId = 1;

/**
 * Scans a directory (or subdirectory) handle recursively, prefixing relative paths with `baseDiskFolder`.
 * Returns raw `{ models, folderSet }` for either a full root scan or a targeted single-folder refresh.
 */
export async function scanSubtreeHandle(targetDirHandle, baseDiskFolder = '') {
  const models = [];
  const folderSet = new Set([baseDiskFolder]);

  async function walk(dirHandle, relDir) {
    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind === 'directory') {
        if (IGNORED_DIRS.has(name) || name.startsWith('.')) continue;
        const nextRel = relDir ? `${relDir}/${name}` : name;
        folderSet.add(nextRel);
        await walk(handle, nextRel);
      } else if (handle.kind === 'file') {
        if (!isSupportedModel(name)) continue;
        try {
          const file = await handle.getFile();
          const ext = getExtension(name);
          const relPath = relDir ? `${relDir}/${name}` : name;
          models.push({
            id: `m_${nextScannedModelId++}`,
            name,
            baseName: ext === 'gcode.3mf' ? name.slice(0, -10) : name.slice(0, name.lastIndexOf('.')),
            ext,
            folder: relDir,
            relativePath: relPath,
            size: file.size,
            lastModified: file.lastModified,
            file,
            fileHandle: handle,
            parentDirHandle: dirHandle,
            thumbUrl: null,
            thumbBlob: null,
            stats: null,
            status: 'pending', // pending | rendering | ready | error
            error: null,
          });
        } catch (err) {
          console.warn(`Не удалось прочитать файл ${name}:`, err);
        }
      }
    }
  }

  await walk(targetDirHandle, baseDiskFolder);
  return { models, folderSet };
}

/**
 * Scans a directory selected via showDirectoryPicker().
 * Returns rootHandle, rootName, models[], and folder list.
 */
export async function scanDirectoryHandle(rootHandle) {
  const { models, folderSet } = await scanSubtreeHandle(rootHandle, '');

  return {
    rootName: rootHandle.name,
    rootHandle,
    canWriteDirectly: true,
    isDemo: false,
    models,
    folders: buildFolderList(models, folderSet),
  };
}

/**
 * Fallback scanner for browsers without File System Access API (Firefox/Safari).
 * Uses <input type="file" webkitdirectory> FileList.
 */
export function scanFileList(fileList) {
  const models = [];
  const folderSet = new Set(['']);
  let rootName = 'Выбранная папка';
  let idCounter = 1;

  for (const file of fileList) {
    const rawRel = file.webkitRelativePath || file.name;
    const parts = rawRel.split('/');
    if (parts.length > 1) {
      rootName = parts[0];
    }
    const innerParts = parts.length > 1 ? parts.slice(1) : parts;
    const fileName = innerParts[innerParts.length - 1];
    const dirParts = innerParts.slice(0, -1);

    // Skip ignored folders
    if (dirParts.some((d) => IGNORED_DIRS.has(d) || d.startsWith('.'))) {
      continue;
    }

    if (!isSupportedModel(fileName)) continue;

    // Register folder chain
    let accum = '';
    for (const d of dirParts) {
      accum = accum ? `${accum}/${d}` : d;
      folderSet.add(accum);
    }

    const relDir = dirParts.join('/');
    const relPath = relDir ? `${relDir}/${fileName}` : fileName;
    const ext = getExtension(fileName);

    models.push({
      id: `m_${idCounter++}`,
      name: fileName,
      baseName: ext === 'gcode.3mf' ? fileName.slice(0, -10) : fileName.slice(0, fileName.lastIndexOf('.')),
      ext,
      folder: relDir,
      relativePath: relPath,
      size: file.size,
      lastModified: file.lastModified,
      file,
      fileHandle: null,
      parentDirHandle: null,
      thumbUrl: null,
      thumbBlob: null,
      stats: null,
      status: 'pending',
      error: null,
    });
  }

  return {
    rootName,
    rootHandle: null,
    canWriteDirectly: false,
    isDemo: false,
    models,
    folders: buildFolderList(models, folderSet),
  };
}

export function buildFolderList(models, folderSet) {
  // Count models in each folder (including descendants)
  const counts = new Map();
  counts.set('', models.length);

  for (const m of models) {
    if (!m.folder) continue;
    const parts = m.folder.split('/');
    let accum = '';
    for (const p of parts) {
      accum = accum ? `${accum}/${p}` : p;
      counts.set(accum, (counts.get(accum) || 0) + 1);
    }
  }

  // Only keep folders that contain at least 1 model (plus root)
  const list = [];
  for (const path of folderSet) {
    const count = counts.get(path) || 0;
    if (path !== '' && count === 0) continue;
    const depth = path === '' ? 0 : path.split('/').length;
    const name = path === '' ? 'Все файлы' : path.split('/').pop();
    list.push({ path, name, depth, count });
  }

  list.sort((a, b) => {
    if (a.path === '') return -1;
    if (b.path === '') return 1;
    return a.path.localeCompare(b.path, 'ru');
  });

  return list;
}
