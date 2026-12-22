import {
  t,
  getCurrentLang,
  formatCountFiles,
  formatCountModels,
  formatCountPreviews,
  applyLanguageToDOM,
} from './i18n.js';
import {
  DEFAULT_SETTINGS,
  loadUserSettings,
  saveUserSettings,
  applyUserSettings,
} from './settings.js';
import {
  getFormatBadgeClass,
  getFormatAppsInfo,
  extractEmbeddedCadThumbnail,
  extract3MFMetadata,
  isPreviewOnlyFormat,
} from './formats.js';
import {
  supportsFileSystemAccess,
  scanDirectoryHandle,
  scanSubtreeHandle,
  scanFileList,
  buildFolderList,
  findExistingDiskPreview,
  listAllDiskPreviews,
  deleteSingleDiskPreview,
} from './scanner.js';
import {
  makeCacheKey,
  getCachedThumbnail,
  setCachedThumbnail,
  getCacheCount,
  getAllCachedThumbnails,
  deleteCachedThumbnail,
  saveLastSession,
  getLastSession,
  clearLastSession,
  clearCache,
} from './cache.js';
import { ThumbnailRenderer } from './renderer.js';
import { ModelViewer } from './viewer.js';
import {
  exportPreviews,
  cleanupGeneratedPreviews,
  triggerDownload,
} from './exporter.js';

// ---------- State ----------
const state = {
  roots: [],
  rootName: '',
  rootHandle: null,
  canWriteDirectly: false,
  writeLockedByUser: false,
  isDemo: false,
  models: [],
  folders: [],
  expandedFolders: new Set(),
  activeFolder: '',
  activeFormats: new Set(),
  searchQuery: '',
  sortBy: 'name-asc',
  selectedIds: new Set(),
  viewerModelId: null,
  renderRunId: 0,
  isExporting: false,
};

let _thumbRenderer = null;
function getThumbRenderer() {
  if (!_thumbRenderer) _thumbRenderer = new ThumbnailRenderer();
  return _thumbRenderer;
}
let modelViewer = null;

// ---------- DOM Elements ----------
const el = {
  btnOpenFolder: document.getElementById('btnOpenFolder'),
  btnExportModal: document.getElementById('btnExportModal'),
  btnLogModal: document.getElementById('btnLogModal'),
  logBadge: document.getElementById('logBadge'),
  btnGuideModal: document.getElementById('btnGuideModal'),
  btnSettingsModal: document.getElementById('btnSettingsModal'),
  btnQuickLang: document.getElementById('btnQuickLang'),
  quickLangLabel: document.getElementById('quickLangLabel'),
  btnSidebarTab: document.getElementById('btnSidebarTab'),
  sidebar: document.getElementById('sidebar'),
  sidebarResizer: document.getElementById('sidebarResizer'),
  btnWelcomeOpen: document.getElementById('btnWelcomeOpen'),
  btnResumeLastFolder: document.getElementById('btnResumeLastFolder'),
  resumeLastFolderText: document.getElementById('resumeLastFolderText'),
  fallbackFolderInput: document.getElementById('fallbackFolderInput'),

  folderTree: document.getElementById('folderTree'),
  formatChips: document.getElementById('formatChips'),
  btnResetFormats: document.getElementById('btnResetFormats'),
  btnDiskPreviewsRow: document.getElementById('btnDiskPreviewsRow'),
  btnSidebarClearDiskPreviews: document.getElementById('btnSidebarClearDiskPreviews'),
  diskPreviewInfo: document.getElementById('diskPreviewInfo'),
  diskPreviewSub: document.getElementById('diskPreviewSub'),
  cacheInfo: document.getElementById('cacheInfo'),
  cacheCountBadge: document.getElementById('cacheCountBadge'),
  cacheSessionSub: document.getElementById('cacheSessionSub'),
  btnSidebarClearCache: document.getElementById('btnSidebarClearCache'),
  btnPermissionsRow: document.getElementById('btnPermissionsRow'),
  permStatusDot: document.getElementById('permStatusDot'),
  permStatusText: document.getElementById('permStatusText'),
  permissionsModal: document.getElementById('permissionsModal'),
  permModalFolder: document.getElementById('permModalFolder'),
  permReadBadge: document.getElementById('permReadBadge'),
  permWriteBadge: document.getElementById('permWriteBadge'),
  btnRequestWritePerm: document.getElementById('btnRequestWritePerm'),
  btnRevokeWritePerm: document.getElementById('btnRevokeWritePerm'),
  btnForgetFolder: document.getElementById('btnForgetFolder'),
  permHowWriteItem: document.getElementById('permHowWriteItem'),
  btnClosePermModal: document.getElementById('btnClosePermModal'),
  btnDonePermModal: document.getElementById('btnDonePermModal'),

  toolbar: document.getElementById('toolbar'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
  cardSizeSlider: document.getElementById('cardSizeSlider'),
  btnSelectAll: document.getElementById('btnSelectAll'),

  progressBanner: document.getElementById('progressBanner'),
  progressText: document.getElementById('progressText'),
  progressCount: document.getElementById('progressCount'),
  progressFill: document.getElementById('progressFill'),

  selectionBar: document.getElementById('selectionBar'),
  selectionCount: document.getElementById('selectionCount'),
  btnExportSelected: document.getElementById('btnExportSelected'),
  btnClearSelection: document.getElementById('btnClearSelection'),

  welcomeScreen: document.getElementById('welcomeScreen'),
  galleryScroll: document.getElementById('galleryScroll'),
  breadcrumbs: document.getElementById('breadcrumbs'),
  btnRefreshFolder: document.getElementById('btnRefreshFolder'),
  subfoldersGrid: document.getElementById('subfoldersGrid'),
  galleryGrid: document.getElementById('galleryGrid'),
  loadMoreSentinel: document.getElementById('loadMoreSentinel'),
  noResults: document.getElementById('noResults'),

  // Viewer Modal
  viewerModal: document.getElementById('viewerModal'),
  viewerFormatBadge: document.getElementById('viewerFormatBadge'),
  viewerTitle: document.getElementById('viewerTitle'),
  viewerPath: document.getElementById('viewerPath'),
  btnViewerPrev: document.getElementById('btnViewerPrev'),
  btnViewerNext: document.getElementById('btnViewerNext'),
  btnCloseViewer: document.getElementById('btnCloseViewer'),
  viewerCanvasWrap: document.getElementById('viewerCanvasWrap'),
  viewerImageFallback: document.getElementById('viewerImageFallback'),
  viewerFallbackImg: document.getElementById('viewerFallbackImg'),
  viewerErrorState: document.getElementById('viewerErrorState'),
  viewerErrorTitle: document.getElementById('viewerErrorTitle'),
  viewerErrorMsg: document.getElementById('viewerErrorMsg'),
  viewerLoading: document.getElementById('viewerLoading'),
  btnToggleWireframe: document.getElementById('btnToggleWireframe'),
  btnToggleGrid: document.getElementById('btnToggleGrid'),
  btnToggleRotate: document.getElementById('btnToggleRotate'),
  btnResetCamera: document.getElementById('btnResetCamera'),
  btnCaptureAngle: document.getElementById('btnCaptureAngle'),
  infoFileSize: document.getElementById('infoFileSize'),
  infoFileDate: document.getElementById('infoFileDate'),
  infoDimensions: document.getElementById('infoDimensions'),
  infoTriangles: document.getElementById('infoTriangles'),
  infoMeshes: document.getElementById('infoMeshes'),
  gcodeLayerBar: document.getElementById('gcodeLayerBar'),
  gcodeLayerSlider: document.getElementById('gcodeLayerSlider'),
  gcodeLayerLabel: document.getElementById('gcodeLayerLabel'),
  btnGcodePlay: document.getElementById('btnGcodePlay'),
  gcodeMetaSection: document.getElementById('gcodeMetaSection'),
  gcPrintTime: document.getElementById('gcPrintTime'),
  gcMaterial: document.getElementById('gcMaterial'),
  gcFilament: document.getElementById('gcFilament'),
  gcPrinter: document.getElementById('gcPrinter'),
  gcLayerNozzle: document.getElementById('gcLayerNozzle'),
  gcTemps: document.getElementById('gcTemps'),
  gcLayersCount: document.getElementById('gcLayersCount'),
  threeMfMetaSection: document.getElementById('threeMfMetaSection'),
  threeMfMetaList: document.getElementById('threeMfMetaList'),
  btnSaveSinglePreview: document.getElementById('btnSaveSinglePreview'),
  btnDownloadSinglePng: document.getElementById('btnDownloadSinglePng'),

  // Export Modal
  exportModal: document.getElementById('exportModal'),
  btnCloseExport: document.getElementById('btnCloseExport'),
  btnCancelExport: document.getElementById('btnCancelExport'),
  btnStartExport: document.getElementById('btnStartExport'),
  scopeVisibleCount: document.getElementById('scopeVisibleCount'),
  scopeSelectedCount: document.getElementById('scopeSelectedCount'),
  scopeSelectedWrap: document.getElementById('scopeSelectedWrap'),
  scopeAllCount: document.getElementById('scopeAllCount'),
  exportSkipExisting: document.getElementById('exportSkipExisting'),
  exportModalTitle: document.getElementById('exportModalTitle'),
  exportWriteModeNote: document.getElementById('exportWriteModeNote'),
  exportProgress: document.getElementById('exportProgress'),
  exportProgressText: document.getElementById('exportProgressText'),
  exportProgressCount: document.getElementById('exportProgressCount'),
  exportProgressFill: document.getElementById('exportProgressFill'),

  // Disk Previews Modal
  diskPreviewsModal: document.getElementById('diskPreviewsModal'),
  diskPreviewsModalSummary: document.getElementById('diskPreviewsModalSummary'),
  diskPreviewsList: document.getElementById('diskPreviewsList'),
  btnCloseDiskPreviewsModal: document.getElementById('btnCloseDiskPreviewsModal'),
  btnDoneDiskPreviewsModal: document.getElementById('btnDoneDiskPreviewsModal'),
  btnClearAllDiskPreviewsModal: document.getElementById('btnClearAllDiskPreviewsModal'),

  // Cache Modal
  cacheModal: document.getElementById('cacheModal'),
  cacheModalSummary: document.getElementById('cacheModalSummary'),
  cacheList: document.getElementById('cacheList'),
  btnCloseCacheModal: document.getElementById('btnCloseCacheModal'),
  btnDoneCacheModal: document.getElementById('btnDoneCacheModal'),
  btnClearAllCacheModal: document.getElementById('btnClearAllCacheModal'),

  // Log Modal
  logModal: document.getElementById('logModal'),
  logModalSummary: document.getElementById('logModalSummary'),
  logList: document.getElementById('logList'),
  btnCloseLogModal: document.getElementById('btnCloseLogModal'),
  btnDoneLogModal: document.getElementById('btnDoneLogModal'),
  btnClearLog: document.getElementById('btnClearLog'),

  // Confirm Modal
  confirmModal: document.getElementById('confirmModal'),
  confirmModalTitle: document.getElementById('confirmModalTitle'),
  confirmModalMessage: document.getElementById('confirmModalMessage'),
  confirmModalDetail: document.getElementById('confirmModalDetail'),
  btnConfirmCancel: document.getElementById('btnConfirmCancel'),
  btnConfirmOk: document.getElementById('btnConfirmOk'),

  // Format Info Modal
  formatInfoModal: document.getElementById('formatInfoModal'),
  formatInfoBadge: document.getElementById('formatInfoBadge'),
  formatInfoTitle: document.getElementById('formatInfoTitle'),
  formatInfoDesc: document.getElementById('formatInfoDesc'),
  formatAppsList: document.getElementById('formatAppsList'),
  btnCloseFormatInfo: document.getElementById('btnCloseFormatInfo'),
  btnDoneFormatInfo: document.getElementById('btnDoneFormatInfo'),

  // Settings Modal
  settingsModal: document.getElementById('settingsModal'),
  btnCloseSettings: document.getElementById('btnCloseSettings'),
  btnDoneSettings: document.getElementById('btnDoneSettings'),
  btnResetSettings: document.getElementById('btnResetSettings'),
  accentSwatches: document.getElementById('accentSwatches'),
  settingCustomAccent: document.getElementById('settingCustomAccent'),

  // User Guide Modal
  guideModal: document.getElementById('guideModal'),
  btnCloseGuide: document.getElementById('btnCloseGuide'),
  btnDoneGuide: document.getElementById('btnDoneGuide'),

  // Browser Info Pill & Modal
  btnBrowserBadge: document.getElementById('btnBrowserBadge'),
  browserPillDot: document.getElementById('browserPillDot'),
  browserPillName: document.getElementById('browserPillName'),
  browserInfoModal: document.getElementById('browserInfoModal'),
  browserModalSubtitle: document.getElementById('browserModalSubtitle'),
  browserCapList: document.getElementById('browserCapList'),
  browserNotesBox: document.getElementById('browserNotesBox'),
  btnCloseBrowserModal: document.getElementById('btnCloseBrowserModal'),
  btnDoneBrowserModal: document.getElementById('btnDoneBrowserModal'),

  toastContainer: document.getElementById('toastContainer'),
};

// ---------- Helpers ----------
function pluralRu(n, one, few, many) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

function humanizeRenderError(err, ext) {
  const raw = err?.message || String(err || '');
  if (!raw) return 'Неизвестная ошибка при чтении файла';
  if (/USDC/i.test(raw)) return raw;
  if (/Внутри|не найдено|Не удалось|поддерживается/i.test(raw)) return raw;
  if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) {
    return `Не удалось загрузить модуль для .${ext.toUpperCase()} (проверьте интернет)`;
  }
  if (/RangeError|Invalid typed array|out of memory|allocation/i.test(raw)) {
    return 'Файл слишком большой или повреждён (нехватка памяти)';
  }
  if (/Invalid|Unexpected|SyntaxError|parse/i.test(raw)) {
    return `Повреждённый или нестандартный файл .${ext.toUpperCase()} (${raw})`;
  }
  return raw;
}

function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const activityLog = [];
const MAX_LOG_ENTRIES = 200;

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function L(ru, en) {
  return { __i18n: true, ru, en };
}

function resolveLocalized(val) {
  if (val && typeof val === 'object' && val.__i18n) {
    return getCurrentLang() === 'en' ? val.en : val.ru;
  }
  return val == null ? '' : String(val);
}

function recordLog(message, type = 'info', detail = '') {
  activityLog.unshift({
    id: Date.now() + Math.random(),
    time: Date.now(),
    type,
    message,
    detail,
  });
  if (activityLog.length > MAX_LOG_ENTRIES) {
    activityLog.length = MAX_LOG_ENTRIES;
  }
  el.logBadge.textContent = String(activityLog.length);
  el.logBadge.hidden = activityLog.length === 0;
  if (!el.logModal.hidden) {
    renderLogModalList();
  }
}

function showToast(message, type = 'info', detail = '') {
  recordLog(message, type, detail);

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = resolveLocalized(message);
  toast.title = getCurrentLang() === 'en' ? 'Click to open activity log' : 'Нажмите, чтобы открыть журнал событий';
  toast.addEventListener('click', openLogModal);
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s';
    setTimeout(() => toast.remove(), 260);
  }, 3800);
}

// ---------- Custom Confirm Modal ----------
let confirmResolver = null;

function showConfirmModal({ title, message, detail = '', confirmText = 'Удалить' }) {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    el.confirmModalTitle.textContent = title;
    el.confirmModalMessage.textContent = message;
    el.confirmModalDetail.textContent = detail;
    el.confirmModalDetail.hidden = !detail;
    el.btnConfirmOk.textContent = confirmText;
    el.confirmModal.hidden = false;
  });
}

function resolveConfirmModal(result) {
  el.confirmModal.hidden = true;
  if (confirmResolver) {
    const fn = confirmResolver;
    confirmResolver = null;
    fn(result);
  }
}

el.btnConfirmCancel.addEventListener('click', () => resolveConfirmModal(false));
el.btnConfirmOk.addEventListener('click', () => resolveConfirmModal(true));
el.confirmModal.addEventListener('click', (e) => {
  if (e.target === el.confirmModal) resolveConfirmModal(false);
});

