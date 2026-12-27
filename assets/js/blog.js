/* ==========================================================================
   Blog Posts Registry — Single source of truth for:
   1) The /blog/ index feed and project filter bar (#blog-list)
   2) Automatic Previous / Next post navigation (#post-nav) on post pages

   To add a new devlog or news post:
   - Prepend an object to window.BLOG_POSTS below (newest first)
   - Create /blog/<slug>/index.html for the full article
   - Add https://zlomorda.net/blog/<slug>/ to sitemap.xml
   ========================================================================== */

window.BLOG_POSTS = [
  {
    slug: 'stlker-desktop-v1-1-0',
    date: '2026-12-27',
    project: 'stlker-desktop',
    projectLabel: { en: 'STLker Desktop', ru: 'STLker Desktop' },
    tag: 'release',
    tagLabel: { en: 'Release', ru: 'Релиз' },
    title: {
      en: 'STLker Desktop v1.1.0: Build Plate Grid, 3MF Colors, ViewCube & Tags',
      ru: 'STLker Desktop v1.1.0: стол принтера, цвета 3MF, ViewCube и теги',
    },
    summary: {
      en: 'Our biggest update yet: true-scale printer build plate grid, 3D ViewCube, multi-plate .3mf with full color rendering, multi-slicer & Blender auto-import, gallery tags, and smarter folder sidebar.',
      ru: 'Самое крупное обновление: сетка стола принтера в реальном масштабе, 3D ViewCube, многостоловые .3mf с полным рендерингом цветов, несколько слайсеров с автоимпортом в Blender, теги и умная панель папок.',
    },
    readTime: { en: '3 min read', ru: '3 мин чтения' },
  },
  {
    slug: 'devlog-1-stlker-desktop-v1-1-0',
    date: '2026-12-27',
    project: 'stlker-desktop',
    projectLabel: { en: 'STLker Desktop', ru: 'STLker Desktop' },
    tag: 'devlog',
    tagLabel: { en: 'Devlog', ru: 'Девлог' },
    title: {
      en: "Devlog #1: What's Coming in STLker Desktop v1.1.0",
      ru: 'Devlog #1: Что нового готовится в STLker Desktop v1.1.0',
    },
    summary: {
      en: 'Smart folder sidebar (pin, drag-to-reorder, session restore), instant multi-plate .3mf detection, print bed & cost estimation, clipping planes, and gallery tags.',
      ru: 'Умная панель папок (закрепление, перетаскивание, автовосстановление сессии), мгновенное определение многостоловых .3mf, стол принтера с расчётом стоимости, сечения в 3D-вьювере и теги.',
    },
    readTime: { en: '3 min read', ru: '3 мин чтения' },
  },
  {
    slug: 'launching-zlomorda-devlog',
    date: '2026-12-26',
    project: 'news',
    projectLabel: { en: 'News', ru: 'Новости' },
    tag: 'news',
    tagLabel: { en: 'News', ru: 'Новости' },
    title: {
      en: 'Launching the Zlomorda Devlog',
      ru: 'Запускаем девлог Zlomorda',
    },
    summary: {
      en: 'A dedicated place for release notes, development logs, and project updates across STLker Desktop, STLker Web, and MeshRipper X.',
      ru: 'Отдельный раздел для заметок о разработке, списков изменений и новостей по STLker Desktop, STLker Web и MeshRipper X.',
    },
    readTime: { en: '2 min read', ru: '2 мин чтения' },
  },
  {
    slug: 'stlker-desktop-v1-0-1',
    date: '2026-12-25',
    project: 'stlker-desktop',
    projectLabel: { en: 'STLker Desktop', ru: 'STLker Desktop' },
    tag: 'release',
    tagLabel: { en: 'Release', ru: 'Релиз' },
    title: {
      en: 'STLker Desktop v1.0.1 & Free Browser Trial (STLker Web)',
      ru: 'STLker Desktop v1.0.1 и бесплатная веб-версия STLker Web',
    },
    summary: {
      en: 'Full English localization for all 16+ format info dialogs and tooltips in v1.0.1, plus the release of STLker Web as a zero-install browser trial.',
      ru: 'Полная английская локализация справки по всем 16+ форматам и подсказок в v1.0.1, а также запуск STLker Web — бесплатной пробной версии прямо в браузере.',
    },
    readTime: { en: '3 min read', ru: '3 мин чтения' },
  },
];

