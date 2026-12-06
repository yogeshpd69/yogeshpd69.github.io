/* ============================================
   YOGESH PANDEY — Portfolio JavaScript
   ============================================ */

const EMAIL_ADDRESS = 'niranjanpd46@gmail.com';
const GITHUB_USER = 'yogeshpd69';
const GH_CACHE_KEY = `gh_repos_cache_${GITHUB_USER}`;
const GH_CACHE_TTL_MS = 60 * 60 * 1000;

document.addEventListener('DOMContentLoaded', () => {
  setFooterYear();
  initThemeToggle();
  initNavbarEffects();
  initMobileMenu();
  initTypingEffect();
  initScrollReveal();
  initCopyButtons();
  initContactForm();
  initBackToTop();
  initProjects();
  refreshIcons();
});

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function setFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ---------- Theme Toggle (Charcoal Default) ---------- */
function initThemeToggle() {
  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;

  const saved = localStorage.getItem('theme');
  document.body.classList.toggle('light-theme', saved === 'light');
  updateThemeIcon(toggleBtn);

  toggleBtn.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    updateThemeIcon(toggleBtn);
  });
}

function updateThemeIcon(toggleBtn) {
  const isLight = document.body.classList.contains('light-theme');
  const icon = toggleBtn.querySelector('i, svg');
  if (!icon) return;

  const replacement = document.createElement('i');
  replacement.setAttribute('data-lucide', isLight ? 'moon' : 'sun');
  replacement.setAttribute('aria-hidden', 'true');
  icon.replaceWith(replacement);
  toggleBtn.setAttribute('aria-label', isLight ? 'Switch to charcoal dark theme' : 'Switch to light theme');
  refreshIcons();
}

/* ---------- Navbar Scroll & Back to Top ---------- */
function initNavbarEffects() {
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('back-to-top');
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const scrollY = window.scrollY;
      if (navbar) navbar.classList.toggle('scrolled', scrollY > 24);
      if (backToTop) backToTop.classList.toggle('visible', scrollY > 400);
      updateActiveNav();
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function updateActiveNav() {
  const sections = document.querySelectorAll('main section[id]');
  const scrollPos = window.scrollY + 130;

  sections.forEach((section) => {
    const top = section.offsetTop;
    const height = section.offsetHeight;
    const id = section.getAttribute('id');
    const link = document.querySelector(`[data-nav="${id}"]`);
    if (!link) return;

    if (scrollPos >= top && scrollPos < top + height) {
      document.querySelectorAll('[data-nav]').forEach((item) => item.classList.remove('active'));
      link.classList.add('active');
    }
  });
}

/* ---------- Mobile Menu ---------- */
function initMobileMenu() {
  const hamburger = document.getElementById('nav-hamburger');
  const navLinks = document.getElementById('nav-links');
  if (!hamburger || !navLinks) return;

  const setOpen = (open) => {
    navLinks.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
  };

  hamburger.addEventListener('click', () => {
    setOpen(!navLinks.classList.contains('open'));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) {
      setOpen(false);
    }
  });

  document.addEventListener('click', (e) => {
    if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) {
      setOpen(false);
    }
  });
}

/* ---------- Typing Subtitle ---------- */
function initTypingEffect() {
  const typingElement = document.getElementById('typing-text');
  if (!typingElement) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phrases = [
    'full-stack systems',
    'Flutter applications',
    'Python desktop utilities',
    'clean developer tools',
  ];

  if (prefersReduced) {
    typingElement.textContent = phrases[0];
    return;
  }

  let wordIndex = 0;
  let charIndex = phrases[0].length;
  let isDeleting = true;

  function tick() {
    const current = phrases[wordIndex];
    let delay = 75;

    if (isDeleting) {
      charIndex = Math.max(0, charIndex - 1);
      typingElement.textContent = current.slice(0, charIndex);
      delay = 40;
      if (charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % phrases.length;
        delay = 320;
      }
    } else {
      charIndex = Math.min(current.length, charIndex + 1);
      typingElement.textContent = current.slice(0, charIndex);
      delay = 75;
      if (charIndex === current.length) {
        isDeleting = true;
        delay = 2200;
      }
    }

    window.setTimeout(tick, delay);
  }

  window.setTimeout(tick, 1800);
}

/* ---------- Scroll Reveal ---------- */
let revealObserver = null;

function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('active'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  elements.forEach((el) => revealObserver.observe(el));
}

/* ---------- Projects (Approved List + Live GitHub Metadata) ---------- */
async function initProjects() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  try {
    const res = await fetch('data/projects.json', { cache: 'no-cache' });
    if (!res.ok) return;

    const config = await res.json();
    const approvedProjects = Array.isArray(config.projects) ? config.projects : [];
    if (approvedProjects.length === 0) return;

    renderProjects(grid, approvedProjects);

    const liveRepos = await fetchCachedGitHubRepos(config.githubUsername || GITHUB_USER);
    if (!liveRepos) return;

    const repoMap = new Map(liveRepos.map((repo) => [repo.name, repo]));
    const hydrated = approvedProjects.map((project) => {
      const remote = repoMap.get(project.repo);
      if (!remote) return project;
      return {
        ...project,
        url: remote.html_url || project.url,
        liveUrl: remote.homepage ? remote.homepage.trim() : project.liveUrl,
        language: remote.language || project.language,
        stars: Number(remote.stargazers_count || project.stars || 0),
        pushedAt: remote.pushed_at || project.pushedAt,
      };
    });

    renderProjects(grid, hydrated);
  } catch {
    // Keep static HTML fallback rendered if fetch fails (e.g., file:// preview or offline)
  }
}