// ---------- User Settings ----------
let userSettings = loadUserSettings();
applyUserSettings(userSettings);

function syncSettingsUI() {
  const langRadio = document.querySelector(`input[name="settingLang"][value="${userSettings.lang}"]`);
  if (langRadio) langRadio.checked = true;
  if (el.quickLangLabel) el.quickLangLabel.textContent = (userSettings.lang || 'ru').toUpperCase();

  const themeRadio = document.querySelector(`input[name="settingTheme"][value="${userSettings.theme}"]`);
  if (themeRadio) themeRadio.checked = true;

  const fontRadio = document.querySelector(`input[name="settingFont"][value="${userSettings.fontFamily}"]`);
  if (fontRadio) fontRadio.checked = true;

  const scaleRadio = document.querySelector(`input[name="settingFontScale"][value="${userSettings.fontScale}"]`);
  if (scaleRadio) scaleRadio.checked = true;

  const radRadio = document.querySelector(`input[name="settingRadius"][value="${userSettings.radius}"]`);
  if (radRadio) radRadio.checked = true;

  el.settingCustomAccent.value = userSettings.accent;
  el.accentSwatches.querySelectorAll('.accent-swatch').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color.toLowerCase() === userSettings.accent.toLowerCase());
  });
}

function updateUserSetting(patch) {
  userSettings = { ...userSettings, ...patch };
  applyUserSettings(userSettings);
  saveUserSettings(userSettings);
  syncSettingsUI();
  if ('lang' in patch) {
    refreshCacheInfo(false);
    refreshPermissionsUI();
    refreshBrowserBadgeUI();
    if (!el.browserInfoModal.hidden) renderBrowserInfoModalContent();
    if (!el.logModal.hidden) renderLogModalList();
    initLastSessionButton();
    if (state.roots.length > 0) {
      renderSidebar();
      renderGallery();
      updateSelectionBar();
    }
  }
}

function openSettingsModal() {
  syncSettingsUI();
  el.settingsModal.hidden = false;
}

function closeSettingsModal() {
  el.settingsModal.hidden = true;
}

el.btnQuickLang.addEventListener('click', () => {
  const next = userSettings.lang === 'en' ? 'ru' : 'en';
  updateUserSetting({ lang: next });
});

syncSettingsUI();

el.btnSettingsModal.addEventListener('click', openSettingsModal);
el.btnCloseSettings.addEventListener('click', closeSettingsModal);
el.btnDoneSettings.addEventListener('click', closeSettingsModal);
el.settingsModal.addEventListener('click', (e) => {
  if (e.target === el.settingsModal) closeSettingsModal();
});

document.querySelectorAll('input[name="settingLang"]').forEach((r) => {
  r.addEventListener('change', (e) => updateUserSetting({ lang: e.target.value }));
});
document.querySelectorAll('input[name="settingTheme"]').forEach((r) => {
  r.addEventListener('change', (e) => updateUserSetting({ theme: e.target.value }));
});
document.querySelectorAll('input[name="settingFont"]').forEach((r) => {
  r.addEventListener('change', (e) => updateUserSetting({ fontFamily: e.target.value }));
});
document.querySelectorAll('input[name="settingFontScale"]').forEach((r) => {
  r.addEventListener('change', (e) => updateUserSetting({ fontScale: e.target.value }));
});
document.querySelectorAll('input[name="settingRadius"]').forEach((r) => {
  r.addEventListener('change', (e) => updateUserSetting({ radius: e.target.value }));
});

el.accentSwatches.querySelectorAll('.accent-swatch').forEach((btn) => {
  btn.addEventListener('click', () => updateUserSetting({ accent: btn.dataset.color }));
});
el.settingCustomAccent.addEventListener('input', (e) => {
  updateUserSetting({ accent: e.target.value });
});

el.btnResetSettings.addEventListener('click', () => {
  userSettings = { ...DEFAULT_SETTINGS };
  applyUserSettings(userSettings);
  saveUserSettings(userSettings);
  syncSettingsUI();
  showToast(L('Настройки оформления сброшены по умолчанию.', 'Appearance settings reset to defaults.'));
});

// ---------- Sidebar Resize & Collapse ----------
const SIDEBAR_STORAGE_KEY = 'stlker-sidebar-v1';
const SIDEBAR_MIN = 190;
const SIDEBAR_MAX = 480;
const SIDEBAR_DEFAULT = 268;

let sidebarState = { width: SIDEBAR_DEFAULT, collapsed: false };
try {
  const saved = JSON.parse(localStorage.getItem(SIDEBAR_STORAGE_KEY) || 'null');
  if (saved) {
    sidebarState = {
      width: Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Number(saved.width) || SIDEBAR_DEFAULT)),
      collapsed: Boolean(saved.collapsed),
    };
  }
} catch {
  // ignore
}

function applySidebarState() {
  document.documentElement.style.setProperty('--sidebar-width', `${sidebarState.width}px`);
  el.sidebar.classList.toggle('collapsed', sidebarState.collapsed);
  el.btnSidebarTab.title = sidebarState.collapsed
    ? 'Показать левую панель (Ctrl+B)'
    : 'Скрыть левую панель (Ctrl+B)';
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, JSON.stringify(sidebarState));
  } catch {
    // ignore
  }
}

function toggleSidebar() {
  sidebarState.collapsed = !sidebarState.collapsed;
  applySidebarState();
}

applySidebarState();

el.btnSidebarTab.addEventListener('click', toggleSidebar);

let isDraggingSidebar = false;
el.sidebarResizer.addEventListener('mousedown', (e) => {
  e.preventDefault();
  isDraggingSidebar = true;
  el.sidebarResizer.classList.add('dragging');
  document.body.classList.add('resizing-sidebar');
});

window.addEventListener('mousemove', (e) => {
  if (!isDraggingSidebar) return;
  if (e.clientX < 110) {
    sidebarState.collapsed = true;
    applySidebarState();
    return;
  }
  sidebarState.collapsed = false;
  sidebarState.width = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(e.clientX)));
  applySidebarState();
});

window.addEventListener('mouseup', () => {
  if (!isDraggingSidebar) return;
  isDraggingSidebar = false;
  el.sidebarResizer.classList.remove('dragging');
  document.body.classList.remove('resizing-sidebar');
});

el.sidebarResizer.addEventListener('dblclick', () => {
  sidebarState.width = SIDEBAR_DEFAULT;
  sidebarState.collapsed = false;
  applySidebarState();
});

function isDirectWriteAllowed() {
  return Boolean(state.canWriteDirectly && state.rootHandle && !state.writeLockedByUser);
}

// ---------- Folder Permissions UI ----------
async function queryWritePermissionState() {
  if (!state.canWriteDirectly || !state.rootHandle) return 'unsupported';
  if (state.writeLockedByUser) return 'locked';
  if (typeof state.rootHandle.queryPermission === 'function') {
    try {
      return await state.rootHandle.queryPermission({ mode: 'readwrite' }); // 'granted' | 'prompt' | 'denied'
    } catch {
      return 'prompt';
    }
  }
  return 'prompt';
}

async function refreshPermissionsUI() {
  if (!state.rootName) {
    el.btnPermissionsRow.hidden = true;
    return;
  }

  el.btnPermissionsRow.hidden = false;
  const writeState = await queryWritePermissionState();

  el.permStatusDot.classList.remove('rw', 'zip');
  if (writeState === 'granted') {
    el.permStatusDot.classList.add('rw');
    el.permStatusText.textContent = t('permReadWrite');
  } else if (writeState === 'unsupported') {
    el.permStatusDot.classList.add('zip');
    el.permStatusText.textContent = t('permZipOnly');
  } else {
    el.permStatusText.textContent = t('permReadOnly');
  }

  if (!el.permissionsModal.hidden) {
    renderPermissionsModal(writeState);
  }
}

function renderPermissionsModal(writeState) {
  el.permModalFolder.textContent = t('permOpenFolderLabel', { name: state.rootName });
  el.permWriteBadge.classList.remove('perm-ok', 'perm-zip');
  const en = getCurrentLang() === 'en';

  if (writeState === 'granted') {
    el.permWriteBadge.textContent = t('permBadgeAllowed');
    el.permWriteBadge.classList.add('perm-ok');
    el.btnRequestWritePerm.hidden = true;
    el.btnRevokeWritePerm.hidden = false;
    el.permHowWriteItem.innerHTML = en
      ? '<strong>Disable writing:</strong> switches STLker into read-only mode — no files can be created or deleted on disk (exports use ZIP).'
      : '<strong>Запретить запись:</strong> мгновенно переводит STLker в режим «только чтение» — программа не сможет создавать или удалять файлы на диске (экспорт будет идти через ZIP).';
  } else if (writeState === 'unsupported') {
    el.permWriteBadge.textContent = t('permBadgeZipOnly');
    el.permWriteBadge.classList.add('perm-zip');
    el.btnRequestWritePerm.hidden = true;
    el.btnRevokeWritePerm.hidden = true;
    el.permHowWriteItem.innerHTML = en
      ? '<strong>ZIP only:</strong> this browser does not support direct local folder writing, so previews are downloaded as <code>_stlker_previews.zip</code>.'
      : '<strong>Только ZIP:</strong> этот браузер не поддерживает прямую запись в локальные папки, поэтому превью скачиваются архивом <code>_stlker_previews.zip</code>.';
  } else if (writeState === 'locked') {
    el.permWriteBadge.textContent = t('permBadgeLocked');
    el.btnRequestWritePerm.hidden = false;
    el.btnRequestWritePerm.textContent = t('btnAllowWrite');
    el.btnRevokeWritePerm.hidden = true;
    el.permHowWriteItem.innerHTML = en
      ? '<strong>Allow writing:</strong> enables saving and deleting previews directly inside <code>_stlker_previews</code> subfolders on your disk.'
      : '<strong>Разрешить запись:</strong> включит сохранение и удаление превью напрямую в подпапках <code>_stlker_previews</code> на вашем диске.';
  } else if (writeState === 'denied') {
    el.permWriteBadge.textContent = t('permBadgeDenied');
    el.btnRequestWritePerm.hidden = false;
    el.btnRequestWritePerm.textContent = t('btnRetryWrite');
    el.btnRevokeWritePerm.hidden = true;
    el.permHowWriteItem.innerHTML = en
      ? '<strong>Request write access again:</strong> prompts the browser again to allow saving images into <code>_stlker_previews</code> on disk.'
      : '<strong>Запросить запись повторно:</strong> повторно покажет запрос браузера на сохранение картинок в <code>_stlker_previews</code> на диске.';
  } else {
    el.permWriteBadge.textContent = t('permBadgeNotGranted');
    el.btnRequestWritePerm.hidden = false;
    el.btnRequestWritePerm.textContent = t('btnAllowWrite');
    el.btnRevokeWritePerm.hidden = true;
    el.permHowWriteItem.innerHTML = en
      ? '<strong>Allow writing:</strong> lets STLker save and delete preview images directly inside <code>_stlker_previews</code> subfolders on disk.'
      : '<strong>Разрешить запись:</strong> даёт STLker право сохранять и удалять картинки-превью напрямую в подпапках <code>_stlker_previews</code> на вашем диске.';
  }
}

async function openPermissionsModal() {
  const writeState = await queryWritePermissionState();
  renderPermissionsModal(writeState);
  el.permissionsModal.hidden = false;
}

function closePermissionsModal() {
  el.permissionsModal.hidden = true;
}

el.btnPermissionsRow.addEventListener('click', openPermissionsModal);
el.btnClosePermModal.addEventListener('click', closePermissionsModal);
el.btnDonePermModal.addEventListener('click', closePermissionsModal);
el.permissionsModal.addEventListener('click', (e) => {
  if (e.target === el.permissionsModal) closePermissionsModal();
});

el.btnRequestWritePerm.addEventListener('click', async () => {
  if (!state.rootHandle || typeof state.rootHandle.requestPermission !== 'function') return;
  try {
    state.writeLockedByUser = false;
    const res = await state.rootHandle.requestPermission({ mode: 'readwrite' });
    await refreshPermissionsUI();
    if (res === 'granted') {
      const rn = state.rootName;
      showToast(
        L('Права на запись выданы', 'Write permission granted'),
        'success',
        L(
          `Теперь STLker может сохранять и удалять превью в _stlker_previews внутри «${rn}».`,
          `STLker can now save and delete previews in _stlker_previews inside "${rn}".`
        )
      );
    } else {
      showToast(
        L('Запись не разрешена', 'Write permission not granted'),
        'info',
        L(
          'Вы всё равно можете просматривать модели и сохранять превью через ZIP-архив.',
          'You can still view models and save previews as a ZIP archive.'
        )
      );
    }
  } catch (err) {
    showToast(
      L(`Не удалось запросить права: ${err.message}`, `Failed to request permissions: ${err.message}`),
      'error'
    );
  }
});

el.btnRevokeWritePerm.addEventListener('click', async () => {
  state.writeLockedByUser = true;
  await refreshPermissionsUI();
  showToast(
    L('Включён режим «Только чтение»', 'Read-only mode enabled'),
    'info',
    L(
      'STLker заблокировал запись и удаление файлов на диске. Экспорт превью будет идти через ZIP.',
      'STLker has disabled disk writes and deletions. Previews will export as ZIP.'
    )
  );
});

el.btnForgetFolder.addEventListener('click', async () => {
  await clearLastSession();
  savedLastSession = null;
  el.btnResumeLastFolder.hidden = true;
  closePermissionsModal();

  // Reset workspace back to clean welcome screen
  cancelPendingRenderQueue();
  revokeAllThumbUrls();
  state.roots = [];
  state.rootName = '';
  state.rootHandle = null;
  state.canWriteDirectly = false;
  state.writeLockedByUser = false;
  state.models = [];
  state.folders = [];
  state.activeFolder = '';
  state.selectedIds.clear();

  el.toolbar.hidden = true;
  el.galleryScroll.hidden = true;
  el.welcomeScreen.hidden = false;
  el.btnExportModal.disabled = true;
  el.btnPermissionsRow.hidden = true;
  el.folderTree.innerHTML = initialEmptyTreeHTML;
  refreshCacheInfo();
  showToast(
    L('Сохранённая папка забыта', 'Saved folder forgotten'),
    'info',
    L('Ссылка на папку удалена из памяти браузера.', 'Folder reference removed from browser storage.')
  );
});

// ---------- User Guide Modal ----------
function openGuideModal() {
  el.guideModal.hidden = false;
}

function closeGuideModal() {
  el.guideModal.hidden = true;
}

el.btnGuideModal.addEventListener('click', openGuideModal);
el.btnCloseGuide.addEventListener('click', closeGuideModal);
el.btnDoneGuide.addEventListener('click', closeGuideModal);
el.guideModal.addEventListener('click', (e) => {
  if (e.target === el.guideModal) closeGuideModal();
});

document.querySelectorAll('#guideNav .guide-nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.guideTab;
    document.querySelectorAll('#guideNav .guide-nav-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    document.querySelectorAll('#guideModal .guide-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.dataset.guidePane === tab);
    });
  });
});

// ---------- Format Info Modal ----------
function openFormatInfoModal(ext) {
  const info = getFormatAppsInfo(ext);
  el.formatInfoBadge.className = `fmt-pill ${getFormatBadgeClass(ext)}`;
  el.formatInfoBadge.textContent = ext.toUpperCase();
  el.formatInfoTitle.textContent = info.title;
  el.formatInfoDesc.textContent = info.desc;

  el.formatAppsList.innerHTML = '';
  for (const app of info.apps) {
    const row = document.createElement('div');
    row.className = 'app-item';
    const nameEl = document.createElement('span');
    nameEl.className = 'app-item-name';
    nameEl.textContent = app.name;
    const tagEl = document.createElement('span');
    tagEl.className = 'app-item-tag';
    tagEl.textContent = app.tag;
    row.append(nameEl, tagEl);
    el.formatAppsList.appendChild(row);
  }

  el.formatInfoModal.hidden = false;
}

function closeFormatInfoModal() {
  el.formatInfoModal.hidden = true;
}

