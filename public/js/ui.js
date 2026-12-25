(function (global) {
  const THEME_KEY =
    (global.SIMS_STORAGE_KEYS && global.SIMS_STORAGE_KEYS.THEME) || 'sims_theme';
  const LAST_SEEN_KEY =
    (global.SIMS_STORAGE_KEYS && global.SIMS_STORAGE_KEYS.LAST_SEEN_ANNOUNCEMENTS) ||
    'sims_last_seen_announcements';

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (err) {
      // Ignore storage access errors
    }
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      // Ignore storage access errors
    }
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const iconUse = btn.querySelector('use');
      if (iconUse) {
        iconUse.setAttribute(
          'href',
          `/assets/icons.svg#${next === 'dark' ? 'sun' : 'moon'}`
        );
      }
      btn.setAttribute(
        'aria-label',
        next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      );
      const labelEl = btn.querySelector('[data-theme-label]');
      if (labelEl) {
        labelEl.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
      }
    });
    return next;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    document.documentElement.classList.add('theme-switching');
    document.querySelectorAll('[data-theme-toggle] svg').forEach((svg) => {
      svg.classList.add('theme-spin');
      setTimeout(() => svg.classList.remove('theme-spin'), 260);
    });
    const next = applyTheme(current === 'dark' ? 'light' : 'dark');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('theme-switching');
      });
    });
    return next;
  }

  function createIcon(name, className = 'icon') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `/assets/icons.svg#${name}`);
    svg.appendChild(use);
    return svg;
  }

  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  /**
   * Lightweight, XSS-safe DOM builder (never parses HTML strings).
   */
  function dom(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    if (props && typeof props === 'object') {
      if (props.className) node.className = props.className;
      if (props.id) node.id = props.id;
      if (props.type) node.type = props.type;
      if (props.title) node.title = props.title;
      if (props.text !== undefined) node.textContent = String(props.text);
      if (props.checked !== undefined) node.checked = Boolean(props.checked);
      if (props.value !== undefined) node.value = String(props.value);
      if (props.disabled !== undefined) node.disabled = Boolean(props.disabled);
      if (props.colSpan !== undefined) node.colSpan = props.colSpan;
      if (props.attrs) {
        Object.entries(props.attrs).forEach(([k, v]) => {
          if (v !== undefined && v !== null) node.setAttribute(k, String(v));
        });
      }
      if (props.dataset) {
        Object.entries(props.dataset).forEach(([k, v]) => {
          if (v !== undefined && v !== null) node.dataset[k] = String(v);
        });
      }
      if (props.on) {
        Object.entries(props.on).forEach(([ev, fn]) => {
          if (typeof fn === 'function') node.addEventListener(ev, fn);
        });
      }
    }
    const appendItem = (item) => {
      if (item === null || item === undefined || item === false) return;
      if (Array.isArray(item)) item.forEach(appendItem);
      else if (item instanceof Node) node.appendChild(item);
      else node.appendChild(document.createTextNode(String(item)));
    };
    children.forEach(appendItem);
    return node;
  }

  function debounce(fn, delayMs = 260) {
    let timer = null;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delayMs);
    };
  }

  function getInitials(name) {
    const parts = String(name || 'User')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getGreetingName(name) {
    const honorifics = new Set(['dr', 'dr.', 'prof', 'prof.', 'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'mx', 'mx.']);
    const parts = String(name || 'User')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    while (parts.length > 1 && honorifics.has(parts[0].toLowerCase())) {
      parts.shift();
    }
    return parts[0] || 'User';
  }

  const TILE_PALETTE = ['tile-teal', 'tile-coral', 'tile-sun', 'tile-sky', 'tile-violet', 'tile-lime', 'tile-ink'];
  const DETAIL_COLOR_PALETTE = ['c-teal', 'c-coral', 'c-sun', 'c-violet'];

  function pickReloadIndex(storageKey, count) {
    try {
      const prev = Number.parseInt(sessionStorage.getItem(storageKey) || '-1', 10);
      const next = (prev + 1 + Math.floor(Math.random() * Math.max(1, count - 1))) % count;
      sessionStorage.setItem(storageKey, String(next));
      return next;
    } catch (e) {
      return Math.floor(Math.random() * count);
    }
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shuffleTiles(tileSelector, detailSelector) {
    const tiles = document.querySelectorAll(tileSelector);
    if (tiles.length > 0) {
      let prevFirst = '';
      try { prevFirst = sessionStorage.getItem('sims_tile_first') || ''; } catch (e) {}
      const picked = shuffleArray(TILE_PALETTE);
      if (prevFirst && picked[0] === prevFirst) picked.push(picked.shift());
      try { sessionStorage.setItem('sims_tile_first', picked[0]); } catch (e) {}
      tiles.forEach((tile, idx) => {
        const isSm = tile.classList.contains('tile-sm');
        tile.className = `tile${isSm ? ' tile-sm' : ''} ${picked[idx % picked.length]}`;
      });
    }
    if (detailSelector) {
      const details = document.querySelectorAll(detailSelector);
      const shiftedDetails = shuffleArray(DETAIL_COLOR_PALETTE);
      details.forEach((el, idx) => {
        el.className = `detail-icon ${shiftedDetails[idx % shiftedDetails.length]}`;
      });
    }
  }

  const RELOAD_ACCENT_INDEX = pickReloadIndex('sims_accent_idx', 5);
  const activeAvatarShift = pickReloadIndex('sims_avatar_shift', 6);

  function getAvatarColorClass(name, extraShift = 0) {
    const str = String(name || 'User');
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return `av-${((hash % 6) + activeAvatarShift + Math.max(0, extraShift)) % 6}`;
  }

  function renderAvatar(container, { name, photoUrl, sizeClass = 'avatar-md', ring = false, colorShift = 0 }) {
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);

    const colorClass = getAvatarColorClass(name, colorShift);
    const hasPhoto = Boolean(photoUrl);
    container.className = `avatar ${sizeClass} ${ring ? 'avatar-ring ' : ''}${colorClass}${hasPhoto ? ' avatar-has-photo' : ''}`;

    const initialsEl = document.createElement('span');
    initialsEl.className = 'avatar-initials';
    initialsEl.textContent = getInitials(name);
    container.appendChild(initialsEl);

    if (hasPhoto) {
      const img = document.createElement('img');
      img.className = 'avatar-img hidden';
      img.alt = `${name || 'User'} avatar`;
      const dim =
        sizeClass === 'avatar-xl'
          ? 112
          : sizeClass === 'avatar-lg'
            ? 68
            : sizeClass === 'avatar-sm'
              ? 32
              : 44;
      img.width = dim;
      img.height = dim;

      const fallbackToInitials = () => {
        img.remove();
        container.classList.remove('avatar-has-photo');
        initialsEl.classList.remove('hidden');
      };

      img.addEventListener('load', () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          fallbackToInitials();
          return;
        }
        img.classList.remove('hidden');
        initialsEl.classList.add('hidden');
      });

      img.addEventListener('error', fallbackToInitials);
      img.src = photoUrl;
      container.appendChild(img);
    }
  }

  function animateCountUp(el, target) {
    if (!el) return;
    const end = Number(target) || 0;
    const reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || end === 0) {
      el.textContent = String(end);
      return;
    }

    const duration = 420;
    const start = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(eased * end));
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  let viewSwapSeq = 0;

  function swapView({
    outgoingEl,
    incomingEl,
    onBeforeShow,
    forceSwap = false,
    immediate = false,
    direction = 'forward',
  }) {
    const seq = ++viewSwapSeq;
    const reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isOutVisible =
      Boolean(outgoingEl) && !outgoingEl.classList.contains('hidden');
    const sameVisible = outgoingEl === incomingEl && isOutVisible && !forceSwap;

    const mountIncoming = () => {
      if (seq !== viewSwapSeq) return;
      if (outgoingEl && outgoingEl !== incomingEl) {
        outgoingEl.classList.add('hidden');
        outgoingEl.classList.remove('view-leaving-fwd', 'view-leaving-back');
      }
      if (typeof onBeforeShow === 'function') onBeforeShow();
      if (incomingEl) {
        incomingEl.classList.remove(
          'hidden',
          'view-leaving-fwd',
          'view-leaving-back',
          'slide-in-left',
          'slide-in-right',
          'view-enter'
        );
        if (!reduced && !immediate) {
          void incomingEl.offsetWidth;
          incomingEl.classList.add(
            direction === 'back' ? 'slide-in-left' : 'slide-in-right'
          );
        }
      }
    };

    if (immediate || reduced || !isOutVisible || sameVisible) {
      mountIncoming();
      return;
    }

    outgoingEl.classList.remove('slide-in-left', 'slide-in-right', 'view-enter');
    outgoingEl.classList.add(
      direction === 'back' ? 'view-leaving-back' : 'view-leaving-fwd'
    );
    setTimeout(() => {
      if (seq !== viewSwapSeq) return;
      outgoingEl.classList.add('hidden');
      outgoingEl.classList.remove('view-leaving-fwd', 'view-leaving-back');
      requestAnimationFrame(mountIncoming);
    }, 80);
  }

  function applyStagger(container) {
    if (!container) return;
    container.classList.remove('stagger-list');
    void container.offsetWidth;
    container.classList.add('stagger-list');
  }

  function triggerShake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 320);
  }

  function observeOnce(el, callback) {
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      callback(el);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          callback(el);
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
  }

  function formatRelativeTime(isoString) {
    const ts = new Date(isoString).getTime();
    if (!Number.isFinite(ts)) return '-';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 14) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
    return new Date(ts).toLocaleDateString();
  }

  async function copyToClipboard(text, label = 'Copied') {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      if (global.CampusApi) global.CampusApi.showToast(label, 'success');
      return true;
    } catch (err) {
      if (global.CampusApi) global.CampusApi.showToast('Copy failed', 'error');
      return false;
    }
  }

  function evaluatePasswordStrength(pw) {
    const s = String(pw || '');
    const rules = {
      length: s.length >= 8 && s.length <= 72,
      letter: /[A-Za-z]/.test(s),
      number: /\d/.test(s),
      bonus: s.length >= 12 && /[^A-Za-z0-9]/.test(s),
    };
    let score = 0;
    if (rules.length) score += 1;
    if (rules.letter && rules.number) score += 1;
    if (s.length >= 10 && rules.letter && rules.number) score += 1;
    if (rules.bonus && rules.length && rules.letter && rules.number) score += 1;
    if (s.length === 0) score = 0;

    const labels = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
    return { score, label: labels[score], rules };
  }

  function wirePasswordToggle(inputEl, btnEl) {
    if (!inputEl || !btnEl) return;
    btnEl.addEventListener('click', () => {
      const show = inputEl.type === 'password';
      inputEl.type = show ? 'text' : 'password';
      btnEl.setAttribute('aria-pressed', String(show));
      btnEl.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      const use = btnEl.querySelector('use');
      if (use) {
        use.setAttribute('href', `/assets/icons.svg#${show ? 'eye-off' : 'eye'}`);
      }
    });
  }

  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.classList.contains('hidden') && el.offsetParent !== null);
  }

  /**
   * Trap keyboard Tab focus inside an open modal/drawer and restore focus on close.
   */
  function createFocusTrap(container, onClose) {
    let previousFocus = null;
    let active = false;

    function handleKeydown(e) {
      if (!active) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (onClose) onClose();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    return {
      activate() {
        previousFocus = document.activeElement;
        active = true;
        document.addEventListener('keydown', handleKeydown);
        const focusables = getFocusableElements(container);
        if (focusables[0]) {
          focusables[0].focus();
        }
      },
      deactivate() {
        active = false;
        document.removeEventListener('keydown', handleKeydown);
        if (previousFocus && typeof previousFocus.focus === 'function') {
          previousFocus.focus();
        }
      },
    };
  }

  function getLastSeenAnnouncements() {
    try {
      const val = localStorage.getItem(LAST_SEEN_KEY);
      return val ? new Date(val).getTime() : 0;
    } catch (err) {
      return 0;
    }
  }

  function markAnnouncementsSeen() {
    try {
      localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
    } catch (err) {
      // Ignore storage access errors
    }
  }

  function countUnreadAnnouncements(items) {
    const lastSeen = getLastSeenAnnouncements();
    return (items || []).filter((a) => {
      const ts = new Date(a.createdAt).getTime();
      return Number.isFinite(ts) && ts > lastSeen;
    }).length;
  }

  function buildEmptyState({ icon = 'book', title, message, actionLabel, onAction }) {
    const wrap = dom('div', { className: 'empty-state' },
      dom('div', { className: 'tile tile-teal' }, createIcon(icon, 'icon-lg')),
      dom('strong', { text: title }),
      dom('p', { className: 'card-subtitle', text: message })
    );
    if (actionLabel && onAction) {
      wrap.appendChild(
        dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: actionLabel, on: { click: onAction } })
      );
    }
    return wrap;
  }

  function wirePasswordMeter(inputEl, boxId, labelId, ruleIds) {
    const boxEl = document.getElementById(boxId);
    const labelEl = document.getElementById(labelId);
    if (!inputEl || !boxEl || !labelEl) return { reset: () => {} };
    const defaultLabel = labelEl.textContent || 'Enter a password';
    const update = () => {
      const res = evaluatePasswordStrength(inputEl.value);
      boxEl.setAttribute('data-score', String(res.score));
      labelEl.textContent = inputEl.value ? res.label : defaultLabel;
      ['length', 'letter', 'number', 'bonus'].forEach((key, idx) => {
        const el = document.getElementById(ruleIds[idx]);
        if (el) el.classList.toggle('met', res.rules[key]);
      });
    };
    inputEl.addEventListener('input', update);
    return {
      reset() {
        boxEl.setAttribute('data-score', '0');
        labelEl.textContent = defaultLabel;
        ruleIds.forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.classList.remove('met');
        });
      },
    };
  }

  function wireSegmented(selector, dataAttr, onSelect) {
    const buttons = Array.from(document.querySelectorAll(selector));
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', String(on));
        });
        onSelect(btn.dataset[dataAttr] || '', btn);
      });
    });
    return (value) => {
      buttons.forEach((b) => {
        const on = (b.dataset[dataAttr] || '') === (value || '');
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
    };
  }

  function bindRefreshButton(btnEl, asyncFn) {
    if (!btnEl) return;
    let busy = false;
    btnEl.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      btnEl.disabled = true;
      try {
        const svg = btnEl.querySelector('svg');
        if (svg) {
          svg.classList.remove('spin-once');
          void svg.offsetWidth;
          svg.classList.add('spin-once');
        }
        await asyncFn();
      } finally {
        busy = false;
        btnEl.disabled = false;
      }
    });
  }

  function renderPaginationNums(container, page, totalPages, onPage) {
    if (!container) return;
    clearEl(container);
    const startPage = Math.max(1, page - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    for (let p = startPage; p <= endPage; p += 1) {
      container.appendChild(
        dom('button', {
          type: 'button',
          className: `btn btn-sm ${p === page ? 'btn-primary' : 'btn-secondary'} mono`,
          text: String(p),
          attrs: { 'aria-current': p === page ? 'page' : 'false' },
          on: { click: () => { if (p !== page) onPage(p); } },
        })
      );
    }
  }

  function renderBellPopoverList(listEl, badgeEl, items, { showAudience = false, onSelect } = {}) {
    const unread = countUnreadAnnouncements(items);
    if (badgeEl) {
      badgeEl.textContent = String(unread);
      badgeEl.classList.toggle('hidden', unread <= 0);
    }
    if (!listEl) return unread;
    clearEl(listEl);
    if (!items || items.length === 0) {
      listEl.appendChild(dom('div', { className: 'card-body card-subtitle', text: 'No announcements yet.' }));
      return unread;
    }
    const fmt = global.CampusApi ? global.CampusApi.formatDate : (d) => d;
    items.slice(0, 4).forEach((item) => {
      listEl.appendChild(
        dom('button', { type: 'button', className: 'popover-item', on: { click: () => onSelect && onSelect(item) } },
          dom('div', {},
            dom('strong', { text: item.title }),
            dom('div', {
              className: 'eyebrow',
              text: showAudience ? `${item.audience} · ${fmt(item.createdAt)}` : fmt(item.createdAt),
            })
          )
        )
      );
    });
    return unread;
  }

  function renderAnnouncementCard(a, { metaPrefix = 'By', actions = [] } = {}) {
    const fmt = global.CampusApi ? global.CampusApi.formatDate : (d) => d;
    const badges = dom('div', { className: 'action-group' },
      a.pinned ? dom('span', { className: 'badge badge-pinned', text: 'Pinned' }) : null,
      dom('span', { className: 'badge badge-info', text: a.audience })
    );
    const metaText = `${metaPrefix} ${a.author ? a.author.name : 'Staff'} · ${fmt(a.createdAt)}`;
    const foot = dom('div', { className: 'announcement-head' },
      dom('span', { className: 'card-subtitle', text: metaText }),
      actions.length ? dom('div', { className: 'action-group' }, actions) : null
    );
    return dom('article', { className: 'announcement-item' },
      dom('div', { className: 'announcement-head' }, dom('strong', { text: a.title }), badges),
      dom('p', { text: a.body }),
      foot
    );
  }

  function renderActivityRows(container, logs, { ipPrefix = 'IP: ', emptyTitle = 'No login events', emptyMsg = 'No sign-in records yet.' } = {}) {
    if (!container) return;
    clearEl(container);
    if (!logs || logs.length === 0) {
      container.appendChild(buildEmptyState({ icon: 'activity', title: emptyTitle, message: emptyMsg }));
      return;
    }
    logs.forEach((l) => {
      container.appendChild(
        dom('div', { className: 'timeline-item' },
          dom('div', {},
            dom('strong', { text: new Date(l.loginTime).toLocaleString() }),
            dom('div', { className: 'card-subtitle mono', text: `${ipPrefix}${l.ipAddress || 'unknown'}` })
          ),
          dom('span', { className: `badge ${l.status === 'success' ? 'badge-active' : 'badge-inactive'}`, text: l.status })
        )
      );
    });
  }

  function initHeaderMenus({
    bellBtn,
    bellPopover,
    bellList,
    bellBadge,
    userBtn,
    userMenu,
    onBellOpen,
  }) {
    function closeAll() {
      if (bellPopover) bellPopover.classList.add('hidden');
      if (userMenu) userMenu.classList.add('hidden');
      if (bellBtn) bellBtn.setAttribute('aria-expanded', 'false');
      if (userBtn) userBtn.setAttribute('aria-expanded', 'false');
    }

    if (bellBtn && bellPopover) {
      bellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = bellPopover.classList.contains('hidden');
        closeAll();
        if (willOpen) {
          bellPopover.classList.remove('hidden');
          bellBtn.setAttribute('aria-expanded', 'true');
          markAnnouncementsSeen();
          if (bellBadge) bellBadge.classList.add('hidden');
          if (onBellOpen) onBellOpen();
        }
      });
    }

    if (userBtn && userMenu) {
      userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = userMenu.classList.contains('hidden');
        closeAll();
        if (willOpen) {
          userMenu.classList.remove('hidden');
          userBtn.setAttribute('aria-expanded', 'true');
        }
      });
    }

    document.addEventListener('click', (e) => {
      const inBell =
        (bellPopover && bellPopover.contains(e.target)) ||
        (bellBtn && bellBtn.contains(e.target));
      const inUser =
        (userMenu && userMenu.contains(e.target)) ||
        (userBtn && userBtn.contains(e.target));
      if (!inBell && !inUser) {
        closeAll();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAll();
    });

    return { closeAll };
  }

  function initCommandPalette({
    role,
    staticActions,
    onStudentSelect,
  }) {
    const backdrop = document.getElementById('cmdPaletteBackdrop');
    const modal = document.getElementById('cmdPaletteModal');
    const input = document.getElementById('cmdPaletteInput');
    const list = document.getElementById('cmdPaletteList');
    const triggerBtns = document.querySelectorAll('[data-cmd-open]');

    if (!backdrop || !modal || !input || !list) return null;

    let currentItems = [];
    let selectedIndex = 0;
    let debounceTimer = null;

    const trap = createFocusTrap(modal, closePalette);

    function closePalette() {
      backdrop.classList.add('hidden');
      trap.deactivate();
    }

    function openPalette() {
      backdrop.classList.remove('hidden');
      input.value = '';
      selectedIndex = 0;
      renderResults('');
      trap.activate();
    }

    function renderListItems(items) {
      currentItems = items;
      selectedIndex = 0;
      while (list.firstChild) list.removeChild(list.firstChild);

      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'No matching commands or records.';
        list.appendChild(empty);
        return;
      }

      items.forEach((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cmd-item${idx === 0 ? ' selected' : ''}`;
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', String(idx === 0));

        const left = document.createElement('span');
        left.className = 'cmd-item-left';
        left.appendChild(createIcon(item.icon || 'chevron-right', 'icon-sm'));
        const textWrap = document.createElement('span');
        textWrap.textContent = item.label;
        left.appendChild(textWrap);

        const right = document.createElement('span');
        right.className = 'eyebrow';
        right.textContent = item.hint || '';

        btn.append(left, right);
        btn.addEventListener('click', () => {
          closePalette();
          item.run();
        });
        list.appendChild(btn);
      });
    }

    function updateSelection(newIndex) {
      const buttons = list.querySelectorAll('.cmd-item');
      if (buttons.length === 0) return;
      selectedIndex = (newIndex + buttons.length) % buttons.length;
      buttons.forEach((b, i) => {
        b.classList.toggle('selected', i === selectedIndex);
        b.setAttribute('aria-selected', String(i === selectedIndex));
      });
      buttons[selectedIndex].scrollIntoView({ block: 'nearest' });
    }

    async function renderResults(query) {
      const q = query.trim().toLowerCase();
      const filtered = (staticActions || []).filter(
        (a) =>
          !q ||
          a.label.toLowerCase().includes(q) ||
          (a.hint && a.hint.toLowerCase().includes(q))
      );

      let combined = filtered.slice();
      if (
        (role === 'admin' || role === 'faculty') &&
        q.length >= 2 &&
        global.CampusApi
      ) {
        try {
          const res = await global.CampusApi.apiRequest(
            `/api/students?search=${encodeURIComponent(query.trim())}&limit=5`
          );
          const students = (res.data && res.data.items) || [];
          const studentHits = students.map((s) => ({
            icon: 'user',
            label: `${s.name} (${s.registrationNo})`,
            hint: s.department,
            run: () => onStudentSelect && onStudentSelect(s),
          }));
          combined = studentHits.concat(combined);
        } catch (err) {
          // Keep static hits if live search errors
        }
      }

      renderListItems(combined);
    }

    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => renderResults(input.value), 180);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateSelection(selectedIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateSelection(selectedIndex - 1);
      } else if (e.key === 'Enter' && currentItems[selectedIndex]) {
        e.preventDefault();
        const chosen = currentItems[selectedIndex];
        closePalette();
        chosen.run();
      }
    });

    triggerBtns.forEach((btn) => btn.addEventListener('click', openPalette));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closePalette();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (backdrop.classList.contains('hidden')) {
          openPalette();
        } else {
          closePalette();
        }
      }
    });

    return { openPalette, closePalette };
  }

  function initLandingFeatures() {
    const header = document.querySelector('[data-scroll-header]');
    if (header) {
      const syncScroll = () => {
        header.classList.toggle('scrolled', window.scrollY > 12);
      };
      syncScroll();
      window.addEventListener('scroll', syncScroll, { passive: true });
    }

    const revealEls = document.querySelectorAll('[data-reveal]');
    if (revealEls.length > 0) {
      const reduced =
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || typeof IntersectionObserver === 'undefined') {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      } else {
        const flushVisible = () => {
          const vh = window.innerHeight || document.documentElement.clientHeight;
          revealEls.forEach((el) => {
            if (!el.classList.contains('is-visible')) {
              const rect = el.getBoundingClientRect();
              if (rect.top <= vh + 360) {
                el.classList.add('is-visible');
              }
            }
          });
        };
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                io.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.01, rootMargin: '360px 0px' }
        );
        revealEls.forEach((el) => io.observe(el));
        flushVisible();
        window.addEventListener('scroll', flushVisible, { passive: true });
        window.addEventListener('keydown', () => setTimeout(flushVisible, 60));
      }
    }

    const timelines = document.querySelectorAll('[data-timeline-draw]');
    if (timelines.length > 0) {
      timelines.forEach((tl) => {
        observeOnce(tl, (target) => target.classList.add('drawn'));
      });
    }

    shuffleTiles('.aurora-auth-main .tile, .home-section .tile, .stage-card .tile', null);

    document.querySelectorAll('[data-role-tabs]').forEach((wrap) => {
      const tabs = Array.from(wrap.querySelectorAll('[data-role-tab]'));
      const panels = Array.from(wrap.querySelectorAll('[data-role-panel]'));
      const activate = (key, moveFocus = false) => {
        tabs.forEach((t) => {
          const on = t.dataset.roleTab === key;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', String(on));
          t.setAttribute('tabindex', on ? '0' : '-1');
          if (on && moveFocus) t.focus();
        });
        panels.forEach((p) => {
          p.classList.toggle('hidden', p.dataset.rolePanel !== key);
        });
      };

      tabs.forEach((tab, idx) => {
        tab.addEventListener('click', () => activate(tab.dataset.roleTab));
        tab.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            activate(tabs[(idx + 1) % tabs.length].dataset.roleTab, true);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            activate(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.roleTab, true);
          }
        });
      });
    });
  }

  /** Attach shared gliding highlight + vertical text-roll nav motion (respects vertical sidebar & horizontal navs). */
  function attachNavGlide(container, itemSelector, { vertical = false, rollText = false, activeClass = 'active' } = {}) {
    if (!container || container.dataset.glideWired === '1') return;
    container.dataset.glideWired = '1';
    container.classList.add('nav-glide-scope');
    if (vertical) container.classList.add('is-vertical');

    const pill = document.createElement('span');
    pill.className = `nav-glide-pill${vertical ? ' vertical' : ''}`;
    pill.setAttribute('aria-hidden', 'true');
    container.insertBefore(pill, container.firstChild);

    if (rollText) {
      container.querySelectorAll(itemSelector).forEach((el) => {
        if (el.dataset.rollWired === '1') return;
        const label = (el.textContent || '').trim();
        if (!label) return;
        el.dataset.rollWired = '1';
        el.classList.add('nav-roll-item');
        el.textContent = '';
        const wrap = document.createElement('span');
        wrap.className = 'nav-roll-window';
        const top = document.createElement('span');
        top.className = 'nav-roll-top';
        top.textContent = label;
        const bot = document.createElement('span');
        bot.className = 'nav-roll-bot';
        bot.setAttribute('aria-hidden', 'true');
        bot.textContent = label;
        wrap.append(top, bot);
        el.appendChild(wrap);
      });
    }

    const moveTo = (target) => {
      if (!target || target.classList.contains('hidden') || target.offsetParent === null) {
        container.classList.remove('glide-visible');
        return;
      }
      container.classList.add('glide-visible');
      if (vertical) {
        container.style.setProperty('--glide-y', `${target.offsetTop}px`);
        container.style.setProperty('--glide-h', `${target.offsetHeight}px`);
      } else {
        container.style.setProperty('--glide-x', `${target.offsetLeft}px`);
        container.style.setProperty('--glide-w', `${target.offsetWidth}px`);
      }
    };

    const getActiveItem = () =>
      container.querySelector(`${itemSelector}.${activeClass}`) ||
      container.querySelector(`${itemSelector}[aria-current="page"]`) ||
      container.querySelector(`${itemSelector}[aria-selected="true"]`) ||
      null;

    const resetToActive = () => {
      const act = getActiveItem();
      if (act) moveTo(act);
      else container.classList.remove('glide-visible');
    };

    container.addEventListener('pointerover', (e) => {
      const item = e.target.closest(itemSelector);
      if (item && container.contains(item)) moveTo(item);
    });
    container.addEventListener('focusin', (e) => {
      const item = e.target.closest(itemSelector);
      if (item && container.contains(item)) moveTo(item);
    });
    container.addEventListener('pointerleave', resetToActive);
    container.addEventListener('focusout', (e) => {
      if (!e.relatedTarget || !container.contains(e.relatedTarget)) {
        resetToActive();
      }
    });
    container.addEventListener('click', (e) => {
      const item = e.target.closest(itemSelector);
      if (!item || !container.contains(item)) return;
      if (container.classList.contains('home-nav-links')) {
        container.querySelectorAll(itemSelector).forEach((el) => el.classList.toggle(activeClass, el === item));
      }
      requestAnimationFrame(resetToActive);
    });

    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => requestAnimationFrame(resetToActive));
      mo.observe(container, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-current', 'aria-selected'] });
    }
    window.addEventListener('resize', () => requestAnimationFrame(resetToActive), { passive: true });
    requestAnimationFrame(resetToActive);
  }

  function initNavMotion() {
    document.querySelectorAll('.home-nav-links').forEach((nav) => {
      const firstLink = nav.querySelector('.home-nav-link');
      if (firstLink && !nav.querySelector('.home-nav-link.active')) {
        firstLink.classList.add('active');
      }
      attachNavGlide(nav, '.home-nav-link', { vertical: false, rollText: true });
    });

    document.querySelectorAll('#subviewNavRail').forEach((rail) => {
      attachNavGlide(rail, '.subview-pill', { vertical: false });
    });

    document.querySelectorAll('[role="tablist"].action-group, .subview-bar [role="tablist"], .subview-bar .action-group[aria-label], [role="tablist"][aria-label="Faculty sections"] .action-group').forEach((tabs) => {
      if (tabs.querySelector('[role="tab"]')) {
        attachNavGlide(tabs, '[role="tab"]', { vertical: false });
      }
    });

    document.querySelectorAll('#adminSidebar .sidebar-nav').forEach((snav) => {
      attachNavGlide(snav, '.sidebar-link', { vertical: true });
    });
  }

  // Initialize saved theme immediately and attach global ripple + theme handlers
  applyTheme(getSavedTheme());
  document.addEventListener('DOMContentLoaded', () => {
    document.body.dataset.accent = String(RELOAD_ACCENT_INDEX);
    applyTheme(getSavedTheme());
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });
    initLandingFeatures();
    initNavMotion();

    const reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn');
        if (!btn || btn.disabled) return;
        const rect = btn.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'btn-ripple';
        ripple.style.left = `${e.clientX - rect.left}px`;
        ripple.style.top = `${e.clientY - rect.top}px`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 400);
      });
    }
  });

  const SHOWCASE_ACCENTS = new Set(['teal', 'coral', 'sun', 'sky', 'violet', 'lime', 'slate']);

  const COMPANY_LOGO_SLUGS = {
    google: 'google',
    deloitte: 'deloitte',
    netflix: 'netflix',
    infosys: 'infosys',
    amazon: 'amazon',
    aws: 'amazon',
    oracle: 'oracle',
    microsoft: 'microsoft',
    tcs: 'tcs',
    'tata consultancy services': 'tcs',
    cisco: 'cisco',
    adobe: 'adobe',
    hsbc: 'hsbc',
    walmart: 'walmart',
    cognizant: 'cognizant',
    salesforce: 'salesforce',
    ibm: 'ibm',
    paypal: 'paypal',
    nvidia: 'nvidia',
    accenture: 'accenture',
    intel: 'intel',
    shopify: 'shopify',
    wipro: 'wipro',
    servicenow: 'servicenow',
    capgemini: 'capgemini',
    stripe: 'stripe',
  };

  function getPartnerLogoUrl(name) {
    const key = String(name || '').trim().toLowerCase();
    const slug = COMPANY_LOGO_SLUGS[key];
    return slug ? `/assets/company-logos/${slug}.svg` : null;
  }

  /** Render multi-row continuous marquee of partner badges; marks clones hidden for reduced-motion fallback. */
  function renderShowcaseMarquee(container, items, speedSec = 28) {
    if (!container) return;
    clearEl(container);
    const list = Array.isArray(items) ? items.filter((it) => it && it.name) : [];
    if (list.length === 0) {
      container.appendChild(
        buildEmptyState({
          icon: 'layers',
          title: 'No partners listed yet',
          message: 'Administrators can add partner badges in the Partner Showcase panel.',
        })
      );
      return;
    }

    const rowCount = list.length >= 12 ? 3 : list.length >= 6 ? 2 : 1;
    const rows = Array.from({ length: rowCount }, () => []);
    list.forEach((item, idx) => rows[idx % rowCount].push(item));

    const sec = Math.min(60, Math.max(14, Number(speedSec) || 28));
    const buildChip = (item, isDup) => {
      const accent = SHOWCASE_ACCENTS.has(item.accent) ? item.accent : 'teal';
      const attrs = { className: `showcase-chip${isDup ? ' marquee-dup' : ''}` };
      if (isDup) attrs.aria = { hidden: 'true' };

      const logoUrl = getPartnerLogoUrl(item.name);
      const mark = dom('span', { className: `sc-mark ${logoUrl ? 'sc-mark-logo' : `sc-${accent}`}`, aria: { hidden: 'true' } });
      const initialsSpan = dom('span', { className: logoUrl ? 'sc-initials hidden' : 'sc-initials', text: getInitials(item.name).slice(0, 2) });
      mark.appendChild(initialsSpan);

      if (logoUrl) {
        const img = document.createElement('img');
        img.className = 'sc-logo-img';
        img.src = logoUrl;
        img.alt = '';
        img.width = 30;
        img.height = 30;
        img.decoding = 'async';
        img.addEventListener('error', () => {
          img.remove();
          mark.className = `sc-mark sc-${accent}`;
          initialsSpan.classList.remove('hidden');
        });
        mark.appendChild(img);
      }

      return dom('div', attrs,
        mark,
        dom('div', { className: 'sc-chip-meta' },
          dom('strong', { text: item.name }),
          item.category ? dom('span', { className: 'sc-chip-cat', text: item.category }) : null
        )
      );
    };

    rows.forEach((rowItems, rowIdx) => {
      const track = dom('div', { className: `marquee-track${rowIdx % 2 === 1 ? ' reverse' : ''}` });
      track.style.animationDuration = `${sec + rowIdx * 4}s`;
      rowItems.forEach((item) => track.appendChild(buildChip(item, false)));
      rowItems.forEach((item) => track.appendChild(buildChip(item, true)));
      container.appendChild(dom('div', { className: 'marquee-row' }, track));
    });
  }

  global.CampusUI = {
    applyTheme,
    toggleTheme,
    initNavMotion,
    attachNavGlide,
    pickReloadIndex,
    shuffleTiles,
    renderShowcaseMarquee,
    RELOAD_ACCENT_INDEX,
    createIcon,
    clearEl,
    dom,
    debounce,
    wirePasswordMeter,
    wireSegmented,
    bindRefreshButton,
    renderPaginationNums,
    renderBellPopoverList,
    renderAnnouncementCard,
    renderActivityRows,
    getInitials,
    getGreetingName,
    getAvatarColorClass,
    renderAvatar,
    animateCountUp,
    swapView,
    applyStagger,
    triggerShake,
    observeOnce,
    formatRelativeTime,
    copyToClipboard,
    evaluatePasswordStrength,
    wirePasswordToggle,
    createFocusTrap,
    getLastSeenAnnouncements,
    markAnnouncementsSeen,
    countUnreadAnnouncements,
    buildEmptyState,
    initHeaderMenus,
    initCommandPalette,
  };
})(window);
