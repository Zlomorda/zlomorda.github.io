import { setCurrentLang, applyLanguageToDOM } from './i18n.js';

const SETTINGS_STORAGE_KEY = 'stlker-settings-v1';

export const DEFAULT_SETTINGS = {
  lang: 'ru', // ru | en
  theme: 'obsidian', // obsidian | zone | midnight | light
  accent: '#38bdf8',
  fontFamily: 'system', // system | mono | geometric | serif
  fontScale: 'normal', // compact | normal | large
  radius: 'normal', // sharp | normal | rounded
};

const FONT_STACKS = {
  system: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  mono: "'Cascadia Code', 'JetBrains Mono', Consolas, ui-monospace, monospace",
  geometric: "'Segoe UI Variable', 'Trebuchet MS', 'Nunito', sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
};

const FONT_SCALES = {
  compact: '0.88',
  normal: '1',
  large: '1.16',
};

const RADIUS_PRESETS = {
  sharp: { sm: '3px', md: '4px', lg: '6px' },
  normal: { sm: '6px', md: '10px', lg: '14px' },
  rounded: { sm: '9px', md: '16px', lg: '22px' },
};

function hexToRgba(hex, alpha) {
  const clean = (hex || '#38bdf8').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(56, 189, 248, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function loadUserSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveUserSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Не удалось сохранить настройки:', err);
  }
}

export function applyUserSettings(settings) {
  const root = document.documentElement;
  const s = { ...DEFAULT_SETTINGS, ...settings };

  // Theme attribute drives CSS variable palette
  root.setAttribute('data-theme', s.theme);

  // Accent color & derived soft glow
  root.style.setProperty('--accent', s.accent);
  root.style.setProperty('--accent-soft', hexToRgba(s.accent, 0.15));
  root.style.setProperty('--accent-border', hexToRgba(s.accent, 0.4));

  // Font family & scale multiplier
  root.style.setProperty('--font-main', FONT_STACKS[s.fontFamily] || FONT_STACKS.system);
  root.style.setProperty('--font-mult', FONT_SCALES[s.fontScale] || FONT_SCALES.normal);

  // Border radii
  const rad = RADIUS_PRESETS[s.radius] || RADIUS_PRESETS.normal;
  root.style.setProperty('--radius-sm', rad.sm);
  root.style.setProperty('--radius-md', rad.md);
  root.style.setProperty('--radius-lg', rad.lg);

  // Language
  setCurrentLang(s.lang);
  applyLanguageToDOM();
}