el.btnCloseFormatInfo.addEventListener('click', closeFormatInfoModal);
el.btnDoneFormatInfo.addEventListener('click', closeFormatInfoModal);
el.formatInfoModal.addEventListener('click', (e) => {
  if (e.target === el.formatInfoModal) closeFormatInfoModal();
});
el.viewerFormatBadge.title = 'Нажмите, чтобы узнать, чем открыть этот формат';
el.viewerFormatBadge.addEventListener('click', () => {
  const model = state.models.find((m) => m.id === state.viewerModelId);
  if (model) openFormatInfoModal(model.ext);
});

function openLogModal() {
  el.logModal.hidden = false;
  renderLogModalList();
}

function closeLogModal() {
  el.logModal.hidden = true;
}

function renderLogModalList() {
  el.logModalSummary.textContent = t('logModalSummary', { n: activityLog.length });
  el.btnClearLog.disabled = activityLog.length === 0;
  el.logList.innerHTML = '';

  if (activityLog.length === 0) {
    el.logList.innerHTML = `<div class="cache-empty">${t('logModalEmpty')}</div>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const entry of activityLog) {
    const item = document.createElement('div');
    item.className = `log-entry ${entry.type}`;

    const head = document.createElement('div');
    head.className = 'log-entry-head';

    const title = document.createElement('div');
    title.className = 'log-entry-title';
    title.textContent = resolveLocalized(entry.message);

    const time = document.createElement('div');
    time.className = 'log-entry-time';
    time.textContent = formatTime(entry.time);

    head.append(title, time);
    item.appendChild(head);

    const detailText = resolveLocalized(entry.detail);
    if (detailText) {
      const detail = document.createElement('div');
      detail.className = 'log-entry-detail';
      detail.textContent = detailText;
      item.appendChild(detail);
    }

    fragment.appendChild(item);
  }

  el.logList.appendChild(fragment);
}

async function listAllWorkspaceDiskPreviews() {
  const all = [];
  for (const r of state.roots) {
    if (!r.handle) continue;
    try {
      const items = await listAllDiskPreviews(r.handle);
      for (const it of items) {
        it.rootHandle = r.handle;
        it.rootId = r.id;
        it.rootName = r.name;
        it.virtualModelFolder = it.modelFolder ? `${r.id}/${it.modelFolder}` : r.id;
        all.push(it);
      }
    } catch {
      // skip unreadable root
    }
  }
  return all;
}

let cachedDiskPreviewCount = 0;

async function refreshCacheInfo(rescanDisk = false) {
  const fromDiskLoaded = state.models.filter((m) => m.thumbSource === 'disk').length;
  const fromCache = state.models.filter((m) => m.thumbSource === 'cache').length;
  const totalInDb = await getCacheCount();

  if (rescanDisk) {
    if (state.roots.some((r) => r.handle)) {
      try {
        const diskItems = await listAllWorkspaceDiskPreviews();
        cachedDiskPreviewCount = diskItems.length;
        if (cachedDiskPreviewCount === 0) {
          for (const m of state.models) {
            if (m.thumbSource === 'disk') m.thumbSource = 'rendered';
          }
        }
      } catch {
        cachedDiskPreviewCount = fromDiskLoaded;
      }
    } else {
      cachedDiskPreviewCount = fromDiskLoaded;
    }
  }
  const hasDiskHandle = state.roots.some((r) => r.handle);
  const currentDiskLoaded = state.models.filter((m) => m.thumbSource === 'disk').length;
  const totalDiskPreviews = hasDiskHandle ? cachedDiskPreviewCount : currentDiskLoaded;

  el.diskPreviewInfo.textContent = String(totalDiskPreviews);
  el.diskPreviewSub.textContent =
    totalDiskPreviews > 0
      ? currentDiskLoaded > 0
        ? t('statusInFolder', { n: Math.min(currentDiskLoaded, totalDiskPreviews) })
        : t('statusClickView')
      : t('statusEmpty');

  el.cacheCountBadge.textContent = String(totalInDb);
  el.cacheSessionSub.textContent =
    fromCache > 0
      ? t('statusInFolder', { n: fromCache })
      : totalInDb > 0
        ? t('statusClickView')
        : t('statusEmpty');
}

function revokeAllThumbUrls() {
  for (const m of state.models) {
    if (m.thumbUrl) {
      URL.revokeObjectURL(m.thumbUrl);
      m.thumbUrl = null;
    }
  }
}

// ---------- Workspace Loading (Multi-Folder) ----------
let rootIdCounter = 1;
let pendingAppendFolder = false;
const initialEmptyTreeHTML = el.folderTree.innerHTML;

function prepareRootFromWorkspace(workspace) {
  const rootId = `r${rootIdCounter++}`;
  const root = {
    id: rootId,
    name: workspace.rootName,
    handle: workspace.rootHandle,
    canWriteDirectly: workspace.canWriteDirectly,
  };

  const models = workspace.models.map((m) => ({
    ...m,
    id: `${rootId}_${m.id}`,
    rootId,
    rootName: workspace.rootName,
    rootHandle: workspace.rootHandle,
    diskFolder: m.folder,
    folder: m.folder ? `${rootId}/${m.folder}` : rootId,
  }));

  const folders = workspace.folders.map((f) => ({
    ...f,
    rootId,
    isRoot: f.path === '',
    name: f.path === '' ? workspace.rootName : f.name,
    path: f.path ? `${rootId}/${f.path}` : rootId,
  }));

  return { root, models, folders };
}

function persistCurrentSession() {
  const handleRoots = state.roots.filter((r) => r.handle);
  if (handleRoots.length === 0) return;
  const activeRootId = state.activeFolder ? state.activeFolder.split('/')[0] : '';
  const activeIdx = Math.max(0, handleRoots.findIndex((r) => r.id === activeRootId));
  const diskSub = state.activeFolder.includes('/')
    ? state.activeFolder.slice(state.activeFolder.indexOf('/') + 1)
    : '';
  saveLastSession(handleRoots, activeIdx, diskSub);
}

function syncPrimaryRootFromActive() {
  const activeRootId = state.activeFolder ? state.activeFolder.split('/')[0] : '';
  const root = state.roots.find((r) => r.id === activeRootId) || state.roots[0] || null;
  state.rootName = root ? root.name : '';
  state.rootHandle = root ? root.handle : null;
  state.canWriteDirectly = state.roots.some((r) => r.canWriteDirectly && r.handle);
}

async function handleOpenFolder(append = false) {
  pendingAppendFolder = Boolean(append);
  if (supportsFileSystemAccess()) {
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
      showToast(L(`Сканирование папки «${dirHandle.name}»...`, `Scanning folder "${dirHandle.name}"...`));
      if (append && state.roots.length > 0) {
        // Prevent adding the exact same folder twice
        for (const r of state.roots) {
          if (r.handle && typeof r.handle.isSameEntry === 'function') {
            try {
              if (await r.handle.isSameEntry(dirHandle)) {
                navigateToFolder(r.id);
                showToast(L(`Папка «${r.name}» уже открыта`, `Folder "${r.name}" is already open`));
                return;
              }
            } catch {
              // ignore
            }
          }
        }
        const workspace = await scanDirectoryHandle(dirHandle);
        addFolderToWorkspace(workspace);
      } else {
        const workspace = await scanDirectoryHandle(dirHandle);
        loadWorkspace(workspace);
      }
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.warn('showDirectoryPicker недоступен, переключаюсь на fallback:', err);
    }
  }
  el.fallbackFolderInput.value = '';
  el.fallbackFolderInput.click();
}

function handleFallbackFolderChange(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;
  const workspace = scanFileList(files);
  if (pendingAppendFolder && state.roots.length > 0) {
    addFolderToWorkspace(workspace);
  } else {
    loadWorkspace(workspace);
  }
  pendingAppendFolder = false;
}

function loadWorkspace(workspace, initialDiskFolder = '') {
  state.renderRunId++;
  renderQueue.length = 0;
  queuedIds.clear();
  isQueueRunning = false;
  queueBatchDone = 0;
  queueBatchTotal = 0;
  el.progressBanner.hidden = true;
  revokeAllThumbUrls();

  const { root, models, folders } = prepareRootFromWorkspace(workspace);
  state.roots = [root];
  state.models = models;
  state.folders = folders;
  state.isDemo = false;

  const targetVirtual = initialDiskFolder ? `${root.id}/${initialDiskFolder}` : root.id;
  const folderExists = folders.some((f) => f.path === targetVirtual);
  state.activeFolder = folderExists ? targetVirtual : root.id;
  state.expandedFolders = new Set([root.id]);
  if (state.activeFolder !== root.id) {
    let acc = '';
    for (const part of state.activeFolder.split('/')) {
      acc = acc ? `${acc}/${part}` : part;
      state.expandedFolders.add(acc);
    }
  }
  state.activeFormats.clear();
  state.searchQuery = '';
  state.selectedIds.clear();
  syncPrimaryRootFromActive();
  persistCurrentSession();

  el.searchInput.value = '';
  el.welcomeScreen.hidden = true;
  el.toolbar.hidden = false;
  el.galleryScroll.hidden = false;
  el.btnExportModal.disabled = state.models.length === 0;

  renderSidebar();
  renderGallery();
  updateSelectionBar();
  refreshCacheInfo(true);
  refreshPermissionsUI();

  if (state.models.length === 0) {
    showToast(
      L('В выбранной папке не найдено поддерживаемых 3D-файлов.', 'No supported 3D files found in the selected folder.'),
      'error',
      L(
        'Поддерживаются форматы: STL, 3MF, GCODE.3MF, GCODE, STEP, 3DM, OBJ, GLB, FBX, PLY, DAE, USDZ, F3D, IPT, SLDPRT, M3D.',
        'Supported formats: STL, 3MF, GCODE.3MF, GCODE, STEP, 3DM, OBJ, GLB, FBX, PLY, DAE, USDZ, F3D, IPT, SLDPRT, M3D.'
      )
    );
  } else {
    const subCount = Math.max(0, folders.length - 1);
    recordLog(
      L(`Открыта папка «${root.name}»`, `Opened folder "${root.name}"`),
      'success',
      L(
        `Найдено ${models.length} 3D-моделей (подпапок: ${subCount}). ${root.canWriteDirectly ? 'Доступна прямая запись в _stlker_previews.' : 'Режим чтения (экспорт через ZIP).'}`,
        `Found ${models.length} 3D models (subfolders: ${subCount}). ${root.canWriteDirectly ? 'Direct write to _stlker_previews available.' : 'Read-only mode (ZIP export).'}`
      )
    );
  }
}

function addFolderToWorkspace(workspace) {
  const { root, models, folders } = prepareRootFromWorkspace(workspace);
  state.roots.push(root);
  state.models.push(...models);
  state.folders.push(...folders);
  state.expandedFolders.add(root.id);
  state.activeFolder = root.id;
  state.activeFormats.clear();
  syncPrimaryRootFromActive();
  persistCurrentSession();

  el.btnExportModal.disabled = state.models.length === 0;
  cancelPendingRenderQueue();
  renderSidebar();
  renderGallery();
  updateSelectionBar();
  refreshCacheInfo(true);
  refreshPermissionsUI();

  showToast(
    L(
      `Добавлена папка «${root.name}» (${models.length} ${pluralRu(models.length, 'модель', 'модели', 'моделей')})`,
      `Added folder "${root.name}" (${models.length} ${models.length === 1 ? 'model' : 'models'})`
    ),
    'success',
    L(
      `Всего открыто папок: ${state.roots.length}, моделей: ${state.models.length}.`,
      `Total open folders: ${state.roots.length}, models: ${state.models.length}.`
    )
  );
}

function removeRootFromWorkspace(rootId) {
  const root = state.roots.find((r) => r.id === rootId);
  if (!root) return;

  cancelPendingRenderQueue();
  for (const m of state.models) {
    if (m.rootId === rootId) {
      if (m.thumbUrl) URL.revokeObjectURL(m.thumbUrl);
      state.selectedIds.delete(m.id);
    }
  }

  state.roots = state.roots.filter((r) => r.id !== rootId);
  state.models = state.models.filter((m) => m.rootId !== rootId);
  state.folders = state.folders.filter((f) => f.rootId !== rootId);

  if (state.roots.length === 0) {
    clearLastSession();
    state.rootName = '';
    state.rootHandle = null;
    state.canWriteDirectly = false;
    state.activeFolder = '';
    el.toolbar.hidden = true;
    el.galleryScroll.hidden = true;
    el.welcomeScreen.hidden = false;
    el.btnExportModal.disabled = true;
    el.btnPermissionsRow.hidden = true;
    el.folderTree.innerHTML = initialEmptyTreeHTML;
    updateSelectionBar();
    refreshCacheInfo();
    showToast(L(`Папка «${root.name}» закрыта`, `Folder "${root.name}" closed`));
    return;
  }

  if (state.activeFolder === rootId || state.activeFolder.startsWith(`${rootId}/`)) {
    state.activeFolder = state.roots[0].id;
  }
  syncPrimaryRootFromActive();
  persistCurrentSession();
  el.btnExportModal.disabled = state.models.length === 0;
  renderSidebar();
  renderGallery();
  updateSelectionBar();
  refreshCacheInfo(true);
  refreshPermissionsUI();
  showToast(L(`Папка «${root.name}» убрана из списка`, `Folder "${root.name}" removed from list`));
}

const refreshingFolders = new Set();

function rebuildFoldersForRoot(rootId, extraDiskFolders = null) {
  const root = state.roots.find((r) => r.id === rootId);
  if (!root) return;

  const rootModels = [];
  const folderSet = new Set(['']);
  if (extraDiskFolders) {
    for (const df of extraDiskFolders) folderSet.add(df);
  }
  for (const m of state.models) {
    if (m.rootId !== rootId) continue;
    const df = m.diskFolder || '';
    rootModels.push({ folder: df });
    if (df) {
      let acc = '';
      for (const p of df.split('/')) {
        acc = acc ? `${acc}/${p}` : p;
        folderSet.add(acc);
      }
    }
  }

  const rebuilt = buildFolderList(rootModels, folderSet).map((f) => ({
    ...f,
    rootId,
    isRoot: f.path === '',
    name: f.path === '' ? root.name : f.name,
    path: f.path ? `${rootId}/${f.path}` : rootId,
  }));

  // Replace rootId's folders in-place to preserve root ordering in the sidebar
  const firstIdx = state.folders.findIndex((f) => f.rootId === rootId);
  const withoutRoot = state.folders.filter((f) => f.rootId !== rootId);
  if (firstIdx === -1) {
    state.folders = [...withoutRoot, ...rebuilt];
  } else {
    withoutRoot.splice(firstIdx, 0, ...rebuilt);
    state.folders = withoutRoot;
  }
}

function ensureValidActiveFolder(fallbackRootId) {
  if (state.folders.some((f) => f.path === state.activeFolder)) return;
  let candidate = state.activeFolder;
  while (candidate && candidate.includes('/')) {
    candidate = candidate.slice(0, candidate.lastIndexOf('/'));
    if (state.folders.some((f) => f.path === candidate)) {
      state.activeFolder = candidate;
      return;
    }
  }
  state.activeFolder = fallbackRootId || (state.roots[0]?.id || '');
}

async function refreshFolder(virtualFolderPath) {
  if (!virtualFolderPath || refreshingFolders.has(virtualFolderPath)) return;

  const rootId = virtualFolderPath.split('/')[0];
  const root = state.roots.find((r) => r.id === rootId);
  if (!root) return;

  const diskSubPath = virtualFolderPath.includes('/')
    ? virtualFolderPath.slice(virtualFolderPath.indexOf('/') + 1)
    : '';
  const folderDisplayName = diskSubPath ? diskSubPath.split('/').pop() : root.name;

  if (!root.handle) {
    showToast(t('refreshNoHandle'), 'error', t('refreshNoHandleSub'));
    return;
  }

  refreshingFolders.add(virtualFolderPath);
  const isRefreshingActive = state.activeFolder === virtualFolderPath;
  if (isRefreshingActive && el.btnRefreshFolder) {
    el.btnRefreshFolder.classList.add('spinning');
    el.btnRefreshFolder.disabled = true;
  }
  const treeBtn = el.folderTree.querySelector(`.tree-refresh-btn[data-refresh-folder="${CSS.escape(virtualFolderPath)}"]`);
  if (treeBtn) treeBtn.classList.add('spinning');

  const isInsideTarget = (folderPath) =>
    folderPath === virtualFolderPath || folderPath.startsWith(`${virtualFolderPath}/`);

  try {
    // Resolve the target FileSystemDirectoryHandle
    let targetHandle = root.handle;
    if (diskSubPath) {
      for (const part of diskSubPath.split('/')) {
        targetHandle = await targetHandle.getDirectoryHandle(part, { create: false });
      }
    }

    const { models: scannedRaw, folderSet: scannedFolders } = await scanSubtreeHandle(targetHandle, diskSubPath);

    // Partition models into outside target subtree vs inside target subtree
    const existingMap = new Map();
    const outsideModels = [];
    for (const m of state.models) {
      if (isInsideTarget(m.folder)) {
        existingMap.set(m.relativePath, m);
      } else {
        outsideModels.push(m);
      }
    }

    let addedCount = 0;
    let changedCount = 0;
    const keptKeys = new Set();
    const mergedSubtreeModels = [];

    for (const raw of scannedRaw) {
      const prev = existingMap.get(raw.relativePath);
      if (prev && prev.size === raw.size && prev.lastModified === raw.lastModified) {
        // Unchanged file: preserve rendered thumbnail, stats, and ID (zero blink, zero wasted GPU)
        prev.file = raw.file;
        prev.fileHandle = raw.fileHandle;
        prev.parentDirHandle = raw.parentDirHandle;
        keptKeys.add(raw.relativePath);
        mergedSubtreeModels.push(prev);
      } else {
        if (prev) {
          if (prev.thumbUrl) URL.revokeObjectURL(prev.thumbUrl);
          queuedIds.delete(prev.id);
          keptKeys.add(raw.relativePath);
          changedCount++;
        } else {
          addedCount++;
        }
        mergedSubtreeModels.push({
          ...raw,
          id: `${rootId}_${raw.id}`,
          rootId,
          rootName: root.name,
          rootHandle: root.handle,
          diskFolder: raw.folder,
          folder: raw.folder ? `${rootId}/${raw.folder}` : rootId,
        });
      }
    }

    let removedCount = 0;
    for (const [relPath, prev] of existingMap.entries()) {
      if (!keptKeys.has(relPath)) {
        removedCount++;
        if (prev.thumbUrl) URL.revokeObjectURL(prev.thumbUrl);
        state.selectedIds.delete(prev.id);
        queuedIds.delete(prev.id);
      }
    }

    state.models = [...outsideModels, ...mergedSubtreeModels];
    rebuildFoldersForRoot(rootId, scannedFolders);
    ensureValidActiveFolder(rootId);

    // Prune active format chips that no longer exist in the current folder
    if (state.activeFormats.size > 0) {
      const presentExts = new Set(
        state.models.filter((m) => m.folder === state.activeFolder).map((m) => m.ext)
      );
      for (const ext of [...state.activeFormats]) {
        if (!presentExts.has(ext)) state.activeFormats.delete(ext);
      }
    }

    el.btnExportModal.disabled = state.models.length === 0;
    renderSidebar();
    renderGallery();
    updateSelectionBar();
    refreshCacheInfo(true);

    if (addedCount === 0 && removedCount === 0 && changedCount === 0) {
      showToast(
        L(
          `Папка «${folderDisplayName}» актуальна (изменений нет)`,
          `Folder "${folderDisplayName}" is up to date`
        )
      );
    } else {
      const partsRu = [];
      const partsEn = [];
      if (addedCount > 0) {
        partsRu.push(`+${addedCount} доб.`);
        partsEn.push(`+${addedCount} added`);
      }
      if (removedCount > 0) {
        partsRu.push(`−${removedCount} уд.`);
        partsEn.push(`−${removedCount} removed`);
      }
      if (changedCount > 0) {
        partsRu.push(`~${changedCount} изм.`);
        partsEn.push(`~${changedCount} changed`);
      }
      showToast(
        L(
          `Папка «${folderDisplayName}» обновлена: ${partsRu.join(', ')}`,
          `Folder "${folderDisplayName}" refreshed: ${partsEn.join(', ')}`
        ),
        'success'
      );
    }
  } catch (err) {
    if (err?.name === 'NotFoundError') {
      // Folder was deleted on disk — remove its subtree cleanly
      for (const m of state.models) {
        if (isInsideTarget(m.folder)) {
          if (m.thumbUrl) URL.revokeObjectURL(m.thumbUrl);
          state.selectedIds.delete(m.id);
          queuedIds.delete(m.id);
        }
      }
      state.models = state.models.filter((m) => !isInsideTarget(m.folder));
      rebuildFoldersForRoot(rootId);
      ensureValidActiveFolder(rootId);
      el.btnExportModal.disabled = state.models.length === 0;
      renderSidebar();
      renderGallery();
      updateSelectionBar();
      refreshCacheInfo(true);
      showToast(
        L(
          `Папка «${folderDisplayName}» больше не существует на диске`,
          `Folder "${folderDisplayName}" no longer exists on disk`
        ),
        'error'
      );
    } else {
      showToast(
        L(`Нет доступа к папке «${folderDisplayName}»`, `Cannot access folder "${folderDisplayName}"`),
        'error',
        err?.message || ''
      );
    }
  } finally {
    refreshingFolders.delete(virtualFolderPath);
    if (el.btnRefreshFolder) {
      el.btnRefreshFolder.classList.remove('spinning');
      el.btnRefreshFolder.disabled = false;
    }
    const stillBtn = el.folderTree.querySelector(`.tree-refresh-btn[data-refresh-folder="${CSS.escape(virtualFolderPath)}"]`);
    if (stillBtn) stillBtn.classList.remove('spinning');
  }
}

// ---------- Lazy Viewport Thumbnail Rendering Queue ----------
const HEAVY_FILE_BYTES = 35 * 1024 * 1024; // 35 MB
const renderQueue = [];
const queuedIds = new Set();
let isQueueRunning = false;
let queueBatchDone = 0;
let queueBatchTotal = 0;
let cardObserver = null;

function ensureCardObserver() {
  if (cardObserver) cardObserver.disconnect();
  cardObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const card = entry.target;
        const id = card.dataset.modelId;
        const model = state.models.find((m) => m.id === id);
        cardObserver.unobserve(card);
        if (!model || model.status !== 'pending') continue;

        // Defer very heavy non-embedded files until user clicks to render
        if (model.ext !== '3mf' && model.ext !== 'gcode.3mf' && !isPreviewOnlyFormat(model.ext) && model.size > HEAVY_FILE_BYTES) {
          model.status = 'deferred';
          updateCardThumbnail(model);
          continue;
        }

        enqueueModelRender(model);
      }
    },
    {
      root: el.galleryScroll,
      rootMargin: '250px 0px',
      threshold: 0.01,
    }
  );
}

function enqueueModelRender(model, force = false) {
  if (!force && model.status !== 'pending') return;
  if (queuedIds.has(model.id)) return;
  queuedIds.add(model.id);
  model.status = 'rendering';
  updateCardThumbnail(model);
  renderQueue.push(model);
  queueBatchTotal++;
  if (!isQueueRunning) {
    processRenderQueue(state.renderRunId);
  }
}

async function processRenderQueue(runId) {
  isQueueRunning = true;
  el.progressBanner.hidden = false;

  while (renderQueue.length > 0) {
    if (runId !== state.renderRunId) {
      isQueueRunning = false;
      return;
    }

    const model = renderQueue.shift();
    queuedIds.delete(model.id);
    updateProgressUI(queueBatchDone, queueBatchTotal, `Обработка: ${model.name}`);

    const cacheKey = makeCacheKey(model.rootName || state.rootName, model);
    let didHeavy3DRender = false;

    try {
      // 0. Check if a saved preview image already exists on disk in _stlker_previews/
      const diskPreview = await findExistingDiskPreview(model, model.rootHandle || state.rootHandle);
      if (runId !== state.renderRunId) return;

      if (diskPreview) {
        model.thumbUrl = URL.createObjectURL(diskPreview);
        model.thumbSource = 'disk';
        model.status = 'ready';
      } else {
        // 1. Check IndexedDB cache
        const cached = await getCachedThumbnail(cacheKey);
        if (runId !== state.renderRunId) return;

        if (cached && cached.blob) {
          model.thumbUrl = URL.createObjectURL(cached.blob);
          model.stats = cached.stats || null;
          model.thumbSource = 'cache';
          model.status = 'ready';
        } else if (isPreviewOnlyFormat(model.ext) || model.ext === '3mf' || model.ext === 'gcode.3mf' || model.ext === 'gcode') {
          // 2. Fast path: extract embedded PNG from .3mf, .gcode, .f3d (Fusion 360), or .ipt (Inventor)
          const embeddedBlob = await extractEmbeddedCadThumbnail(model.file, model.ext);
          if (runId !== state.renderRunId) return;

          if (embeddedBlob) {
            model.thumbUrl = URL.createObjectURL(embeddedBlob);
            model.thumbSource = 'embedded';
            model.status = 'ready';
            setCachedThumbnail(cacheKey, embeddedBlob, null);
          } else if (isPreviewOnlyFormat(model.ext)) {
            model.status = 'error';
            model.error = 'Внутри файла не найдено встроенного превью';
          } else {
            didHeavy3DRender = true;
            const { blob, stats } = await getThumbRenderer().renderFile(model.file, model.ext, {
              resolution: 256,
              mimeType: 'image/webp',
              quality: 0.82,
            });
            if (runId !== state.renderRunId) return;
            model.thumbUrl = URL.createObjectURL(blob);
            model.stats = stats;
            model.thumbSource = 'rendered';
            model.status = 'ready';
            setCachedThumbnail(cacheKey, blob, stats);
          }
        } else {
          // 3. Render 3D thumbnail at compact 256x256 WebP for low RAM/GPU usage
          didHeavy3DRender = true;
          const { blob, stats } = await getThumbRenderer().renderFile(model.file, model.ext, {
            resolution: 256,
            mimeType: 'image/webp',
            quality: 0.82,
          });
          if (runId !== state.renderRunId) return;
          model.thumbUrl = URL.createObjectURL(blob);
          model.stats = stats;
          model.thumbSource = 'rendered';
          model.status = 'ready';
          setCachedThumbnail(cacheKey, blob, stats);
        }
      }
    } catch (err) {
      console.warn(`Ошибка рендера ${model.name}:`, err);
      const reason = humanizeRenderError(err, model.ext);
      model.status = 'error';
      model.error = reason;
      recordLog(
        L(`Ошибка рендера: ${model.name}`, `Render error: ${model.name}`),
        'error',
        L(
          `Файл: ${model.relativePath} (${formatBytes(model.size)}). Причина: ${reason}`,
          `File: ${model.relativePath} (${formatBytes(model.size)}). Reason: ${reason}`
        )
      );
    }

    updateCardThumbnail(model);
    queueBatchDone++;
    updateProgressUI(queueBatchDone, queueBatchTotal, `Обработка: ${model.name}`);

    // Give browser & garbage collector breathing room between heavy 3D parses
    await new Promise((r) => setTimeout(r, didHeavy3DRender ? 35 : 4));
  }

  if (runId === state.renderRunId) {
    isQueueRunning = false;
    queueBatchDone = 0;
    queueBatchTotal = 0;
    el.progressBanner.hidden = true;
    refreshCacheInfo();
  }
}

function updateProgressUI(done, total, text) {
  el.progressText.textContent = text;
  el.progressCount.textContent = `${done} / ${total}`;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  el.progressFill.style.width = `${pct}%`;
}

function cancelPendingRenderQueue() {
  state.renderRunId++;
  for (const m of renderQueue) {
    if (m.status === 'rendering') m.status = 'pending';
  }
  renderQueue.length = 0;
  queuedIds.clear();
  isQueueRunning = false;
  queueBatchDone = 0;
  queueBatchTotal = 0;
  el.progressBanner.hidden = true;
}

function navigateToFolder(folderPath) {
  if (state.activeFolder === folderPath) return;
  cancelPendingRenderQueue();
  state.activeFolder = folderPath;
  // Auto-expand ancestor folders so the active folder stays visible in the tree
  if (folderPath) {
    let acc = '';
    for (const part of folderPath.split('/')) {
      acc = acc ? `${acc}/${part}` : part;
      state.expandedFolders.add(acc);
    }
  }
  state.activeFormats.clear();
  syncPrimaryRootFromActive();
  persistCurrentSession();
  renderSidebar();
  renderGallery();
  refreshPermissionsUI();
}

// ---------- Filtering & Sorting ----------
function getFilteredModels() {
  const q = state.searchQuery.trim().toLowerCase();

  const filtered = state.models.filter((m) => {
    // When searching: look recursively inside the active folder and its subfolders.
    // When browsing normally: show ONLY files directly inside the active folder!
    if (q) {
      if (state.activeFolder) {
        const inFolder =
          m.folder === state.activeFolder ||
          m.folder.startsWith(`${state.activeFolder}/`);
        if (!inFolder) return false;
      }
      const hay = `${m.name} ${m.folder}`.toLowerCase();
      if (!hay.includes(q)) return false;
    } else {
      if (m.folder !== state.activeFolder) return false;
    }

    // Format filter
    if (state.activeFormats.size > 0 && !state.activeFormats.has(m.ext)) {
      return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'name-desc':
        return b.name.localeCompare(a.name, 'ru');
      case 'date-desc':
        return b.lastModified - a.lastModified;
      case 'size-desc':
        return b.size - a.size;
      case 'format-asc':
        return a.ext.localeCompare(b.ext) || a.name.localeCompare(b.name, 'ru');
      case 'name-asc':
      default:
        return a.name.localeCompare(b.name, 'ru');
    }
  });

  return filtered;
}

// ---------- Sidebar Rendering ----------
function computeFolderBytesMap() {
  const bytesMap = new Map();
  let totalBytes = 0;
  for (const m of state.models) {
    totalBytes += m.size;
    if (!m.folder) continue;
    let acc = '';
    for (const part of m.folder.split('/')) {
      acc = acc ? `${acc}/${part}` : part;
      bytesMap.set(acc, (bytesMap.get(acc) || 0) + m.size);
    }
  }
  bytesMap.set('', totalBytes);
  return bytesMap;
}

function getParentFolderPath(path) {
  if (!path || !path.includes('/')) return null;
  const idx = path.lastIndexOf('/');
  return path.slice(0, idx);
}

function renderSidebar() {
  // Build parent -> children map for collapsible tree across all roots
  const childrenMap = new Map();
  for (const f of state.folders) {
    const parent = getParentFolderPath(f.path);
    if (parent !== null) {
      if (!childrenMap.has(parent)) childrenMap.set(parent, []);
      childrenMap.get(parent).push(f);
    }
  }

  const bytesMap = computeFolderBytesMap();
  el.folderTree.innerHTML = '';

  const rootFolders = state.folders.filter((f) => f.isRoot);
  if (rootFolders.length > 0) {
    const fragment = document.createDocumentFragment();

    const renderBranch = (folder) => {
      const children = childrenMap.get(folder.path) || [];
      const hasChildren = children.length > 0;
      const isExpanded = state.expandedFolders.has(folder.path);

      const item = document.createElement('div');
      item.className = `tree-item ${state.activeFolder === folder.path ? 'active' : ''}`;
      item.style.paddingLeft = `${6 + folder.depth * 14}px`;
      item.title = folder.name;

      if (hasChildren) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = `tree-toggle ${isExpanded ? 'expanded' : ''}`;
        toggleBtn.title = isExpanded ? 'Свернуть' : 'Развернуть';
        toggleBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="12" height="12"><polyline points="9 18 15 12 9 6"/></svg>';
        toggleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (state.expandedFolders.has(folder.path)) {
            state.expandedFolders.delete(folder.path);
          } else {
            state.expandedFolders.add(folder.path);
          }
          renderSidebar();
        });
        item.appendChild(toggleBtn);
      } else {
        const spacer = document.createElement('span');
        spacer.className = 'tree-toggle-spacer';
        item.appendChild(spacer);
      }

      const iconWrap = document.createElement('span');
      iconWrap.innerHTML = folder.isRoot
        ? `<svg class="tree-folder-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`
        : `<svg class="tree-folder-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>`;
      item.appendChild(iconWrap.firstElementChild);

      const content = document.createElement('div');
      content.className = 'tree-item-content';

      const nameEl = document.createElement('span');
      nameEl.className = 'tree-item-name';
      nameEl.textContent = folder.name;

      const bytes = bytesMap.get(folder.path) || 0;
      const metaEl = document.createElement('span');
      metaEl.className = 'tree-item-meta';
      metaEl.textContent = `${formatCountFiles(folder.count)} • ${formatBytes(bytes)}`;

      content.append(nameEl, metaEl);
      item.appendChild(content);

      const rootForFolder = state.roots.find((r) => r.id === folder.rootId);
      if (rootForFolder?.handle) {
        const refreshBtn = document.createElement('button');
        refreshBtn.type = 'button';
        refreshBtn.className = `tree-refresh-btn ${refreshingFolders.has(folder.path) ? 'spinning' : ''}`;
        refreshBtn.dataset.refreshFolder = folder.path;
        refreshBtn.title = t('btnRefreshFolderTitle');
        refreshBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="12" height="12"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>';
        refreshBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          refreshFolder(folder.path);
        });
        item.appendChild(refreshBtn);
      }

      if (folder.isRoot) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'tree-remove-root';
        removeBtn.title = `Убрать папку «${folder.name}»`;
        removeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="12" height="12"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeRootFromWorkspace(folder.rootId);
        });
        item.appendChild(removeBtn);
      }

      item.addEventListener('click', () => {
        if (state.activeFolder === folder.path) {
          if (hasChildren) {
            if (state.expandedFolders.has(folder.path)) {
              state.expandedFolders.delete(folder.path);
            } else {
              state.expandedFolders.add(folder.path);
            }
            renderSidebar();
          }
        } else {
          navigateToFolder(folder.path);
        }
      });
      fragment.appendChild(item);

      if (hasChildren && isExpanded) {
        for (const child of children) {
          renderBranch(child);
        }
      }
    };

    for (const rf of rootFolders) {
      renderBranch(rf);
    }

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'tree-add-folder-btn';
    addBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>${t('addFolderBtn')}</span>`;
    addBtn.addEventListener('click', () => handleOpenFolder(true));
    fragment.appendChild(addBtn);

    el.folderTree.appendChild(fragment);
  }

  // Format chips: count ONLY formats present in the currently open folder
  const formatCounts = new Map();
  const isSearching = Boolean(state.searchQuery.trim());
  for (const m of state.models) {
    if (isSearching) {
      if (state.activeFolder && m.folder !== state.activeFolder && !m.folder.startsWith(`${state.activeFolder}/`)) {
        continue;
      }
    } else if (m.folder !== state.activeFolder) {
      continue;
    }
    formatCounts.set(m.ext, (formatCounts.get(m.ext) || 0) + 1);
  }

  el.formatChips.innerHTML = '';
  for (const [ext, count] of [...formatCounts.entries()].sort()) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `format-chip ${state.activeFormats.has(ext) ? 'active' : ''}`;
    chip.innerHTML = `<span>${ext.toUpperCase()}</span><span>${count}</span>`;
    chip.addEventListener('click', () => {
      if (state.activeFormats.has(ext)) state.activeFormats.delete(ext);
      else state.activeFormats.add(ext);
      renderSidebar();
      renderGallery();
    });
    el.formatChips.appendChild(chip);
  }

  el.btnResetFormats.hidden = state.activeFormats.size === 0;
}

// ---------- Gallery Rendering ----------
function renderBreadcrumbs() {
  el.breadcrumbs.innerHTML = '';
  if (!state.activeFolder) {
    if (el.btnRefreshFolder) el.btnRefreshFolder.hidden = true;
    return;
  }

  const parts = state.activeFolder.split('/');
  const rootObj = state.roots.find((r) => r.id === parts[0]);
  if (el.btnRefreshFolder) {
    el.btnRefreshFolder.hidden = !rootObj || !rootObj.handle;
    el.btnRefreshFolder.title = t('btnRefreshFolderTitle');
  }
  let accum = '';

  parts.forEach((part, idx) => {
    if (idx > 0) {
      const sep = document.createElement('span');
      sep.textContent = '/';
      el.breadcrumbs.appendChild(sep);
    }

    accum = accum ? `${accum}/${part}` : part;
    const targetPath = accum;
    const btn = document.createElement('button');
    btn.className = `crumb-btn ${idx === parts.length - 1 ? 'current' : ''}`;
    btn.textContent = idx === 0 && rootObj ? rootObj.name : part;
    btn.addEventListener('click', () => navigateToFolder(targetPath));
    el.breadcrumbs.appendChild(btn);
  });
}

function getImmediateSubfolders(parentPath) {
  if (!parentPath) return [];
  const parentObj = state.folders.find((f) => f.path === parentPath);
  const targetDepth = parentObj ? parentObj.depth + 1 : 1;
  const prefix = `${parentPath}/`;

  return state.folders.filter((f) => {
    if (f.depth !== targetDepth) return false;
    return f.path.startsWith(prefix);
  });
}

function getFolderSummary(folderPath) {
  let count = 0;
  let totalBytes = 0;
  const formats = new Map();
  const prefix = `${folderPath}/`;

  for (const m of state.models) {
    if (m.folder === folderPath || m.folder.startsWith(prefix)) {
      if (state.activeFormats.size > 0 && !state.activeFormats.has(m.ext)) continue;
      count++;
      totalBytes += m.size;
      formats.set(m.ext, (formats.get(m.ext) || 0) + 1);
    }
  }

  return { count, totalBytes, formats };
}

function renderSubfolderCards() {
  const isSearching = Boolean(state.searchQuery.trim());
  if (isSearching) {
    el.subfoldersGrid.hidden = true;
    el.subfoldersGrid.innerHTML = '';
    return 0;
  }

  const children = getImmediateSubfolders(state.activeFolder);
  el.subfoldersGrid.innerHTML = '';

  const fragment = document.createDocumentFragment();
  let visibleFolders = 0;

  for (const folder of children) {
    const summary = getFolderSummary(folder.path);
    if (summary.count === 0) continue;
    visibleFolders++;

    const card = document.createElement('div');
    card.className = 'folder-card';
    card.title = `Открыть папку «${folder.name}»`;

    const formatTags = [...summary.formats.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([ext, cnt]) => `<span class="folder-fmt-tag">${ext} ${cnt}</span>`)
      .join('');

    card.innerHTML = `
      <div class="folder-card-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>
      </div>
      <div class="folder-card-info">
        <div class="folder-card-name"></div>
        <div class="folder-card-meta">${formatCountModels(summary.count)} • ${formatBytes(summary.totalBytes)}</div>
        <div class="folder-card-formats">${formatTags}</div>
      </div>
    `;
    card.querySelector('.folder-card-name').textContent = folder.name;
    card.addEventListener('click', () => navigateToFolder(folder.path));
    fragment.appendChild(card);
  }

  el.subfoldersGrid.appendChild(fragment);
  el.subfoldersGrid.hidden = visibleFolders === 0;
  return visibleFolders;
}

const GALLERY_PAGE_SIZE = 60;
let currentFilteredModels = [];
let renderedCardCount = 0;
let loadMoreObserver = null;

function ensureLoadMoreObserver() {
  if (loadMoreObserver) loadMoreObserver.disconnect();
  loadMoreObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && renderedCardCount < currentFilteredModels.length) {
          appendNextGalleryBatch();
        }
      }
    },
    {
      root: el.galleryScroll,
      rootMargin: '400px 0px',
    }
  );
  loadMoreObserver.observe(el.loadMoreSentinel);
}

function appendNextGalleryBatch() {
  const start = renderedCardCount;
  const end = Math.min(start + GALLERY_PAGE_SIZE, currentFilteredModels.length);
  if (start >= end) return;

  const fragment = document.createDocumentFragment();
  for (let i = start; i < end; i++) {
    const model = currentFilteredModels[i];
    const card = createModelCard(model);
    fragment.appendChild(card);
    if (model.status === 'pending') {
      cardObserver.observe(card);
    }
  }
  el.galleryGrid.appendChild(fragment);
  renderedCardCount = end;

  if (renderedCardCount < currentFilteredModels.length) {
    el.loadMoreSentinel.hidden = false;
    el.loadMoreSentinel.textContent = t('loadMoreText', { cur: renderedCardCount, total: currentFilteredModels.length });
  } else {
    el.loadMoreSentinel.hidden = true;
  }
}

function renderGallery() {
  renderBreadcrumbs();
  const subfolderCount = renderSubfolderCards();
  currentFilteredModels = getFilteredModels();
  renderedCardCount = 0;

  el.noResults.hidden = currentFilteredModels.length > 0 || subfolderCount > 0;
  el.galleryGrid.innerHTML = '';
  el.galleryScroll.scrollTop = 0;

  ensureCardObserver();
  appendNextGalleryBatch();
  ensureLoadMoreObserver();
}

function createModelCard(model) {
  const card = document.createElement('article');
  card.className = `model-card ${state.selectedIds.has(model.id) ? 'selected' : ''}`;
  card.dataset.modelId = model.id;

  const thumb = document.createElement('div');
  thumb.className = 'card-thumb';
  fillThumbContainer(thumb, model);

  // Checkbox overlay
  const checkbox = document.createElement('div');
  checkbox.className = 'card-checkbox';
  checkbox.title = 'Выбрать модель';
  checkbox.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>`;
  checkbox.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSelectModel(model.id, card);
  });

  // Format badge (clickable — shows programs that can open this format)
  const badge = document.createElement('span');
  badge.className = `fmt-pill card-format-badge ${getFormatBadgeClass(model.ext)}`;
  badge.textContent = model.ext.toUpperCase();
  badge.title = `Чем открыть .${model.ext.toUpperCase()}?`;
  badge.addEventListener('click', (e) => {
    e.stopPropagation();
    openFormatInfoModal(model.ext);
  });

  thumb.append(checkbox, badge);

  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('div');
  title.className = 'card-title';
  title.textContent = model.name;
  title.title = model.relativePath;

  const meta = document.createElement('div');
  meta.className = 'card-meta';

  const folderSpan = document.createElement('span');
  folderSpan.className = 'card-folder';
  folderSpan.textContent = model.diskFolder || model.rootName || 'Корень';
  folderSpan.title = model.diskFolder ? `${model.rootName}/${model.diskFolder}` : model.rootName;

  const sizeSpan = document.createElement('span');
  sizeSpan.textContent = formatBytes(model.size);

  meta.append(folderSpan, sizeSpan);
  body.append(title, meta);
  card.append(thumb, body);

  card.addEventListener('click', () => openViewer(model.id));

  return card;
}

