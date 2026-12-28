/* ==========================================================================
   Projects Registry — Single source of truth for:
   1) The homepage projects list (#projects-list)
   2) The navbar "Projects" dropdown (#projects-dropdown-menu) on every page

   To add a new project:
   - Append an object to window.PROJECTS below
   - Create /<slug>/index.html for its dedicated page
   ========================================================================== */

window.PROJECTS = [
  {
    id: 'stlker-desktop',
    slug: 'stlker',
    featured: true,
    category: { en: 'DESKTOP APP', ru: 'ДЕСКТОП' },
    name: 'STLker Desktop',
    version: 'v1.1.0',
    hasVersionJson: true,
    price: '$17',
    priceTag: { en: '$17 ONE-TIME', ru: '$17 НАВСЕГДА' },
    specs: 'Windows 10/11 (64-bit) · 6.8 MB · 100% Offline',
    specRows: {
      en: [
        ['System', 'Windows 10 / 11 (64-bit)'],
        ['Package Size', '6.8 MB · Portable / Installer'],
        ['Privacy', '100% Offline · No Telemetry'],
      ],
      ru: [
        ['Система', 'Windows 10 / 11 (64-bit)'],
        ['Размер', '6.8 МБ · Portable / Установщик'],
        ['Приватность', '100% Офлайн · Без телеметрии'],
      ],
    },
    shortDesc: {
      en: 'Offline 3D model explorer for Windows',
      ru: 'Офлайн-проводник 3D-моделей для Windows',
    },
    description: {
      en: 'Fast offline 3D model explorer and file manager for Windows. Supports 16+ 3D & CAD formats with instant thumbnails, dual-pane view, filament weight estimator, G-code layer inspector, and 1-click slicer launch.',
      ru: 'Быстрый офлайн-проводник и менеджер 3D-моделей для Windows. Поддерживает 16+ 3D и CAD форматов: мгновенные превью, двухпанельный режим, расчёт веса филамента, инспектор G-code и запуск слайсера в 1 клик.',
    },
    image: 'stlker/img/cover.jpg',
    icon: 'stlker/img/logo.jpg',
    buyUrl: 'https://daticho4.gumroad.com/l/stlker-desktop',
    ctaOpen: { en: 'Learn more →', ru: 'Подробнее →' },
    ctaBuy: { en: 'Buy on Gumroad · $17', ru: 'Купить на Gumroad · $17' },
  },
  {
    id: 'stlker-web',
    slug: 'stlker-web',
    category: { en: 'BROWSER TRIAL', ru: 'ВЕБ-ВЕРСИЯ' },
    name: 'STLker Web',
    version: 'Free Trial',
    hasVersionJson: false,
    price: 'Free',
    priceTag: { en: 'FREE', ru: 'БЕСПЛАТНО' },
    specs: 'Browser (Chrome / Edge / Brave) · 100% Local · No Install',
    shortDesc: {
      en: 'Free browser trial of STLker',
      ru: 'Бесплатная браузерная пробная версия',
    },
    description: {
      en: 'Try STLker directly in your browser for free. Browse local folders of STL, 3MF, STEP, 3DM, and G-code files with zero uploads — the lightweight browser trial companion to STLker Desktop.',
      ru: 'Попробуйте STLker прямо в браузере бесплатно. Просмотр локальных папок с STL, 3MF, STEP, 3DM и G-code без загрузки в облако — младший брат и пробная версия STLker Desktop.',
    },
    image: 'stlker-web/img/cover.jpg',
    icon: 'stlker-web/img/logo.jpg',
    buyUrl: 'stlker-web/app/',
    buyIsInternal: true,
    ctaOpen: { en: 'About Trial', ru: 'О пробной версии' },
    ctaBuy: { en: 'Launch in Browser →', ru: 'Запустить в браузере →' },
  },
  {
    id: 'meshripper-x',
    slug: 'meshripper-x',
    category: { en: 'CHROME & WEB', ru: 'CHROME И ВЕБ' },
    name: 'MeshRipper X',
    version: 'v1.1.0 · Free',
    hasVersionJson: false,
    price: 'Free',
    priceTag: { en: 'v1.1.0 · FREE', ru: 'v1.1.0 · БЕСПЛАТНО' },
    specs: 'Chrome Extension & Web · STL / 3MF · 100% Offline',
    shortDesc: {
      en: 'Split 3D models by color with seams & pins',
      ru: 'Разделение 3D-моделей по цветам со швами и штифтами',
    },
    description: {
      en: 'Free offline 3D model color splitter for Chrome and web. Paint STL files or import painted 3MF projects, add interlocking seams and alignment pins, and export ready-to-print parts with zero purge waste.',
      ru: 'Бесплатный офлайн-инструмент для разделения 3D-моделей по цветам. Раскрашивайте STL или импортируйте 3MF, добавляйте швы и штифты и экспортируйте готовые детали без отходов на смену филамента.',
    },
    image: 'meshripper-x/img/cover.png',
    icon: 'meshripper-x/img/logo.png',
    buyUrl: 'https://chromewebstore.google.com/detail/ljmimfddllmgipfcbebbbepmhlapnnpm?utm_source=item-share-cb',
    ctaOpen: { en: 'Learn more →', ru: 'Подробнее →' },
    ctaBuy: { en: 'Chrome Web Store ↗', ru: 'Chrome Web Store ↗' },
  },
];