async function fetchCachedGitHubRepos(username) {
  try {
    const cachedRaw = localStorage.getItem(GH_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.timestamp < GH_CACHE_TTL_MS && Array.isArray(cached.repos)) {
        return cached.repos;
      }
    }
  } catch {
    // Ignore storage errors
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) return null;
    const repos = await res.json();
    if (!Array.isArray(repos)) return null;

    try {
      localStorage.setItem(GH_CACHE_KEY, JSON.stringify({ timestamp: Date.now(), repos }));
    } catch {
      // Ignore quota errors
    }

    return repos;
  } catch {
    return null;
  }
}

function isSafeHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatMonthYear(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function renderProjects(grid, projects) {
  const fragment = document.createDocumentFragment();

  for (const project of projects) {
    const card = document.createElement('article');
    card.className = 'project-card reveal active';

    const top = document.createElement('div');
    top.className = 'project-top';

    const lang = document.createElement('span');
    lang.className = 'project-lang';
    lang.textContent = project.language || 'Code';
    top.appendChild(lang);

    const links = document.createElement('div');
    links.className = 'project-links';

    if (isSafeHttpUrl(project.liveUrl)) {
      const liveAnchor = document.createElement('a');
      liveAnchor.href = project.liveUrl;
      liveAnchor.target = '_blank';
      liveAnchor.rel = 'noopener noreferrer';
      liveAnchor.setAttribute('aria-label', `Live demo for ${project.title}`);
      liveAnchor.title = 'Live Demo';
      const extIcon = document.createElement('i');
      extIcon.setAttribute('data-lucide', 'external-link');
      extIcon.setAttribute('aria-hidden', 'true');
      liveAnchor.appendChild(extIcon);
      links.appendChild(liveAnchor);
    }

    if (isSafeHttpUrl(project.url)) {
      const repoAnchor = document.createElement('a');
      repoAnchor.href = project.url;
      repoAnchor.target = '_blank';
      repoAnchor.rel = 'noopener noreferrer';
      repoAnchor.setAttribute('aria-label', `GitHub repository for ${project.title}`);
      repoAnchor.title = 'Source Code';
      const ghIcon = document.createElement('i');
      ghIcon.setAttribute('data-lucide', 'github');
      ghIcon.setAttribute('aria-hidden', 'true');
      repoAnchor.appendChild(ghIcon);
      links.appendChild(repoAnchor);
    }

    top.appendChild(links);
    card.appendChild(top);

    const title = document.createElement('h3');
    title.textContent = project.title || project.repo;
    card.appendChild(title);

    const desc = document.createElement('p');
    desc.textContent = project.description || '';
    card.appendChild(desc);

    const footer = document.createElement('div');
    footer.className = 'project-footer';

    const tags = document.createElement('div');
    tags.className = 'project-tags';
    for (const tagLabel of (project.tags || []).slice(0, 4)) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = tagLabel;
      tags.appendChild(tag);
    }
    footer.appendChild(tags);

    const metaRight = document.createElement('div');
    metaRight.className = 'project-meta-right';

    if (Number(project.stars) > 0) {
      const starsEl = document.createElement('span');
      starsEl.className = 'project-stars';
      const starIcon = document.createElement('i');
      starIcon.setAttribute('data-lucide', 'star');
      starIcon.setAttribute('aria-hidden', 'true');
      starsEl.appendChild(starIcon);
      starsEl.appendChild(document.createTextNode(String(project.stars)));
      metaRight.appendChild(starsEl);
    }

    const updatedText = formatMonthYear(project.pushedAt);
    if (updatedText) {
      const updatedEl = document.createElement('span');
      updatedEl.className = 'project-updated';
      updatedEl.textContent = updatedText;
      metaRight.appendChild(updatedEl);
    }

    footer.appendChild(metaRight);
    card.appendChild(footer);
    fragment.appendChild(card);
  }

  grid.replaceChildren(fragment);
  refreshIcons();
}

/* ---------- Copy Email Button ---------- */
function initCopyButtons() {
  const buttons = document.querySelectorAll('[data-copy]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-copy');
      if (!text) return;
      const label = btn.querySelector('span');
      const original = label ? label.textContent : 'Copy';

      try {
        await navigator.clipboard.writeText(text);
        if (label) label.textContent = 'Copied';
      } catch {
        if (label) label.textContent = text;
      }

      window.setTimeout(() => {
        if (label) label.textContent = original;
      }, 2000);
    });
  });
}

/* ---------- Direct Mailto Form ---------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  if (!form || !statusEl) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = (form.elements.namedItem('name')?.value || '').trim();
    const senderEmail = (form.elements.namedItem('email')?.value || '').trim();
    const subjectInput = (form.elements.namedItem('subject')?.value || '').trim();
    const message = (form.elements.namedItem('message')?.value || '').trim();

    const subject = subjectInput || `Portfolio message from ${name || 'Visitor'}`;
    const body = [
      `Name: ${name}`,
      `Email: ${senderEmail}`,
      '',
      message,
    ].join('\n');

    const mailtoUrl = `mailto:${EMAIL_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoUrl;

    statusEl.className = 'form-status success';
    statusEl.replaceChildren();
    statusEl.appendChild(document.createTextNode('Your email draft is ready. If your mail app did not open, '));
    const directLink = document.createElement('a');
    directLink.href = mailtoUrl;
    directLink.textContent = `click here to email ${EMAIL_ADDRESS}`;
    statusEl.appendChild(directLink);
    statusEl.appendChild(document.createTextNode('.'));
  });
}

/* ---------- Back to Top ---------- */
function initBackToTop() {
  const backToTop = document.getElementById('back-to-top');
  if (!backToTop) return;

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}