(function () {
  let activeFilter = 'all';

  function getRoot() {
    return document.documentElement.getAttribute('data-root') || '.';
  }

  function joinPath(root, rel) {
    return `${root.replace(/\/$/, '')}/${rel.replace(/^\//, '')}`;
  }

  function formatDate(isoDate, lang) {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3) return isoDate;
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    try {
      return new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(date);
    } catch (_) {
      return isoDate;
    }
  }

  function renderBlogList(lang) {
    const container = document.getElementById('blog-list');
    if (!container) return;

    const l = lang === 'ru' ? 'ru' : 'en';
    const root = getRoot();
    const posts =
      activeFilter === 'all'
        ? window.BLOG_POSTS
        : window.BLOG_POSTS.filter((p) => p.project === activeFilter);

    if (!posts.length) {
      container.innerHTML = `<div class="blog-empty">${
        l === 'ru' ? 'В этой категории пока нет записей.' : 'No posts in this category yet.'
      }</div>`;
      return;
    }

    const readLabel = l === 'ru' ? 'Читать →' : 'Read post →';

    container.innerHTML = posts
      .map((p) => {
        const href = joinPath(root, `blog/${p.slug}/`);
        const badgeClass = p.tag === 'release' ? 'post-badge post-badge--release' : 'post-badge';
        const showProject = p.project !== 'news';
        return `
          <a href="${href}" class="post-card">
            <div class="post-card-meta">
              <span class="${badgeClass}">${p.tagLabel[l]}</span>
              ${showProject ? `<span class="post-badge">${p.projectLabel[l]}</span>` : ''}
              <time datetime="${p.date}">${formatDate(p.date, l)}</time>
              <span>·</span>
              <span>${p.readTime[l]}</span>
            </div>
            <h2 class="post-card-title">${p.title[l]}</h2>
            <p class="post-card-summary">${p.summary[l]}</p>
            <span class="post-card-read">${readLabel}</span>
          </a>
        `;
      })
      .join('');
  }

  function renderHomeBlog(lang) {
    const container = document.getElementById('home-blog-list');
    if (!container) return;

    const l = lang === 'ru' ? 'ru' : 'en';
    const root = getRoot();
    const latest = window.BLOG_POSTS.slice(0, 3);

    container.innerHTML = latest
      .map((p) => {
        const href = joinPath(root, `blog/${p.slug}/`);
        const badgeClass = p.tag === 'release' ? 'home-post-badge home-post-badge--release' : 'home-post-badge';
        return `
          <a href="${href}" class="home-post-card">
            <div class="home-post-meta">
              <span class="${badgeClass}">${p.tagLabel[l]}</span>
              <time datetime="${p.date}">${formatDate(p.date, l)}</time>
            </div>
            <h3 class="home-post-title">${p.title[l]}</h3>
            <p class="home-post-summary">${p.summary[l]}</p>
          </a>
        `;
      })
      .join('');
  }

  function renderPostNav(lang) {
    const nav = document.getElementById('post-nav');
    if (!nav) return;

    const currentSlug = document.documentElement.getAttribute('data-post');
    if (!currentSlug) return;

    const idx = window.BLOG_POSTS.findIndex((p) => p.slug === currentSlug);
    if (idx === -1) return;

    const l = lang === 'ru' ? 'ru' : 'en';
    const root = getRoot();
    const newer = idx > 0 ? window.BLOG_POSTS[idx - 1] : null;
    const older = idx < window.BLOG_POSTS.length - 1 ? window.BLOG_POSTS[idx + 1] : null;

    if (!newer && !older) {
      nav.style.display = 'none';
      return;
    }

    const newerHtml = newer
      ? `<a href="${joinPath(root, `blog/${newer.slug}/`)}" class="post-nav-link">
           <span class="post-nav-dir">← ${l === 'ru' ? 'Новее' : 'Newer'}</span>
           <span class="post-nav-title">${newer.title[l]}</span>
         </a>`
      : '<div></div>';

    const olderHtml = older
      ? `<a href="${joinPath(root, `blog/${older.slug}/`)}" class="post-nav-link post-nav-link--next">
           <span class="post-nav-dir">${l === 'ru' ? 'Ранее' : 'Older'} →</span>
           <span class="post-nav-title">${older.title[l]}</span>
         </a>`
      : '<div></div>';

    nav.innerHTML = newerHtml + olderHtml;
  }

  function initFilters() {
    const bar = document.getElementById('blog-filters');
    if (!bar) return;

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      activeFilter = btn.getAttribute('data-filter') || 'all';
      bar.querySelectorAll('[data-filter]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      renderBlogList(window.I18N ? window.I18N.getLang() : 'en');
    });
  }

  document.addEventListener('DOMContentLoaded', initFilters);

  document.addEventListener('langchange', (e) => {
    renderBlogList(e.detail.lang);
    renderHomeBlog(e.detail.lang);
    renderPostNav(e.detail.lang);
  });
})();