(function () {
  function getRoot() {
    return document.documentElement.getAttribute('data-root') || '.';
  }

  function getActiveProjectId() {
    return document.documentElement.getAttribute('data-project') || '';
  }

  function joinPath(root, rel) {
    return `${root.replace(/\/$/, '')}/${rel.replace(/^\//, '')}`;
  }

  function renderDropdown(lang) {
    const menu = document.getElementById('projects-dropdown-menu');
    if (!menu) return;

    const l = lang === 'ru' ? 'ru' : 'en';
    const root = getRoot();
    const activeId = getActiveProjectId();

    const itemsHtml = window.PROJECTS.map((p) => {
      const pageHref = joinPath(root, `${p.slug}/`);
      const iconSrc = joinPath(root, p.icon);
      const activeClass = p.id === activeId ? ' is-active' : '';
      return `
        <a href="${pageHref}" class="dropdown-item${activeClass}" role="menuitem">
          <img src="${iconSrc}" alt="${p.name}" class="dropdown-item-icon" />
          <span class="dropdown-item-info">
            <span class="dropdown-item-name">${p.name}</span>
            <span class="dropdown-item-sub">${p.shortDesc[l]}</span>
          </span>
        </a>
      `;
    }).join('');

    const allHref = `${root.replace(/\/$/, '')}/`;
    const allLabel = l === 'ru' ? 'Все проекты →' : 'All projects →';

    menu.innerHTML = `
      ${itemsHtml}
      <div class="dropdown-footer">
        <a href="${allHref}" class="dropdown-all-link" role="menuitem">${allLabel}</a>
      </div>
    `;
  }

  function renderProjectsList(lang) {
    const container = document.getElementById('projects-list');
    if (!container) return;

    const l = lang === 'ru' ? 'ru' : 'en';
    const root = getRoot();

    const flagship = window.PROJECTS.find((p) => p.featured) || window.PROJECTS[0];
    const others = window.PROJECTS.filter((p) => p !== flagship);

    let html = '';

    if (flagship) {
      const pageHref = joinPath(root, `${flagship.slug}/`);
      const imgSrc = joinPath(root, flagship.image);
      const iconSrc = joinPath(root, flagship.icon);
      const buyHref = flagship.buyIsInternal ? joinPath(root, flagship.buyUrl) : flagship.buyUrl;
      const buyAttrs = flagship.buyIsInternal ? '' : 'target="_blank" rel="noopener noreferrer"';
      const rows = (flagship.specRows && flagship.specRows[l]) || [];
      const specTableHtml = rows.length
        ? `<table class="spec-table">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`
        : '';

      html += `
        <article class="flagship" data-project-id="${flagship.id}">
          <div class="flagship-media">
            <a href="${pageHref}" aria-label="${flagship.name}">
              <img src="${imgSrc}" alt="${flagship.name}" loading="eager" />
            </a>
          </div>
          <div class="flagship-body">
            <div>
              <div class="proj-meta-top">
                <span>NO. 01 · ${flagship.category ? flagship.category[l] : 'DESKTOP'}</span>
                <span class="stamp"><span data-version-for="${flagship.id}">${flagship.version}</span> · ${flagship.priceTag ? flagship.priceTag[l] : flagship.price}</span>
              </div>
              <div class="proj-head">
                <img src="${iconSrc}" alt="${flagship.name}" />
                <h2><a href="${pageHref}">${flagship.name}</a></h2>
              </div>
              <p class="proj-desc">${flagship.description[l]}</p>
              ${specTableHtml}
            </div>
            <div class="project-actions">
              <a href="${buyHref}" ${buyAttrs} class="btn btn-primary">${flagship.ctaBuy[l]}</a>
              <a href="${pageHref}" class="btn btn-secondary">${flagship.ctaOpen[l]}</a>
            </div>
          </div>
        </article>
      `;
    }

    if (others.length) {
      const cardsHtml = others
        .map((p, idx) => {
          const num = String(idx + 2).padStart(2, '0');
          const pageHref = joinPath(root, `${p.slug}/`);
          const imgSrc = joinPath(root, p.image);
          const iconSrc = joinPath(root, p.icon);
          const secondaryHref = p.buyIsInternal ? joinPath(root, p.buyUrl) : p.buyUrl;
          const secondaryAttrs = p.buyIsInternal ? '' : 'target="_blank" rel="noopener noreferrer"';

          return `
            <article class="split-cell" data-project-id="${p.id}">
              <div>
                <div class="proj-meta-top">
                  <span>NO. ${num} · ${p.category ? p.category[l] : 'TOOL'}</span>
                  <span>${p.priceTag ? p.priceTag[l] : p.version}</span>
                </div>
                <a href="${pageHref}" class="split-thumb" aria-label="${p.name}">
                  <img src="${imgSrc}" alt="${p.name}" loading="lazy" />
                </a>
                <div class="proj-head">
                  <img src="${iconSrc}" alt="${p.name}" />
                  <h2><a href="${pageHref}">${p.name}</a></h2>
                </div>
                <p class="proj-desc">${p.description[l]}</p>
              </div>
              <div class="project-actions">
                <a href="${secondaryHref}" ${secondaryAttrs} class="btn btn-secondary btn-sm">${p.ctaBuy[l]}</a>
                <a href="${pageHref}" class="btn btn-secondary btn-sm">${p.ctaOpen[l]}</a>
              </div>
            </article>
          `;
        })
        .join('');

      html += `<div class="split-2">${cardsHtml}</div>`;
    }

    container.innerHTML = html;

    // Auto-sync live version from <slug>/version.json
    window.PROJECTS.forEach((p) => {
      if (!p.hasVersionJson) return;
      fetch(joinPath(root, `${p.slug}/version.json`))
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.version) {
            const el = container.querySelector(`[data-version-for="${p.id}"]`);
            if (el) el.textContent = `v${data.version}`;
          }
        })
        .catch(() => {});
    });
  }

  function initDropdownBehavior() {
    const dropdown = document.querySelector('.nav-dropdown');
    if (!dropdown) return;

    const trigger = dropdown.querySelector('.dropdown-trigger');
    const menu = dropdown.querySelector('.dropdown-menu');
    if (!trigger || !menu) return;

    function setOpen(open) {
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.classList.toggle('is-open', open);
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!menu.classList.contains('is-open'));
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  document.addEventListener('DOMContentLoaded', initDropdownBehavior);

  document.addEventListener('langchange', (e) => {
    renderDropdown(e.detail.lang);
    renderProjectsList(e.detail.lang);
  });
})();