function fillThumbContainer(container, model) {
  // Remove only image/placeholder nodes (keep checkbox & badge if present)
  const existingImg = container.querySelector('img');
  const existingPh = container.querySelector('.thumb-placeholder');
  if (existingImg) existingImg.remove();
  if (existingPh) existingPh.remove();

  if (model.thumbUrl) {
    const img = document.createElement('img');
    img.src = model.thumbUrl;
    img.alt = model.name;
    img.loading = 'lazy';
    container.prepend(img);
  } else if (model.status === 'error') {
    const ph = document.createElement('div');
    ph.className = 'thumb-placeholder thumb-error';
    const titleEl = document.createElement('strong');
    titleEl.textContent = t('cardRenderError');
    const reasonEl = document.createElement('span');
    reasonEl.className = 'thumb-error-reason';
    reasonEl.textContent = model.error || 'Error';
    ph.title = model.error || 'Error';
    ph.append(titleEl, reasonEl);
    container.prepend(ph);
  } else if (model.status === 'deferred') {
    const ph = document.createElement('div');
    ph.className = 'thumb-placeholder';
    ph.innerHTML = `<span>${t('cardHeavyFile', { size: formatBytes(model.size) })}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-sm';
    btn.textContent = t('cardShowPreview');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      enqueueModelRender(model, true);
    });
    ph.appendChild(btn);
    container.prepend(ph);
  } else if (model.status === 'rendering') {
    const ph = document.createElement('div');
    ph.className = 'thumb-placeholder';
    ph.innerHTML = `<div class="spinner"></div><span>${t('cardRendering')}</span>`;
    container.prepend(ph);
  } else {
    const ph = document.createElement('div');
    ph.className = 'thumb-placeholder';
    ph.textContent = t('cardWaiting');
    container.prepend(ph);
  }
}

function updateCardThumbnail(model) {
  const card = el.galleryGrid.querySelector(`[data-model-id="${model.id}"]`);
  if (!card) return;
  const thumb = card.querySelector('.card-thumb');
  if (thumb) fillThumbContainer(thumb, model);
}

// ---------- Selection ----------
function toggleSelectModel(id, cardEl) {
  if (state.selectedIds.has(id)) {
    state.selectedIds.delete(id);
    cardEl?.classList.remove('selected');
  } else {
    state.selectedIds.add(id);
    cardEl?.classList.add('selected');
  }
  updateSelectionBar();
}

function updateSelectionBar() {
  const count = state.selectedIds.size;
  el.selectionBar.hidden = count === 0;
  el.selectionCount.textContent = t('selectedModels', { n: count });
}

// ---------- Interactive 3D Viewer ----------
let viewerFallbackUrl = null;
let activeGcodeInfo = null;
let gcodePlayTimer = null;

function stopGcodePlayback() {
  if (gcodePlayTimer) {
    clearInterval(gcodePlayTimer);
    gcodePlayTimer = null;
  }
  el.btnGcodePlay.textContent = '▶';
}

function setupGcodeViewerUI(gcodeInfo) {
  stopGcodePlayback();
  activeGcodeInfo = gcodeInfo || null;

  if (!gcodeInfo) {
    el.gcodeLayerBar.hidden = true;
    el.gcodeMetaSection.hidden = true;
    return;
  }

  // Layer slider
  el.gcodeLayerSlider.min = '1';
  el.gcodeLayerSlider.max = String(gcodeInfo.layersCount);
  el.gcodeLayerSlider.value = String(gcodeInfo.layersCount);
  el.gcodeLayerLabel.textContent = `Слой ${gcodeInfo.layersCount} / ${gcodeInfo.layersCount}`;
  el.gcodeLayerBar.hidden = false;

  // Print metadata
  const m = gcodeInfo.meta || {};
  el.gcPrintTime.textContent = m.printTime || '—';
  el.gcMaterial.textContent = m.material || '—';
  el.gcFilament.textContent =
    [m.filamentWeight, m.filamentLength].filter(Boolean).join(' • ') || '—';
  el.gcPrinter.textContent = m.printer || '—';
  el.gcLayerNozzle.textContent =
    [m.layerHeight, m.nozzleDiameter].filter(Boolean).join(' / ') || '—';
  el.gcTemps.textContent =
    [
      m.nozzleTemp ? `Сопло ${m.nozzleTemp}` : null,
      m.bedTemp ? `Стол ${m.bedTemp}` : null,
    ]
      .filter(Boolean)
      .join(' • ') || '—';
  el.gcLayersCount.textContent = String(gcodeInfo.layersCount);
  el.gcodeMetaSection.hidden = false;
}

function renderThreeMfMetaUI(meta) {
  el.threeMfMetaList.innerHTML = '';
  if (!meta) {
    el.threeMfMetaSection.hidden = true;
    return;
  }

  const rows = [];
  if (meta.title) rows.push([t('meta3mfTitle'), meta.title]);
  if (meta.application) rows.push([t('meta3mfApp'), meta.application]);
  if (meta.designer) rows.push([t('meta3mfDesigner'), meta.designer]);
  if (meta.license) rows.push([t('meta3mfLicense'), meta.license]);
  if (meta.printer) rows.push([t('gcPrinter'), meta.printer]);
  if (meta.printTime) rows.push([t('gcPrintTime'), meta.printTime]);
  if (meta.material) {
    rows.push([t('gcMaterial'), meta.material, meta.filamentColor || null]);
  }
  const fil = [meta.filamentWeight, meta.filamentLength].filter(Boolean).join(' • ');
  if (fil) rows.push([t('gcFilament'), fil]);
  const ln = [meta.layerHeight, meta.nozzleDiameter].filter(Boolean).join(' / ');
  if (ln) rows.push([t('gcLayerNozzle'), ln]);
  if (meta.walls) rows.push([t('meta3mfWalls'), meta.walls]);
  if (meta.infill) rows.push([t('meta3mfInfill'), meta.infill]);
  if (meta.support) {
    rows.push([t('meta3mfSupport'), meta.support === 'on' ? t('meta3mfSupportOn') : t('meta3mfSupportOff')]);
  }
  const temps = [
    meta.nozzleTemp ? (getCurrentLang() === 'en' ? `Nozzle ${meta.nozzleTemp}` : `Сопло ${meta.nozzleTemp}`) : null,
    meta.bedTemp ? (getCurrentLang() === 'en' ? `Bed ${meta.bedTemp}` : `Стол ${meta.bedTemp}`) : null,
  ].filter(Boolean).join(' • ');
  if (temps) rows.push([t('gcTemps'), temps]);
  if (meta.bedType) rows.push([t('meta3mfBed'), meta.bedType]);

  if (rows.length === 0) {
    el.threeMfMetaSection.hidden = true;
    return;
  }

  const frag = document.createDocumentFragment();
  for (const [label, value, colorHex] of rows) {
    const div = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    if (colorHex) {
      const dot = document.createElement('span');
      dot.className = 'filament-color-dot';
      dot.style.background = colorHex;
      dd.appendChild(dot);
    }
    dd.appendChild(document.createTextNode(value));
    div.append(dt, dd);
    frag.appendChild(div);
  }

  el.threeMfMetaList.appendChild(frag);
  el.threeMfMetaSection.hidden = false;
}

async function openViewer(modelId) {
  const model = state.models.find((m) => m.id === modelId);
  if (!model) return;

  setupGcodeViewerUI(null);
  renderThreeMfMetaUI(null);
  state.viewerModelId = modelId;
  el.viewerModal.hidden = false;
  el.viewerLoading.hidden = false;
  el.viewerImageFallback.hidden = true;
  el.viewerFallbackImg.removeAttribute('src');
  if (el.viewerErrorState) el.viewerErrorState.hidden = true;
  if (modelViewer) modelViewer.clearModel();
  if (viewerFallbackUrl) {
    URL.revokeObjectURL(viewerFallbackUrl);
    viewerFallbackUrl = null;
  }

  el.viewerFormatBadge.className = `fmt-pill ${getFormatBadgeClass(model.ext)}`;
  el.viewerFormatBadge.textContent = model.ext.toUpperCase();
  el.viewerTitle.textContent = model.name;
  el.viewerPath.textContent = model.relativePath;
  el.infoFileSize.textContent = formatBytes(model.size);
  el.infoFileDate.textContent = formatDate(model.lastModified);
  el.infoDimensions.textContent = 'Загрузка...';
  el.infoTriangles.textContent = '—';
  el.infoMeshes.textContent = '—';
  el.btnSaveSinglePreview.textContent = state.canWriteDirectly
    ? 'Сохранить PNG в _stlker_previews'
    : 'Скачать PNG (_stlker_previews.zip)';

  const controlsBar = el.viewerCanvasWrap.querySelector('.viewer-controls-bar');

  // Preview-only CAD archives (.f3d, .ipt, .sldprt, .m3d): show high-res embedded preview image
  if (isPreviewOnlyFormat(model.ext)) {
    if (modelViewer) modelViewer.stop();
    if (controlsBar) controlsBar.hidden = true;
    try {
      const blob = await extractEmbeddedCadThumbnail(model.file, model.ext);
      if (state.viewerModelId !== modelId) return;
      if (blob) {
        viewerFallbackUrl = URL.createObjectURL(blob);
        el.viewerFallbackImg.src = viewerFallbackUrl;
        el.viewerImageFallback.hidden = false;
        el.infoDimensions.textContent = getCurrentLang() === 'en' ? 'Preview only (CAD)' : 'Только превью (CAD)';
      } else {
        const msg = getCurrentLang() === 'en'
          ? 'No embedded preview image was found inside this CAD project.'
          : 'Внутри этого CAD-файла не найдено встроенное превью.';
        el.infoDimensions.textContent = getCurrentLang() === 'en' ? 'No preview' : 'Превью не найдено';
        if (el.viewerErrorState) {
          el.viewerErrorTitle.textContent = t('cardRenderError');
          el.viewerErrorMsg.textContent = msg;
          el.viewerErrorState.hidden = false;
        }
      }
    } catch (err) {
      if (state.viewerModelId !== modelId) return;
      const errMsg = err?.message || '';
      showToast(L(`Не удалось извлечь превью: ${errMsg}`, `Failed to extract preview: ${errMsg}`), 'error');
      el.infoDimensions.textContent = getCurrentLang() === 'en' ? 'Load error' : 'Ошибка загрузки';
      if (el.viewerErrorState) {
        el.viewerErrorTitle.textContent = t('cardRenderError');
        el.viewerErrorMsg.textContent = errMsg;
        el.viewerErrorState.hidden = false;
      }
    } finally {
      if (state.viewerModelId === modelId) el.viewerLoading.hidden = true;
    }
    return;
  }

  if (controlsBar) controlsBar.hidden = false;

  if (!modelViewer) {
    modelViewer = new ModelViewer(el.viewerCanvasWrap);
  }
  modelViewer.start();

  try {
    const stats = await modelViewer.loadModel(model.file, model.ext);
    if (state.viewerModelId !== modelId) return;
    model.stats = stats;
    el.infoDimensions.textContent = `${stats.dimensions[0]} × ${stats.dimensions[1]} × ${stats.dimensions[2]}`;
    el.infoTriangles.textContent = stats.triangles.toLocaleString(getCurrentLang() === 'en' ? 'en-US' : 'ru-RU');
    el.infoMeshes.textContent = String(stats.meshes);
    setupGcodeViewerUI(stats.gcode || null);

    if (model.ext === '3mf' || model.ext === 'gcode.3mf') {
      const meta3mf = await extract3MFMetadata(model.file);
      if (state.viewerModelId === modelId) {
        renderThreeMfMetaUI(meta3mf);
      }
    }
  } catch (err) {
    if (state.viewerModelId !== modelId) return;
    console.error(err);
    modelViewer?.clearModel();
    if (controlsBar) controlsBar.hidden = true;
    const errMsg = err?.message || '';
    showToast(L(`Не удалось открыть модель: ${errMsg}`, `Failed to open model: ${errMsg}`), 'error');
    el.infoDimensions.textContent = getCurrentLang() === 'en' ? 'Load error' : 'Ошибка загрузки';
    if (el.viewerErrorState) {
      el.viewerErrorTitle.textContent = t('cardRenderError');
      el.viewerErrorMsg.textContent = errMsg;
      el.viewerErrorState.hidden = false;
    }
  } finally {
    if (state.viewerModelId === modelId) el.viewerLoading.hidden = true;
  }
}

function closeViewer() {
  stopGcodePlayback();
  activeGcodeInfo = null;
  el.gcodeLayerBar.hidden = true;
  el.gcodeMetaSection.hidden = true;
  el.threeMfMetaSection.hidden = true;
  el.viewerModal.hidden = true;
  el.viewerImageFallback.hidden = true;
  el.viewerFallbackImg.removeAttribute('src');
  if (el.viewerErrorState) el.viewerErrorState.hidden = true;
  if (viewerFallbackUrl) {
    URL.revokeObjectURL(viewerFallbackUrl);
    viewerFallbackUrl = null;
  }
  state.viewerModelId = null;
  if (modelViewer) {
    modelViewer.stop();
  }
}

function navigateViewer(delta) {
  if (!state.viewerModelId) return;
  const visible = getFilteredModels();
  const idx = visible.findIndex((m) => m.id === state.viewerModelId);
  if (idx < 0 || visible.length <= 1) return;
  const nextIdx = (idx + delta + visible.length) % visible.length;
  openViewer(visible[nextIdx].id);
}

async function handleCaptureAngle() {
  if (!modelViewer || !state.viewerModelId) return;
  const model = state.models.find((m) => m.id === state.viewerModelId);
  if (!model) return;

  try {
    const blob = await modelViewer.captureSnapshot('image/png', 768);
    if (model.thumbUrl) URL.revokeObjectURL(model.thumbUrl);
    model.thumbBlob = blob;
    model.customThumbBlob = blob;
    model.thumbUrl = URL.createObjectURL(blob);
    model.status = 'ready';
    updateCardThumbnail(model);

    const lightStats = model.stats
      ? {
          dimensions: model.stats.dimensions,
          triangles: model.stats.triangles,
          meshes: model.stats.meshes,
        }
      : null;

    let updatedDisk = false;
    if (!state.isDemo) {
      const cacheKey = makeCacheKey(model.rootName || state.rootName, model);
      await setCachedThumbnail(cacheKey, blob, lightStats);
      model.thumbSource = 'cache';

      // If this model already has a preview on disk and write permission is already granted, update it too!
      const effectiveRoot = model.rootHandle || state.rootHandle;
      if (isDirectWriteAllowed() && effectiveRoot) {
        try {
          const perm =
            typeof effectiveRoot.queryPermission === 'function'
              ? await effectiveRoot.queryPermission({ mode: 'readwrite' })
              : 'prompt';
          if (perm === 'granted') {
            const existingDisk = await findExistingDiskPreview(model, effectiveRoot);
            if (existingDisk) {
              const res = await exportPreviews({
                models: [model],
                rootHandle: effectiveRoot,
                canWriteDirectly: true,
                renderer: getThumbRenderer(),
                placement: 'subfolder-each',
                mimeType: 'image/png',
                resolution: 768,
                skipExisting: false,
              });
              if (res.written > 0) {
                updatedDisk = true;
                model.thumbSource = 'disk';
              }
            }
          }
        } catch {
          // keep browser cache update even if disk update fails
        }
      }

      refreshCacheInfo(updatedDisk);
    }

    showToast(
      updatedDisk
        ? L('Превью обновлено в кэше и в _stlker_previews!', 'Preview updated in cache and _stlker_previews!')
        : L('Превью обновлено и сохранено в кэш!', 'Preview updated and saved to cache!'),
      'success'
    );
  } catch (err) {
    showToast(L(`Ошибка захвата: ${err.message}`, `Capture error: ${err.message}`), 'error');
  }
}

async function handleSaveSinglePreview() {
  if (!state.viewerModelId) return;
  const model = state.models.find((m) => m.id === state.viewerModelId);
  if (!model) return;

  try {
    const pngBlob = isPreviewOnlyFormat(model.ext)
      ? await extractEmbeddedCadThumbnail(model.file, model.ext)
      : modelViewer
        ? await modelViewer.captureSnapshot('image/png', 768)
        : model.thumbBlob;

    if (!pngBlob) {
      showToast(L('Нет превью для сохранения.', 'No preview available to save.'), 'error');
      return;
    }

    if (isDirectWriteAllowed()) {
      const origCustom = model.customThumbBlob;
      model.customThumbBlob = pngBlob;
      const res = await exportPreviews({
        models: [model],
        rootHandle: model.rootHandle || state.rootHandle,
        canWriteDirectly: true,
        renderer: getThumbRenderer(),
        placement: 'subfolder-each',
        mimeType: 'image/png',
        resolution: 512,
        skipExisting: false,
      });
      model.customThumbBlob = origCustom;
      if (res.written > 0) {
        showToast(
          L(`Сохранено в _stlker_previews/${model.name}.png`, `Saved to _stlker_previews/${model.name}.png`),
          'success'
        );
        refreshCacheInfo(true);
      }
    } else {
      triggerDownload(pngBlob, `${model.name}.png`);
      showToast(L(`Скачано ${model.name}.png`, `Downloaded ${model.name}.png`), 'success');
    }
  } catch (err) {
    showToast(L(`Ошибка сохранения: ${err.message}`, `Save error: ${err.message}`), 'error');
  }
}

async function handleDownloadSinglePng() {
  if (!state.viewerModelId) return;
  const model = state.models.find((m) => m.id === state.viewerModelId);
  if (!model) return;
  const blob = isPreviewOnlyFormat(model.ext)
    ? await extractEmbeddedCadThumbnail(model.file, model.ext)
    : modelViewer
      ? await modelViewer.captureSnapshot('image/png', 1024)
      : null;
  if (blob) triggerDownload(blob, `${model.name}.png`);
}

function getActiveRootModels() {
  const activeRootId = state.activeFolder ? state.activeFolder.split('/')[0] : (state.roots[0]?.id || '');
  if (!activeRootId) return [...state.models];
  return state.models.filter((m) => m.rootId === activeRootId);
}

// ---------- Export Modal ----------
function openExportModal(preferSelected = false) {
  const visible = getFilteredModels();
  const selected = state.models.filter((m) => state.selectedIds.has(m.id));
  const activeRootModels = getActiveRootModels();

  el.scopeVisibleCount.textContent = String(visible.length);
  el.scopeSelectedCount.textContent = String(selected.length);
  el.scopeAllCount.textContent = String(activeRootModels.length);

  el.scopeSelectedWrap.style.display = selected.length > 0 ? 'block' : 'none';

  const targetScope = preferSelected && selected.length > 0 ? 'selected' : 'visible';
  const radio = document.querySelector(`input[name="exportScope"][value="${targetScope}"]`);
  if (radio) radio.checked = true;

  el.exportProgress.hidden = true;
  el.btnStartExport.disabled = false;

  if (isDirectWriteAllowed()) {
    el.exportModalTitle.textContent = t('exportTitleDisk');
    el.exportWriteModeNote.textContent = t('exportSubDisk');
  } else {
    el.exportModalTitle.textContent = t('exportTitleZip');
    el.exportWriteModeNote.textContent = t('exportSubZip');
  }

  el.exportModal.hidden = false;
}

let exportAborted = false;

function closeExportModal() {
  if (state.isExporting) {
    exportAborted = true;
    el.exportProgressText.textContent = 'Останавливаем экспорт...';
    el.btnCancelExport.disabled = true;
    return;
  }
  el.exportModal.hidden = true;
}

async function handleStartExport() {
  if (state.isExporting) return;

  const scope = document.querySelector('input[name="exportScope"]:checked')?.value || 'visible';
  const placement = document.querySelector('input[name="exportPlacement"]:checked')?.value || 'subfolder-each';
  const mimeType = document.querySelector('input[name="exportFormat"]:checked')?.value || 'image/png';
  const resolution = Number(document.querySelector('input[name="exportResolution"]:checked')?.value) || 512;
  const skipExisting = el.exportSkipExisting.checked;

  let targetModels = [];
  if (scope === 'selected') {
    targetModels = state.models.filter((m) => state.selectedIds.has(m.id));
  } else if (scope === 'all') {
    targetModels = getActiveRootModels();
  } else {
    targetModels = getFilteredModels();
  }

  if (targetModels.length === 0) {
    showToast(L('Нет моделей для экспорта.', 'No models to export.'), 'error');
    return;
  }

  state.isExporting = true;
  exportAborted = false;
  el.btnStartExport.disabled = true;
  el.btnCancelExport.textContent = 'Остановить';
  el.btnCancelExport.disabled = false;
  el.exportProgress.hidden = false;

  try {
    const result = await exportPreviews({
      models: targetModels,
      rootHandle: isDirectWriteAllowed() ? state.rootHandle : null,
      canWriteDirectly: isDirectWriteAllowed(),
      renderer: getThumbRenderer(),
      placement,
      mimeType,
      resolution,
      skipExisting,
      shouldAbort: () => exportAborted,
      onProgress: ({ current, total, name }) => {
        el.exportProgressText.textContent = `Экспорт: ${name}`;
        el.exportProgressCount.textContent = `${current} / ${total}`;
        el.exportProgressFill.style.width = `${Math.round((current / total) * 100)}%`;
      },
    });

    const prefix = result.aborted ? 'Остановлено. ' : 'Готово! ';
    const placeLabel =
      placement === 'subfolder-each'
        ? 'подпапки _stlker_previews внутри каждой папки'
        : placement === 'subfolder-root'
          ? 'общую папку _stlker_previews в корне'
          : 'рядом с исходными файлами (.preview.*)';

    if (result.mode === 'disk') {
      const partsRu = [`Сохранено: ${result.written}`];
      const partsEn = [`Saved: ${result.written}`];
      if (result.skipped > 0) {
        partsRu.push(`пропущено (уже есть): ${result.skipped}`);
        partsEn.push(`skipped (existing): ${result.skipped}`);
      }
      if (result.failed > 0) {
        partsRu.push(`ошибок: ${result.failed}`);
        partsEn.push(`failed: ${result.failed}`);
      }
      const prefixEn = exportAborted ? 'Stopped early. ' : '';
      const placeLabelEn =
        placement === 'subfolder'
          ? '_stlker_previews subfolder in each folder'
          : placement === 'root'
            ? 'shared root _stlker_previews folder'
            : 'next to source files (.preview.*)';
      showToast(
        L(`${prefix}${partsRu.join(', ')}`, `${prefixEn}${partsEn.join(', ')}`),
        'success',
        L(
          `Куда: ${placeLabel}. Разрешение: ${resolution}×${resolution} px, формат: ${mimeType.replace('image/', '').toUpperCase()}.`,
          `Destination: ${placeLabelEn}. Resolution: ${resolution}×${resolution} px, format: ${mimeType.replace('image/', '').toUpperCase()}.`
        )
      );
    } else if (result.written > 0) {
      const prefixEn = exportAborted ? 'Stopped early. ' : '';
      showToast(
        L(
          `${prefix}ZIP-архив с ${result.written} превью скачан!`,
          `${prefixEn}ZIP archive with ${result.written} previews downloaded!`
        ),
        'success',
        L(
          `Архив _stlker_previews.zip содержит ${result.written} изображений (${resolution}×${resolution} px) со структурой: ${placeLabel}.`,
          `_stlker_previews.zip contains ${result.written} images (${resolution}×${resolution} px).`
        )
      );
    } else {
      showToast(
        L('Экспорт остановлен.', 'Export stopped.'),
        'info',
        L('Ни один файл не успел сохраниться до остановки.', 'No files were saved before stopping.')
      );
    }

    el.exportModal.hidden = true;
    refreshCacheInfo(true);
    refreshPermissionsUI();
  } catch (err) {
    console.error(err);
    const isPermErr =
      state.canWriteDirectly &&
      /разрешени|permission|NotAllowedError|SecurityError|запис/i.test(err?.message || err?.name || '');

    if (isPermErr) {
      refreshPermissionsUI();
      const useZip = await showConfirmModal({
        title: 'Нет прав на прямую запись',
        message: 'Браузер не разрешил запись в эту папку (права не выданы или папка защищена системой).',
        detail: 'Скачать все превью готовым архивом _stlker_previews.zip с сохранением структуры папок?',
        confirmText: 'Скачать ZIP',
      });
      if (useZip) {
        try {
          el.exportProgress.hidden = false;
          const zipRes = await exportPreviews({
            models: targetModels,
            rootHandle: null,
            canWriteDirectly: false,
            renderer: getThumbRenderer(),
            placement,
            mimeType,
            resolution,
            skipExisting: false,
            shouldAbort: () => exportAborted,
            onProgress: ({ current, total, name }) => {
              el.exportProgressText.textContent = `Упаковка в ZIP: ${name}`;
              el.exportProgressCount.textContent = `${current} / ${total}`;
              el.exportProgressFill.style.width = `${Math.round((current / total) * 100)}%`;
            },
          });
          if (zipRes.written > 0) {
            showToast(
              L(`ZIP-архив с ${zipRes.written} превью скачан!`, `ZIP archive with ${zipRes.written} previews downloaded!`),
              'success',
              L(
                'Прямая запись была недоступна, поэтому превью упакованы в _stlker_previews.zip.',
                'Direct disk write was unavailable, so previews were packaged into _stlker_previews.zip.'
              )
            );
          }
          el.exportModal.hidden = true;
        } catch (zipErr) {
          showToast(L(`Ошибка создания ZIP: ${zipErr.message}`, `ZIP creation error: ${zipErr.message}`), 'error');
        }
      }
    } else {
      showToast(L(`Ошибка экспорта: ${err.message}`, `Export error: ${err.message}`), 'error');
    }
  } finally {
    state.isExporting = false;
    exportAborted = false;
    el.btnStartExport.disabled = false;
    el.btnCancelExport.textContent = 'Отмена';
    el.btnCancelExport.disabled = false;
    el.exportProgress.hidden = true;
  }
}

async function handleCleanupPreviews(refreshModal = false) {
  if (!isDirectWriteAllowed()) {
    showToast(
      L(
        'Запись отключена или недоступна. Разрешите запись в «Правах доступа к папке».',
        'Writing is disabled or unavailable. Allow writing in "Folder Permissions".'
      )
    );
    return;
  }
  const existing = await listAllWorkspaceDiskPreviews();
  if (existing.length === 0) {
    showToast(
      L('Сгенерированных папок _stlker_previews не найдено.', 'No generated _stlker_previews folders found.'),
      'info',
      L(
        'В открытых папках нет ни одной папки _stlker_previews или файлов *.preview.*.',
        'No _stlker_previews folders or *.preview.* files exist in opened folders.'
      )
    );
    return;
  }
  const confirmed = await showConfirmModal({
    title: 'Удалить папки _stlker_previews?',
    message: `Будут удалены все папки _stlker_previews и файлы *.preview.* (${existing.length} шт.) в открытых папках.`,
    detail: 'Исходные 3D-модели останутся нетронутыми.',
    confirmText: 'Удалить все',
  });
  if (!confirmed) return;

  try {
    let totalDirs = 0;
    let totalFiles = 0;
    for (const r of state.roots) {
      if (!r.handle) continue;
      const { removedDirs, removedFiles } = await cleanupGeneratedPreviews(r.handle);
      totalDirs += removedDirs;
      totalFiles += removedFiles;
    }
    for (const m of state.models) {
      if (m.thumbSource === 'disk') m.thumbSource = 'rendered';
    }
    cachedDiskPreviewCount = 0;
    showToast(
      L(
        `Очищено: папок _stlker_previews — ${totalDirs}, файлов .preview — ${totalFiles}`,
        `Cleaned: _stlker_previews folders — ${totalDirs}, .preview files — ${totalFiles}`
      ),
      'success',
      L(
        'Удалены только сгенерированные превью. Исходные 3D-модели не затронуты.',
        'Only generated previews were removed. Original 3D models are untouched.'
      )
    );
    await refreshCacheInfo(true);
    if (refreshModal) {
      await renderDiskPreviewsModalList();
    }
  } catch (err) {
    showToast(L(`Ошибка очистки: ${err.message}`, `Cleanup error: ${err.message}`), 'error');
  }
}

// ---------- Disk Previews Inspector Modal ----------
let diskModalUrls = [];

function revokeDiskModalUrls() {
  for (const url of diskModalUrls) URL.revokeObjectURL(url);
  diskModalUrls = [];
}

async function openDiskPreviewsModal() {
  if (!state.rootHandle) {
    showToast(
      L(
        'Сначала откройте папку на компьютере, чтобы посмотреть _stlker_previews.',
        'Open a folder on your PC first to inspect _stlker_previews.'
      )
    );
    return;
  }
  el.diskPreviewsModal.hidden = false;
  await renderDiskPreviewsModalList();
}

function closeDiskPreviewsModal() {
  el.diskPreviewsModal.hidden = true;
  revokeDiskModalUrls();
  el.diskPreviewsList.innerHTML = '';
}

async function renderDiskPreviewsModalList() {
  revokeDiskModalUrls();
  const items = await listAllWorkspaceDiskPreviews();
  cachedDiskPreviewCount = items.length;
  if (items.length === 0) {
    for (const m of state.models) {
      if (m.thumbSource === 'disk') m.thumbSource = 'rendered';
    }
  }
  refreshCacheInfo(false);
  items.sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0));

  let totalBytes = 0;
  for (const it of items) totalBytes += it.size || 0;

  el.diskPreviewsModalSummary.textContent = `${items.length} превью • ${formatBytes(totalBytes)}`;
  el.btnClearAllDiskPreviewsModal.disabled = items.length === 0;
  el.diskPreviewsList.innerHTML = '';

  if (items.length === 0) {
    el.diskPreviewsList.innerHTML = '<div class="cache-empty">В этой папке пока нет сохранённых превью в _stlker_previews.</div>';
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'cache-item';

    const img = document.createElement('img');
    img.className = 'cache-item-thumb';
    img.alt = item.name;
    const url = URL.createObjectURL(item.file);
    diskModalUrls.push(url);
    img.src = url;

    const info = document.createElement('div');
    info.className = 'cache-item-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'cache-item-name';
    nameEl.textContent = item.name;
    nameEl.title = item.relPath;

    const metaEl = document.createElement('div');
    metaEl.className = 'cache-item-meta';
    metaEl.textContent = `${item.relPath} • ${formatBytes(item.size)}`;

    info.append(nameEl, metaEl);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-icon';
    delBtn.title = 'Удалить этот файл превью с диска';
    delBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    delBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        await deleteSingleDiskPreview(item, item.rootHandle || state.rootHandle);
        for (const m of state.models) {
          if (
            m.thumbSource === 'disk' &&
            m.folder === item.virtualModelFolder &&
            (m.name === item.modelName || m.baseName === item.baseName)
          ) {
            m.thumbSource = 'rendered';
          }
        }
        await refreshCacheInfo(true);
        await renderDiskPreviewsModalList();
        showToast(
          L(`Удалено превью ${item.name}`, `Deleted preview ${item.name}`),
          'info',
          L(`Файл ${item.relPath} удалён с диска.`, `File ${item.relPath} removed from disk.`)
        );
      } catch (err) {
        showToast(L(`Не удалось удалить: ${err.message}`, `Failed to delete: ${err.message}`), 'error');
      }
    });

    row.title = 'Нажмите, чтобы открыть 3D-модель';
    row.addEventListener('click', () => {
      const match =
        state.models.find(
          (m) => m.name === item.modelName && m.folder === item.virtualModelFolder
        ) ||
        state.models.find((m) => m.name === item.modelName && m.rootId === item.rootId) ||
        state.models.find((m) => m.name === item.modelName);

      if (match) {
        closeDiskPreviewsModal();
        if (state.activeFolder !== match.folder) {
          navigateToFolder(match.folder);
        }
        openViewer(match.id);
      } else {
        showToast(
          L(
            `Исходная 3D-модель для «${item.name}» не найдена в открытой папке.`,
            `Source 3D model for "${item.name}" was not found in the open folder.`
          )
        );
      }
    });

    row.append(img, info, delBtn);
    fragment.appendChild(row);
  }

  el.diskPreviewsList.appendChild(fragment);
}

// ---------- Cache Inspector Modal ----------
let cacheModalUrls = [];

function revokeCacheModalUrls() {
  for (const url of cacheModalUrls) URL.revokeObjectURL(url);
  cacheModalUrls = [];
}

async function openCacheModal() {
  el.cacheModal.hidden = false;
  await renderCacheModalList();
}

function closeCacheModal() {
  el.cacheModal.hidden = true;
  revokeCacheModalUrls();
  el.cacheList.innerHTML = '';
}

async function renderCacheModalList() {
  revokeCacheModalUrls();
  const items = await getAllCachedThumbnails();
  items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  let totalBytes = 0;
  for (const it of items) {
    if (it.blob?.size) totalBytes += it.blob.size;
  }

  el.cacheModalSummary.textContent = `${items.length} превью • ${formatBytes(totalBytes)}`;
  el.btnClearAllCacheModal.disabled = items.length === 0;
  el.cacheList.innerHTML = '';

  if (items.length === 0) {
    el.cacheList.innerHTML = '<div class="cache-empty">Кэш браузера пуст.</div>';
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const item of items) {
    const parts = (item.key || '').split('::');
    const rootName = parts[0] || '';
    const relPath = parts[1] || item.key;
    const fileName = relPath.split('/').pop();
    const thumbBytes = item.blob?.size || 0;

    const row = document.createElement('div');
    row.className = 'cache-item';

    const img = document.createElement('img');
    img.className = 'cache-item-thumb';
    img.alt = fileName;
    if (item.blob) {
      const url = URL.createObjectURL(item.blob);
      cacheModalUrls.push(url);
      img.src = url;
    }

    const info = document.createElement('div');
    info.className = 'cache-item-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'cache-item-name';
    nameEl.textContent = fileName;
    nameEl.title = `${rootName}/${relPath}`;

    const metaEl = document.createElement('div');
    metaEl.className = 'cache-item-meta';
    metaEl.textContent = `${rootName}/${relPath} • превью ${formatBytes(thumbBytes)}`;

    info.append(nameEl, metaEl);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-icon';
    delBtn.title = 'Удалить из кэша';
    delBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    delBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await deleteCachedThumbnail(item.key);
      await refreshCacheInfo();
      await renderCacheModalList();
    });

    row.title = 'Нажмите, чтобы открыть модель в 3D-просмотрщике';
    row.addEventListener('click', () => {
      const match = state.models.find(
        (m) => m.relativePath === relPath && (rootName === '' || m.rootName === rootName)
      );
      if (match) {
        closeCacheModal();
        if (state.activeFolder !== match.folder) {
          navigateToFolder(match.folder);
        }
        openViewer(match.id);
      } else {
        showToast(
          L(
            `Чтобы открыть «${fileName}» в 3D, сначала откройте папку «${rootName || 'с моделями'}».`,
            `To open "${fileName}" in 3D, first open the folder "${rootName || 'containing models'}".`
          )
        );
      }
    });

    row.append(img, info, delBtn);
    fragment.appendChild(row);
  }

  el.cacheList.appendChild(fragment);
}

// ---------- Event Listeners ----------
el.btnOpenFolder.addEventListener('click', () => handleOpenFolder(false));
el.btnWelcomeOpen.addEventListener('click', () => handleOpenFolder(false));
el.fallbackFolderInput.addEventListener('change', handleFallbackFolderChange);

el.btnDiskPreviewsRow.addEventListener('click', openDiskPreviewsModal);
el.btnSidebarClearDiskPreviews.addEventListener('click', () => handleCleanupPreviews(false));
el.btnCloseDiskPreviewsModal.addEventListener('click', closeDiskPreviewsModal);
el.btnDoneDiskPreviewsModal.addEventListener('click', closeDiskPreviewsModal);
el.diskPreviewsModal.addEventListener('click', (e) => {
  if (e.target === el.diskPreviewsModal) closeDiskPreviewsModal();
});
el.btnClearAllDiskPreviewsModal.addEventListener('click', () => handleCleanupPreviews(true));

async function handleClearCacheWithConfirm(refreshModal = false) {
  const count = await getCacheCount();
  if (count === 0) {
    showToast(L('Кэш браузера уже пуст.', 'Browser cache is already empty.'));
    return;
  }
  const ok = await showConfirmModal({
    title: 'Очистить кэш браузера?',
    message: `Будут удалены ${count} превью из локального кэша браузера.`,
    detail: 'Исходные 3D-модели и сохранённые папки _stlker_previews на диске останутся нетронутыми.',
    confirmText: 'Очистить кэш',
  });
  if (!ok) return;

  await clearCache();
  await refreshCacheInfo();
  if (refreshModal) {
    await renderCacheModalList();
  }
  showToast(
    L('Кэш превью в браузере очищен.', 'Browser thumbnail cache cleared.'),
    'success',
    L(
      `Удалено ${count} превью из локального хранилища IndexedDB браузера. Файлы на диске и папки _stlker_previews не затронуты.`,
      `Removed ${count} thumbnails from local browser IndexedDB. Disk files and _stlker_previews folders are untouched.`
    )
  );
}

el.btnLogModal.addEventListener('click', openLogModal);
el.btnCloseLogModal.addEventListener('click', closeLogModal);
el.btnDoneLogModal.addEventListener('click', closeLogModal);
el.logModal.addEventListener('click', (e) => {
  if (e.target === el.logModal) closeLogModal();
});
el.btnClearLog.addEventListener('click', () => {
  activityLog.length = 0;
  el.logBadge.hidden = true;
  renderLogModalList();
});

el.cacheInfo.addEventListener('click', openCacheModal);
el.btnSidebarClearCache.addEventListener('click', () => handleClearCacheWithConfirm(false));
el.btnCloseCacheModal.addEventListener('click', closeCacheModal);
el.btnDoneCacheModal.addEventListener('click', closeCacheModal);
el.cacheModal.addEventListener('click', (e) => {
  if (e.target === el.cacheModal) closeCacheModal();
});
el.btnClearAllCacheModal.addEventListener('click', () => handleClearCacheWithConfirm(true));

el.btnResetFormats.addEventListener('click', () => {
  state.activeFormats.clear();
  renderSidebar();
  renderGallery();
});

let searchDebounceTimer = null;
el.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    renderSidebar();
    renderGallery();
  }, 150);
});

el.sortSelect.addEventListener('change', (e) => {
  state.sortBy = e.target.value;
  renderGallery();
});

el.cardSizeSlider.addEventListener('input', (e) => {
  document.documentElement.style.setProperty('--card-size', `${e.target.value}px`);
});

el.btnSelectAll.addEventListener('click', () => {
  const visible = getFilteredModels();
  const allSelected = visible.length > 0 && visible.every((m) => state.selectedIds.has(m.id));
  if (allSelected) {
    for (const m of visible) state.selectedIds.delete(m.id);
  } else {
    for (const m of visible) state.selectedIds.add(m.id);
  }
  renderGallery();
  updateSelectionBar();
});

el.btnClearSelection.addEventListener('click', () => {
  state.selectedIds.clear();
  renderGallery();
  updateSelectionBar();
});

el.btnRefreshFolder?.addEventListener('click', () => {
  if (state.activeFolder) refreshFolder(state.activeFolder);
});

el.btnExportModal.addEventListener('click', () => openExportModal(false));
el.btnExportSelected.addEventListener('click', () => openExportModal(true));
el.btnCloseExport.addEventListener('click', closeExportModal);
el.btnCancelExport.addEventListener('click', closeExportModal);
el.btnStartExport.addEventListener('click', handleStartExport);
el.exportModal.addEventListener('click', (e) => {
  if (e.target === el.exportModal) closeExportModal();
});

// Viewer events
el.btnCloseViewer.addEventListener('click', closeViewer);
el.btnViewerPrev.addEventListener('click', () => navigateViewer(-1));
el.btnViewerNext.addEventListener('click', () => navigateViewer(1));
el.viewerModal.addEventListener('click', (e) => {
  if (e.target === el.viewerModal) closeViewer();
});

el.btnToggleWireframe.addEventListener('click', () => {
  if (!modelViewer) return;
  const next = !modelViewer.wireframe;
  modelViewer.applyWireframe(next);
  el.btnToggleWireframe.classList.toggle('active', next);
});

el.btnToggleGrid.addEventListener('click', () => {
  if (!modelViewer) return;
  const next = !modelViewer.showGrid;
  modelViewer.setGridVisible(next);
  el.btnToggleGrid.classList.toggle('active', next);
});

el.btnToggleRotate.addEventListener('click', () => {
  if (!modelViewer) return;
  const next = !modelViewer.autoRotate;
  modelViewer.setAutoRotate(next);
  el.btnToggleRotate.classList.toggle('active', next);
});

el.btnResetCamera.addEventListener('click', () => {
  modelViewer?.resetCamera();
});

el.gcodeLayerSlider.addEventListener('input', (e) => {
  if (!activeGcodeInfo || !modelViewer) return;
  const layer = Number(e.target.value);
  modelViewer.setGCodeLayer(activeGcodeInfo, layer);
  el.gcodeLayerLabel.textContent = `Слой ${layer} / ${activeGcodeInfo.layersCount}`;
});

el.btnGcodePlay.addEventListener('click', () => {
  if (!activeGcodeInfo || !modelViewer) return;
  if (gcodePlayTimer) {
    stopGcodePlayback();
    return;
  }
  let cur = Number(el.gcodeLayerSlider.value);
  if (cur >= activeGcodeInfo.layersCount) cur = 1;
  el.btnGcodePlay.textContent = '⏸';
  const stepPerTick = Math.max(1, Math.ceil(activeGcodeInfo.layersCount / 140));
  gcodePlayTimer = setInterval(() => {
    if (!activeGcodeInfo || !modelViewer) {
      stopGcodePlayback();
      return;
    }
    cur = Math.min(activeGcodeInfo.layersCount, cur + stepPerTick);
    el.gcodeLayerSlider.value = String(cur);
    modelViewer.setGCodeLayer(activeGcodeInfo, cur);
    el.gcodeLayerLabel.textContent = `Слой ${cur} / ${activeGcodeInfo.layersCount}`;
    if (cur >= activeGcodeInfo.layersCount) {
      stopGcodePlayback();
    }
  }, 40);
});

el.btnCaptureAngle.addEventListener('click', handleCaptureAngle);
el.btnSaveSinglePreview.addEventListener('click', handleSaveSinglePreview);
el.btnDownloadSinglePng.addEventListener('click', handleDownloadSinglePng);

// Keyboard navigation
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
    e.preventDefault();
    toggleSidebar();
    return;
  }
  if (!el.confirmModal.hidden && e.key === 'Escape') {
    resolveConfirmModal(false);
  } else if (!el.browserInfoModal.hidden && e.key === 'Escape') {
    closeBrowserInfoModal();
  } else if (!el.permissionsModal.hidden && e.key === 'Escape') {
    closePermissionsModal();
  } else if (!el.guideModal.hidden && e.key === 'Escape') {
    closeGuideModal();
  } else if (!el.settingsModal.hidden && e.key === 'Escape') {
    closeSettingsModal();
  } else if (!el.formatInfoModal.hidden && e.key === 'Escape') {
    closeFormatInfoModal();
  } else if (!el.viewerModal.hidden) {
    if (e.key === 'Escape') closeViewer();
    else if (e.key === 'ArrowLeft') navigateViewer(-1);
    else if (e.key === 'ArrowRight') navigateViewer(1);
  } else if (!el.diskPreviewsModal.hidden && e.key === 'Escape') {
    closeDiskPreviewsModal();
  } else if (!el.logModal.hidden && e.key === 'Escape') {
    closeLogModal();
  } else if (!el.cacheModal.hidden && e.key === 'Escape') {
    closeCacheModal();
  } else if (!el.exportModal.hidden && e.key === 'Escape') {
    closeExportModal();
  }
});

// Protect against accidental page refresh / tab close when a folder is open or export is running
window.addEventListener('beforeunload', (e) => {
  if (state.models.length > 0 || state.isExporting) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Check if a previous folder session (single or multi-folder) can be resumed in 1 click
let savedLastSession = null;

function getSavedSessionRoots(session) {
  if (!session) return [];
  if (Array.isArray(session.roots) && session.roots.length > 0) {
    return session.roots.filter((r) => r && r.handle);
  }
  if (session.handle) {
    return [{ name: session.rootName || session.handle.name, handle: session.handle }];
  }
  return [];
}

function formatSessionDate(ts) {
  if (!ts) return '';
  const locale = getCurrentLang() === 'en' ? 'en-US' : 'ru-RU';
  return new Date(ts).toLocaleString(locale, {
    day: '2-digit',
    month: getCurrentLang() === 'en' ? 'short' : '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function initLastSessionButton() {
  savedLastSession = await getLastSession();
  const savedRoots = getSavedSessionRoots(savedLastSession);
  if (savedRoots.length === 0) return;

  const datePart = savedLastSession?.savedAt ? ` • ${formatSessionDate(savedLastSession.savedAt)}` : '';
  el.resumeLastFolderText.textContent = `${t('resumeRaid')}${datePart}`;
  el.btnResumeLastFolder.title = savedRoots.map((r) => r.name).join(', ');
  el.btnResumeLastFolder.hidden = false;
}

el.btnResumeLastFolder.addEventListener('click', async () => {
  const savedRoots = getSavedSessionRoots(savedLastSession);
  if (savedRoots.length === 0) return;

  try {
    const loadedWorkspaces = [];
    for (const entry of savedRoots) {
      const handle = entry.handle;
      let perm = 'prompt';
      if (typeof handle.queryPermission === 'function') {
        perm = await handle.queryPermission({ mode: 'read' });
      }
      if (perm !== 'granted' && typeof handle.requestPermission === 'function') {
        perm = await handle.requestPermission({ mode: 'read' });
      }
      if (perm !== 'granted') continue;

      const ws = await scanDirectoryHandle(handle);
      loadedWorkspaces.push(ws);
    }

    if (loadedWorkspaces.length === 0) {
      showToast(L('Доступ к сохранённым папкам не был выдан.', 'Access to saved folders was not granted.'), 'error');
      return;
    }

    const activeIdx = Math.min(
      savedLastSession?.activeRootIndex || 0,
      loadedWorkspaces.length - 1
    );
    const activeDiskSub = savedLastSession?.activeFolder || '';

    loadWorkspace(loadedWorkspaces[0], activeIdx === 0 ? activeDiskSub : '');
    for (let i = 1; i < loadedWorkspaces.length; i++) {
      addFolderToWorkspace(loadedWorkspaces[i]);
    }

    // Restore exact active root & subfolder
    const targetRoot = state.roots[activeIdx];
    if (targetRoot) {
      const targetVirtual = activeDiskSub ? `${targetRoot.id}/${activeDiskSub}` : targetRoot.id;
      if (state.folders.some((f) => f.path === targetVirtual)) {
        navigateToFolder(targetVirtual);
      } else {
        navigateToFolder(targetRoot.id);
      }
    }
  } catch (err) {
    console.warn('Не удалось восстановить последнюю сессию:', err);
    showToast(L('Не удалось восстановить папки — выберите их заново.', 'Failed to restore folders — please select them again.'), 'error');
  }
});

// ---------- Browser Detection & Capabilities Modal ----------
let detectedBrowserEnv = null;

function detectBrowserEnvironment() {
  if (detectedBrowserEnv) return detectedBrowserEnv;
  const ua = navigator.userAgent || '';
  const brands = navigator.userAgentData?.brands?.map((b) => b.brand) || [];
  const hasFSA = supportsFileSystemAccess();

  let name = 'Browser';
  let nameEn = 'Browser';
  let engine = 'Unknown';
  if (/YaBrowser/i.test(ua)) {
    name = 'Яндекс';
    nameEn = 'Yandex';
    engine = 'Chromium';
  } else if (/Edg\//i.test(ua)) {
    name = 'Edge';
    nameEn = 'Edge';
    engine = 'Chromium';
  } else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) {
    name = 'Opera';
    nameEn = 'Opera';
    engine = 'Chromium';
  } else if (/Vivaldi/i.test(ua)) {
    name = 'Vivaldi';
    nameEn = 'Vivaldi';
    engine = 'Chromium';
  } else if (navigator.brave || brands.some((b) => /Brave/i.test(b))) {
    name = 'Brave';
    nameEn = 'Brave';
    engine = 'Chromium';
  } else if (/Firefox\//i.test(ua)) {
    name = 'Firefox';
    nameEn = 'Firefox';
    engine = 'Gecko';
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua) && !/Chromium\//i.test(ua)) {
    name = 'Safari';
    nameEn = 'Safari';
    engine = 'WebKit';
  } else if (/Chrome\//i.test(ua) || /Chromium\//i.test(ua)) {
    name = 'Chrome';
    nameEn = 'Chrome';
    engine = 'Chromium';
  }

  let webglStatus = 'ok'; // ok | software | none
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) {
      webglStatus = 'none';
    } else {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rendererStr)) {
          webglStatus = 'software';
        }
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webglStatus = 'none';
  }

  detectedBrowserEnv = {
    name,
    nameEn,
    engine,
    hasFSA,
    webglStatus,
    isSafariFile: nameEn === 'Safari' && location.protocol === 'file:',
  };
  return detectedBrowserEnv;
}

function getBrowserDisplayName(env) {
  return getCurrentLang() === 'en' ? env.nameEn : env.name;
}

function refreshBrowserBadgeUI() {
  if (!el.btnBrowserBadge) return;
  const env = detectBrowserEnvironment();
  const displayName = getBrowserDisplayName(env);
  const hasLimits = !env.hasFSA || env.webglStatus !== 'ok';

  el.btnBrowserBadge.classList.toggle('compat', hasLimits);
  if (!env.hasFSA) {
    el.browserPillName.textContent = `${displayName} • ZIP`;
  } else if (env.webglStatus !== 'ok') {
    el.browserPillName.textContent = `${displayName} • WebGL`;
  } else {
    el.browserPillName.textContent = displayName;
  }
  el.btnBrowserBadge.title = hasLimits ? t('browserPillTitleCompat') : t('browserPillTitleFull');
}

function renderBrowserInfoModalContent() {
  const env = detectBrowserEnvironment();
  const displayName = getBrowserDisplayName(env);
  const modeText = env.hasFSA ? t('browserModeFull') : t('browserModeCompat');
  el.browserModalSubtitle.textContent = `${displayName} (${env.engine}) — ${modeText}`;

  const caps = [
    {
      title: t('browserCap3dTitle'),
      sub: t('browserCap3dSub'),
      badge: env.webglStatus === 'none' ? t('browserBadgeNoWebgl') : t('browserBadgeWorks'),
      cls: env.webglStatus === 'none' ? 'perm-warn' : 'perm-ok',
    },
    {
      title: t('browserCapWriteTitle'),
      sub: t('browserCapWriteSub'),
      badge: env.hasFSA ? t('browserBadgeFull') : t('browserBadgeZipOnly'),
      cls: env.hasFSA ? 'perm-ok' : 'perm-warn',
    },
    {
      title: t('browserCapResumeTitle'),
      sub: t('browserCapResumeSub'),
      badge: env.hasFSA ? t('browserBadgeWorks') : t('browserBadgeUnavailable'),
      cls: env.hasFSA ? 'perm-ok' : 'perm-off',
    },
    {
      title: t('browserCapRefreshTitle'),
      sub: t('browserCapRefreshSub'),
      badge: env.hasFSA ? t('browserBadgeWorks') : t('browserBadgeReopen'),
      cls: env.hasFSA ? 'perm-ok' : 'perm-off',
    },
    {
      title: t('browserCapWebglTitle'),
      sub: t('browserCapWebglSub'),
      badge:
        env.webglStatus === 'ok'
          ? t('browserBadgeHwOn')
          : env.webglStatus === 'software'
            ? t('browserBadgeSoftware')
            : t('browserBadgeNoWebgl'),
      cls: env.webglStatus === 'ok' ? 'perm-ok' : 'perm-warn',
    },
  ];

  el.browserCapList.innerHTML = '';
  for (const c of caps) {
    const card = document.createElement('div');
    card.className = 'perm-card';

    const info = document.createElement('div');
    const titleEl = document.createElement('strong');
    titleEl.textContent = c.title;
    const subEl = document.createElement('span');
    subEl.textContent = c.sub;
    info.append(titleEl, subEl);

    const badge = document.createElement('span');
    badge.className = `perm-badge ${c.cls}`;
    badge.textContent = c.badge;

    card.append(info, badge);
    el.browserCapList.appendChild(card);
  }

  el.browserNotesBox.innerHTML = '';
  const ul = document.createElement('ul');
  const addTextLi = (text) => {
    const li = document.createElement('li');
    li.textContent = text;
    ul.appendChild(li);
  };
  addTextLi(env.hasFSA ? t('browserNoteFull') : t('browserNoteCompat'));
  if (env.isSafariFile) addTextLi(t('browserNoteSafariFile'));
  if (env.webglStatus === 'software') addTextLi(t('browserNoteSoftwareWebgl'));

  const recLi = document.createElement('li');
  recLi.innerHTML = t('browserNoteRecommended');
  ul.appendChild(recLi);
  el.browserNotesBox.appendChild(ul);
}

function openBrowserInfoModal() {
  renderBrowserInfoModalContent();
  el.browserInfoModal.hidden = false;
}

function closeBrowserInfoModal() {
  el.browserInfoModal.hidden = true;
}

el.btnBrowserBadge?.addEventListener('click', openBrowserInfoModal);
el.btnCloseBrowserModal?.addEventListener('click', closeBrowserInfoModal);
el.btnDoneBrowserModal?.addEventListener('click', closeBrowserInfoModal);
el.browserInfoModal?.addEventListener('click', (e) => {
  if (e.target === el.browserInfoModal) closeBrowserInfoModal();
});

// Initial cache count, browser status & last session check
refreshBrowserBadgeUI();
refreshCacheInfo();
initLastSessionButton();
