document.addEventListener('DOMContentLoaded', async () => {
  const {
    apiRequest,
    fetchProtectedBlob,
    fetchCachedPhoto,
    requireAuthAndRole,
    performLogout,
    clearToken,
    showToast,
    clearFieldErrors,
    showFieldErrors,
    setButtonLoading,
    formatDate,
  } = window.CampusApi;

  const {
    toggleTheme,
    createIcon,
    clearEl,
    dom,
    getGreetingName,
    renderAvatar,
    swapView,
    applyStagger,
    triggerShake,
    formatRelativeTime,
    copyToClipboard,
    wirePasswordToggle,
    wirePasswordMeter,
    wireSegmented,
    bindRefreshButton,
    createFocusTrap,
    markAnnouncementsSeen,
    buildEmptyState,
    renderBellPopoverList,
    renderAnnouncementCard,
    renderActivityRows,
    renderShowcaseMarquee,
    initHeaderMenus,
    initCommandPalette,
  } = window.CampusUI;

  const MAX_PHOTO_SIZE = 2 * 1024 * 1024;
  const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const PROFILE_TABS = new Set(['overview', 'academic', 'contact', 'account']);
  const SHOW_COVER_ON_HOME_HERO = true;

  const loadingSkeleton = document.getElementById('loadingSkeleton');
  const dashboardApp = document.getElementById('dashboardApp');
  const viewHome = document.getElementById('viewHome');
  const viewSubShell = document.getElementById('viewSubShell');
  const profileCoverCard = document.getElementById('profileCoverCard');
  const profileTabBar = document.getElementById('profileTabBar');
  const profileTabIndicator = document.getElementById('profileTabIndicator');
  const compactHeroBanner = document.getElementById('compactHeroBanner');

  const bellBtn = document.getElementById('bellBtn');
  const bellPopover = document.getElementById('bellPopover');
  const bellList = document.getElementById('bellList');
  const bellBadge = document.getElementById('bellBadge');
  const userMenuBtn = document.getElementById('userMenuBtn');
  const userMenu = document.getElementById('userMenu');

  const editProfileForm = document.getElementById('editProfileForm');
  const saveProfileBtn = document.getElementById('saveProfileBtn');
  const resetProfileBtn = document.getElementById('resetProfileBtn');

  const photoForm = document.getElementById('photoForm');
  const photoDropzone = document.getElementById('photoDropzone');
  const photoInput = document.getElementById('photoInput');
  const selectedFileName = document.getElementById('selectedFileName');
  const uploadProgressWrap = document.getElementById('uploadProgressWrap');
  const uploadRingFg = document.getElementById('uploadRingFg');
  const uploadRingPct = document.getElementById('uploadRingPct');
  const uploadProgressLabel = document.getElementById('uploadProgressLabel');
  const photoUploadDoneWrap = document.getElementById('photoUploadDoneWrap');
  const uploadPhotoBtn = document.getElementById('uploadPhotoBtn');

  const changePasswordForm = document.getElementById('changePasswordForm');
  const changePwBtn = document.getElementById('changePwBtn');
  const newPasswordInput = document.getElementById('newPassword');

  const unsavedBackdrop = document.getElementById('unsavedBackdrop');
  const unsavedModal = document.getElementById('unsavedModal');
  const stayEditingBtn = document.getElementById('stayEditingBtn');
  const discardLeaveBtn = document.getElementById('discardLeaveBtn');

  const profileCoverBanner = document.getElementById('profileCoverBanner');
  const profileCoverImg = document.getElementById('profileCoverImg');
  const profileCoverSkeleton = document.getElementById('profileCoverSkeleton');
  const homeHeroCoverLayer = document.getElementById('homeHeroCoverLayer');
  const homeHeroCoverImg = document.getElementById('homeHeroCoverImg');
  const homeHeroSkylineWrap = document.getElementById('homeHeroSkylineWrap');
  const coverPreviewSkylineWrap = document.getElementById('coverPreviewSkylineWrap');
  const skylineTpl = document.getElementById('campusSkylineSvgTemplate');
  const changeCoverBtn = document.getElementById('changeCoverBtn');
  const coverPickerBackdrop = document.getElementById('coverPickerBackdrop');
  const coverPickerModal = document.getElementById('coverPickerModal');
  const closeCoverModalBtn = document.getElementById('closeCoverModalBtn');
  const cancelCoverBtn = document.getElementById('cancelCoverBtn');
  const applyCoverBtn = document.getElementById('applyCoverBtn');
  const coverRadioGrid = document.getElementById('coverRadioGrid');
  const coverEmptyMsg = document.getElementById('coverEmptyMsg');
  const coverPreviewImg = document.getElementById('coverPreviewImg');
  const coverPreviewLabel = document.getElementById('coverPreviewLabel');

  function cloneSkylineSvg(suffix) {
    if (!skylineTpl) return null;
    const svg = skylineTpl.cloneNode(true);
    svg.removeAttribute('id');
    svg.querySelectorAll('linearGradient').forEach((g) => {
      const oldId = g.getAttribute('id');
      if (!oldId) return;
      const nextId = `${oldId}_${suffix}`;
      g.setAttribute('id', nextId);
      svg.querySelectorAll(`[fill="url(#${oldId})"]`).forEach((el) => {
        el.setAttribute('fill', `url(#${nextId})`);
      });
    });
    return svg;
  }

  if (skylineTpl && homeHeroSkylineWrap && coverPreviewSkylineWrap) {
    if (SHOW_COVER_ON_HOME_HERO) {
      homeHeroSkylineWrap.appendChild(cloneSkylineSvg('home'));
    } else if (homeHeroCoverLayer) {
      homeHeroCoverLayer.classList.add('hidden');
    }
    coverPreviewSkylineWrap.appendChild(cloneSkylineSvg('picker'));
  }

  let coverLoadSeq = 0;
  let showcaseItemsCache = [];
  let selectedPickerCoverId = '';

  async function applyStudentCover(coverImageId, { crossfade = false } = {}) {
    const reqSeq = ++coverLoadSeq;
    const hideImgs = () => {
      if (profileCoverImg) {
        profileCoverImg.classList.add('hidden');
        profileCoverImg.classList.remove('is-loaded');
        profileCoverImg.removeAttribute('src');
      }
      if (homeHeroCoverImg) {
        homeHeroCoverImg.classList.add('hidden');
        homeHeroCoverImg.classList.remove('is-loaded');
        homeHeroCoverImg.removeAttribute('src');
      }
      if (profileCoverSkeleton) profileCoverSkeleton.classList.add('hidden');
    };

    if (!coverImageId) {
      hideImgs();
      return;
    }

    if (profileCoverSkeleton) profileCoverSkeleton.classList.remove('hidden');
    try {
      const blobUrl = await fetchCachedPhoto(`/api/showcase/${coverImageId}/image`);
      if (reqSeq !== coverLoadSeq) return;
      if (!blobUrl) {
        hideImgs();
        return;
      }

      const mountTarget = (imgEl) => {
        if (!imgEl) return;
        imgEl.classList.remove('is-loaded');
        imgEl.src = blobUrl;
        imgEl.classList.remove('hidden');
        requestAnimationFrame(() => imgEl.classList.add('is-loaded'));
      };

      if (crossfade && profileCoverImg) {
        profileCoverImg.classList.remove('is-loaded');
      }
      mountTarget(profileCoverImg);
      if (SHOW_COVER_ON_HOME_HERO) mountTarget(homeHeroCoverImg);
    } catch (_) {
      if (reqSeq === coverLoadSeq) hideImgs();
    } finally {
      if (reqSeq === coverLoadSeq && profileCoverSkeleton) {
        profileCoverSkeleton.classList.add('hidden');
      }
    }
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion && profileCoverBanner) {
    let parallaxTick = false;
    window.addEventListener('scroll', () => {
      if (parallaxTick) return;
      parallaxTick = true;
      requestAnimationFrame(() => {
        parallaxTick = false;
        const rect = profileCoverBanner.getBoundingClientRect();
        const shift = Math.max(-20, Math.min(20, Math.round((80 - rect.top) * 0.14)));
        profileCoverBanner.style.setProperty('--cover-parallax', `${shift}px`);
      });
    }, { passive: true });
  }

  let currentStudent = null;
  let currentPhotoUrl = null;
  let previewPhotoUrl = null;
  let cachedAnnouncements = [];
  let cachedActivity = [];
  let activeRoute = 'home';
  let activeProfileTab = 'overview';
  let routeHistoryStack = ['home'];
  let editDirty = false;
  let pendingRoute = null;

  const SUBVIEWS = {
    'basic-details': {
      panel: document.getElementById('panelBasicDetails'),
      title: 'Student Profile',
      subtitle: 'Complete academic, personal, and account identity',
      tileClass: 'tile tile-teal',
      icon: 'user',
      usesCover: true,
      showTabs: true,
    },
    'edit-profile': {
      panel: document.getElementById('panelEditProfile'),
      title: 'Edit Profile',
      subtitle: 'Update your name, phone number, and address',
      tileClass: 'tile tile-coral',
      icon: 'edit',
      usesCover: true,
      showTabs: false,
    },
    photo: {
      panel: document.getElementById('panelPhoto'),
      title: 'Profile Photo',
      subtitle: 'Upload or replace your verified student portrait',
      tileClass: 'tile tile-sun',
      icon: 'image',
      usesCover: true,
      showTabs: false,
    },
    announcements: {
      panel: document.getElementById('panelAnnouncements'),
      title: 'Announcements',
      subtitle: 'Official campus notices and updates',
      tileClass: 'tile tile-sky',
      icon: 'megaphone',
      usesCover: false,
    },
    activity: {
      panel: document.getElementById('panelActivity'),
      title: 'Login Activity',
      subtitle: 'Your 10 most recent sign-in attempts',
      tileClass: 'tile tile-violet',
      icon: 'activity',
      usesCover: false,
    },
    security: {
      panel: document.getElementById('panelSecurity'),
      title: 'Security & Password',
      subtitle: 'Update your account password safely',
      tileClass: 'tile tile-lime',
      icon: 'shield',
      usesCover: false,
    },
    'id-card': {
      panel: document.getElementById('panelIdCard'),
      title: 'Digital Campus ID',
      subtitle: 'Verified student card ready for print',
      tileClass: 'tile tile-ink',
      icon: 'id-card',
      usesCover: false,
    },
    results: {
      panel: document.getElementById('panelResults'),
      title: 'Academic Results',
      subtitle: 'Semester grades, cumulative GPA & mark sheets',
      tileClass: 'tile tile-coral',
      icon: 'award',
      usesCover: false,
    },
    services: {
      panel: document.getElementById('panelServices'),
      title: 'Campus Services',
      subtitle: 'Apply for certificates, transcripts, and passes',
      tileClass: 'tile tile-teal',
      icon: 'clipboard',
      usesCover: false,
    },
    calendar: {
      panel: document.getElementById('panelCalendar'),
      title: 'Academic Calendar',
      subtitle: 'Schedules, exams, deadlines & holidays',
      tileClass: 'tile tile-violet',
      icon: 'calendar',
      usesCover: false,
    },
    events: {
      panel: document.getElementById('panelEvents'),
      title: 'Campus Events',
      subtitle: 'Browse campus activities and reserve your seat',
      tileClass: 'tile tile-sun',
      icon: 'ticket',
      usesCover: false,
    },
    mentors: {
      panel: document.getElementById('panelMentors'),
      title: 'Contact Mentors',
      subtitle: 'Faculty advisors directory and mentorship queries',
      tileClass: 'tile tile-sky',
      icon: 'message-circle',
      usesCover: false,
    },
    fee: {
      panel: document.getElementById('panelFee'),
      title: 'Fee & Payments',
      subtitle: 'Tuition ledger, payment references & verified receipts',
      tileClass: 'tile tile-lime',
      icon: 'wallet',
      usesCover: false,
    },
  };

  function randomizeDashboardIconColors() {
    const palette = ['tile-teal', 'tile-coral', 'tile-sun', 'tile-sky', 'tile-violet', 'tile-lime', 'tile-ink'];
    const detailColors = ['c-teal', 'c-coral', 'c-sun', 'c-violet'];
    let prevFirst = '';
    try { prevFirst = sessionStorage.getItem('sims_tile_first') || ''; } catch (_) { /* ignore storage */ }

    const shuffle = (arr) => {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const picked = shuffle(palette);
    if (prevFirst && picked[0] === prevFirst) picked.push(picked.shift());
    try { sessionStorage.setItem('sims_tile_first', picked[0]); } catch (_) { /* ignore storage */ }

    document.querySelectorAll('#homeModuleGrid .module-card').forEach((card, idx) => {
      const colorClass = picked[idx % picked.length];
      const tile = card.querySelector('.tile');
      if (tile) tile.className = `tile ${colorClass}`;
      const route = (card.getAttribute('href') || '').replace(/^#/, '');
      if (SUBVIEWS[route]) SUBVIEWS[route].tileClass = `tile ${colorClass}`;
    });

    const heroPalette = shuffle(palette);
    document.querySelectorAll('.glass-metric .tile').forEach((tile, idx) => {
      tile.className = `tile ${heroPalette[idx % heroPalette.length]}`;
    });

    const shiftedDetails = shuffle(detailColors);
    document.querySelectorAll('#panelBasicDetails .detail-icon').forEach((iconEl, idx) => {
      iconEl.className = `detail-icon ${shiftedDetails[idx % shiftedDetails.length]}`;
    });
  }

  randomizeDashboardIconColors();

  function revokeUrl(url) {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  }

  window.addEventListener('beforeunload', (e) => {
    revokeUrl(currentPhotoUrl);
    revokeUrl(previewPhotoUrl);
    if (editDirty && activeRoute === 'edit-profile') {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  function updateClock() {
    const now = new Date();
    document.getElementById('liveClockTime').textContent = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    document.getElementById('liveClockDate').textContent = now.toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  updateClock();
  let clockTimer = document.hidden ? null : setInterval(updateClock, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (clockTimer) {
        clearInterval(clockTimer);
        clockTimer = null;
      }
    } else {
      updateClock();
      if (!clockTimer) clockTimer = setInterval(updateClock, 1000);
    }
  });

  function getGreetingPrefix() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function refreshAllAvatars(photoUrl) {
    if (!currentStudent) return;
    const name = currentStudent.name;
    renderAvatar(document.getElementById('headerAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-sm' });
    renderAvatar(document.getElementById('homeAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-lg', ring: true });
    renderAvatar(document.getElementById('miniFeatAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-sm' });
    renderAvatar(document.getElementById('coverAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-xl', ring: true });
    renderAvatar(document.getElementById('subviewAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-md', ring: true });
    renderAvatar(document.getElementById('sideMiniAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-sm' });
    renderAvatar(document.getElementById('photoPreviewWrap'), { name, photoUrl: previewPhotoUrl || photoUrl, sizeClass: 'avatar-xl', ring: true });
    renderAvatar(document.getElementById('idCardAvatarWrap'), { name, photoUrl, sizeClass: 'avatar-lg', ring: true });
  }

  async function loadProtectedPhoto() {
    if (!currentStudent || !currentStudent.hasPhoto) {
      revokeUrl(currentPhotoUrl);
      currentPhotoUrl = null;
      refreshAllAvatars(null);
      return;
    }
    try {
      const url = await fetchProtectedBlob(`/api/students/${currentStudent.id}/photo`);
      if (url) {
        revokeUrl(currentPhotoUrl);
        currentPhotoUrl = url;
      }
      refreshAllAvatars(currentPhotoUrl);
    } catch (_) {
      refreshAllAvatars(currentPhotoUrl);
    }
  }

  function updateCompleteness(profile) {
    const items = [
      { label: 'Full Name', done: Boolean(profile.name) },
      { label: 'College Email', done: Boolean(profile.email) },
      { label: 'Registration No.', done: Boolean(profile.registrationNo) },
      { label: 'Department', done: Boolean(profile.department) },
      { label: 'Academic Year', done: Boolean(profile.year) },
      { label: 'Phone Number', done: Boolean(profile.phone) },
      { label: 'Address', done: Boolean(profile.address && profile.address.trim()), fixRoute: 'edit-profile' },
      { label: 'Profile Photo', done: Boolean(profile.hasPhoto), fixRoute: 'photo' },
    ];
    const doneCount = items.filter((i) => i.done).length;
    const pct = Math.round((doneCount / items.length) * 100);
    const circumference = 2 * Math.PI * 18;
    const offset = circumference * (1 - pct / 100);

    const isComplete = pct === 100;
    const homeHeroStatsBar = document.getElementById('homeHeroStatsBar');
    if (homeHeroStatsBar) {
      homeHeroStatsBar.classList.toggle('hidden', isComplete);
    }
    [
      ['completenessCircle', 'completenessPct', 'completenessHint', 'homeCompRingWrap', 'homeCompleteBadge'],
      ['sideCompCircle', 'sideCompPct', 'sideCompHint', 'sideCompRingWrap', 'sideCompleteBadge'],
    ].forEach(([circleId, pctId, hintId, ringWrapId, completeBadgeId]) => {
      const c = document.getElementById(circleId);
      const ringWrap = document.getElementById(ringWrapId);
      const completeBadge = document.getElementById(completeBadgeId);
      if (c) {
        c.style.strokeDasharray = `${circumference}`;
        c.style.strokeDashoffset = `${offset}`;
      }
      const pctEl = document.getElementById(pctId);
      if (pctEl) pctEl.textContent = `${pct}%`;
      const hintEl = document.getElementById(hintId);
      if (hintEl) hintEl.textContent = isComplete ? 'All 8 items verified' : `${doneCount} of ${items.length} complete`;
      if (ringWrap) ringWrap.classList.toggle('hidden', isComplete);
      if (completeBadge) completeBadge.classList.toggle('hidden', !isComplete);
    });

    const listEl = document.getElementById('compChecklist');
    clearEl(listEl);
    items.forEach((item) => {
      listEl.appendChild(
        dom('li', { className: `checklist-item ${item.done ? 'done' : 'pending'}` },
          dom('span', { className: 'checklist-left' }, createIcon(item.done ? 'check' : 'alert', 'icon-sm'), item.label),
          !item.done && item.fixRoute
            ? dom('button', { type: 'button', className: 'inline-action-link', text: 'Complete now', on: { click: () => navigateTo(item.fixRoute) } })
            : null
        )
      );
    });
  }

  function hydrateProfileData(profile) {
    currentStudent = profile;
    const firstName = getGreetingName(profile.name || 'Student');
    const yearStr = `Year ${profile.year}`;
    const statusStr = profile.isActive ? 'Active' : 'Inactive';
    const hasAddr = Boolean(profile.address && profile.address.trim());

    const textMap = {
      headerUserName: firstName,
      menuUserName: profile.name,
      headerYearPill: yearStr,
      headerStatusText: statusStr,
      greetingHeading: `${getGreetingPrefix()}, ${firstName}`,
      greetingEmail: profile.email,
      heroRegChip: profile.registrationNo,
      heroDeptChip: profile.department,
      heroYearChip: yearStr,
      miniFeatName: profile.name,
      miniFeatReg: `${profile.registrationNo} · Yr ${profile.year}`,
      sideMiniName: profile.name,
      sideMiniReg: `${profile.registrationNo} · ${profile.department}`,
      coverName: profile.name,
      coverStatusText: statusStr,
      coverRegText: profile.registrationNo,
      coverEmailText: profile.email,
      coverDeptChip: profile.department,
      coverYearChip: yearStr,
      subviewHeroName: profile.name,
      subviewChipReg: profile.registrationNo,
      subviewChipDept: profile.department,
      subviewChipYear: yearStr,
      bdName: profile.name,
      bdEmail: profile.email,
      bdPhone: profile.phone,
      bdRegNo: profile.registrationNo,
      bdDepartment: profile.department,
      bdYear: yearStr,
      bdRole: 'Student',
      bdStatus: statusStr,
      bdCreatedAt: formatDate(profile.createdAt),
      idCardName: profile.name,
      idCardRegNo: profile.registrationNo,
      idCardDept: profile.department,
      idCardYear: `Academic ${yearStr}`,
      idCardIssued: `Issued: ${formatDate(profile.createdAt)}`,
    };
    Object.entries(textMap).forEach(([id, val]) => {
      document.getElementById(id).textContent = val;
    });

    document.getElementById('headerYearPill').classList.remove('hidden');
    document.getElementById('headerStatusDot').classList.toggle('inactive', !profile.isActive);
    document.getElementById('coverStatusDot').classList.toggle('inactive', !profile.isActive);

    const pill = document.getElementById('subviewStatusPill');
    pill.textContent = statusStr;
    pill.className = `badge ${profile.isActive ? 'badge-active' : 'badge-inactive'}`;

    const bdAddress = document.getElementById('bdAddress');
    bdAddress.textContent = hasAddr ? profile.address : 'Not provided';
    bdAddress.parentElement.classList.toggle('muted', !hasAddr);
    document.getElementById('bdAddAddressBtn').classList.toggle('hidden', hasAddr);

    editProfileForm.name.value = profile.name || '';
    editProfileForm.phone.value = profile.phone || '';
    editProfileForm.address.value = profile.address || '';
    editDirty = false;

    const qrText = [
      'SIMS STUDENT ID',
      `Name: ${profile.name || '-'}`,
      `Reg No: ${profile.registrationNo || '-'}`,
      `Dept: ${profile.department || '-'}`,
      `Year: Academic ${yearStr}`,
      `Email: ${profile.email || '-'}`,
      `Phone: ${profile.phone || '-'}`,
      `Status: ${statusStr}`,
    ].join('\n');
    const qrWrap = document.getElementById('idCardQrWrap');
    if (qrWrap && window.SIMSQr) {
      clearEl(qrWrap);
      qrWrap.appendChild(
        window.SIMSQr.renderSvgElement(qrText, { label: `QR code for ${profile.name || 'student'}` })
      );
    }
    const statusTag = document.getElementById('idCardStatusTag');
    if (statusTag) {
      statusTag.textContent = statusStr;
      statusTag.className = `badge ${profile.isActive ? 'badge-active' : 'badge-inactive'}`;
    }

    updateCompleteness(profile);
    refreshAllAvatars(currentPhotoUrl);
    applyStudentCover(profile.coverImageId || null);
  }

  function updateProfileTabUI(tabName) {
    activeProfileTab = PROFILE_TABS.has(tabName) ? tabName : 'overview';
    const showAll = activeProfileTab === 'overview';
    ['personal', 'academic', 'contact', 'account'].forEach((k) => {
      const cap = k[0].toUpperCase() + k.slice(1);
      document.getElementById(`pCard${cap}`).classList.toggle('hidden', !showAll && activeProfileTab !== k);
    });

    let activeBtn = null;
    profileTabBar.querySelectorAll('.profile-tab').forEach((btn) => {
      const active = btn.dataset.ptab === activeProfileTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      if (active) activeBtn = btn;
    });

    if (activeBtn && profileTabIndicator) {
      profileTabIndicator.style.transform = `translateX(${activeBtn.offsetLeft}px) scaleX(${activeBtn.offsetWidth / 80})`;
    }
  }

  function renderAnnouncements(items) {
    const unread = renderBellPopoverList(bellList, bellBadge, items, {
      onSelect: () => {
        bellPopover.classList.add('hidden');
        navigateTo('announcements');
      },
    });
    document.getElementById('stripUnreadVal').textContent = unread > 0 ? `${unread} unread` : 'All caught up';

    const modBadge = document.getElementById('moduleUnreadBadge');
    modBadge.textContent = String(unread);
    modBadge.classList.toggle('hidden', unread <= 0);

    const feed = document.getElementById('announcementsFeed');
    clearEl(feed);
    if (!items || items.length === 0) {
      feed.appendChild(buildEmptyState({
        icon: 'megaphone',
        title: 'No campus announcements',
        message: 'New notices from faculty and administration will appear here.',
      }));
      return;
    }

    items.forEach((a) => feed.appendChild(renderAnnouncementCard(a, { metaPrefix: 'Posted by' })));
    applyStagger(feed);
  }

  function renderActivity(items) {
    const timeline = document.getElementById('activityTimeline');
    const sideList = document.getElementById('sideLoginList');
    clearEl(sideList);

    renderActivityRows(timeline, items, {
      ipPrefix: 'IP Address: ',
      emptyTitle: 'No sign-in activity recorded',
      emptyMsg: 'Your recent login attempts will appear here.',
    });

    if (!items || items.length === 0) {
      document.getElementById('stripLastLoginVal').textContent = 'No history';
      document.getElementById('bdLastLogin').textContent = 'No sign-ins recorded';
      return;
    }

    const latestRel = formatRelativeTime(items[0].loginTime);
    document.getElementById('stripLastLoginVal').textContent = latestRel;
    document.getElementById('bdLastLogin').textContent = latestRel;

    items.slice(0, 3).forEach((entry) => {
      sideList.appendChild(
        dom('div', { className: 'timeline-item' },
          dom('div', {},
            dom('div', { text: formatRelativeTime(entry.loginTime) }),
            dom('div', { className: 'card-subtitle', text: entry.ipAddress || 'unknown' })
          ),
          dom('span', {
            className: `badge ${entry.status === 'success' ? 'badge-active' : 'badge-inactive'}`,
            text: entry.status === 'success' ? 'Success' : 'Failed',
          })
        )
      );
    });
    applyStagger(timeline);
  }

  function parseHash(rawHash) {
    const clean = (rawHash || '#home').replace(/^#/, '') || 'home';
    if (clean.startsWith('basic-details/')) {
      const tab = clean.split('/')[1] || 'overview';
      return { view: 'basic-details', tab: PROFILE_TABS.has(tab) ? tab : 'overview' };
    }
    return SUBVIEWS[clean] ? { view: clean, tab: 'overview' } : { view: 'home', tab: 'overview' };
  }

  function applyRoute(rawHash, immediate = false) {
    const prevView = activeRoute;
    const { view, tab } = parseHash(rawHash);
    const prevIdx = routeHistoryStack.indexOf(view);
    const direction = view === 'home' || (prevIdx !== -1 && prevIdx < routeHistoryStack.length - 1) ? 'back' : 'forward';
    if (direction === 'back' && prevIdx !== -1) {
      routeHistoryStack = routeHistoryStack.slice(0, prevIdx + 1);
    } else if (routeHistoryStack[routeHistoryStack.length - 1] !== view) {
      routeHistoryStack.push(view);
    }
    activeRoute = view;

    const outgoingEl = prevView === 'home' ? viewHome : viewSubShell;
    const incomingEl = view === 'home' ? viewHome : viewSubShell;
    const sameShellSwap = prevView !== 'home' && view !== 'home' && prevView !== view;

    swapView({
      outgoingEl,
      incomingEl,
      forceSwap: false,
      immediate,
      direction,
      onBeforeShow: () => {
        if (view === 'home') {
          viewSubShell.classList.add('hidden');
          applyStagger(document.getElementById('homeModuleGrid'));
          return;
        }
        const cfg = SUBVIEWS[view];
        viewHome.classList.add('hidden');
        document.getElementById('subviewTitle').textContent = cfg.title;
        document.getElementById('subviewSubtitle').textContent = cfg.subtitle;
        document.getElementById('subviewTile').className = cfg.tileClass;
        const useEl = document.querySelector('#subviewTileIcon use');
        if (useEl) useEl.setAttribute('href', `/assets/icons.svg#${cfg.icon}`);

        profileCoverCard.classList.toggle('hidden', !cfg.usesCover);
        profileTabBar.classList.toggle('hidden', !cfg.showTabs);
        compactHeroBanner.classList.toggle('hidden', cfg.usesCover);

        document.querySelectorAll('#subviewNavRail .subview-pill').forEach((pill) => {
          const isActive = pill.dataset.subroute === view;
          pill.classList.toggle('active', isActive);
          pill.setAttribute('aria-current', isActive ? 'page' : 'false');
        });

        Object.values(SUBVIEWS).forEach((v) => {
          v.panel.classList.add('hidden');
          v.panel.classList.remove('view-enter');
        });
        void cfg.panel.offsetWidth;
        cfg.panel.classList.remove('hidden');
        if (sameShellSwap && !immediate && !reducedMotion) {
          cfg.panel.classList.add('view-enter');
        }

        if (view === 'basic-details') {
          requestAnimationFrame(() => updateProfileTabUI(tab));
          applyStagger(document.getElementById('profileMainCol'));
        } else if (view === 'announcements') {
          markAnnouncementsSeen();
          renderAnnouncements(cachedAnnouncements);
        } else if (view === 'results') {
          ensureCampusModuleLoaded('results');
        } else if (view === 'services') {
          ensureCampusModuleLoaded('services');
        } else if (view === 'calendar') {
          ensureCampusModuleLoaded('calendar');
        } else if (view === 'events') {
          ensureCampusModuleLoaded('events');
        } else if (view === 'mentors') {
          ensureCampusModuleLoaded('mentors');
        } else if (view === 'fee') {
          ensureCampusModuleLoaded('fee');
        }
      },
    });
  }

  /* ========================================================================
   * CAMPUS SUITE MODULES (RESULTS, SERVICES, CALENDAR, EVENTS, MENTORS, FEE)
   * ====================================================================== */

  const campusLoaded = new Set();
  const formatINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const toYmd = (rawDate) => {
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  };

  function ensureCampusModuleLoaded(name, force = false) {
    if (!force && campusLoaded.has(name)) return;
    campusLoaded.add(name);
    if (name === 'results') loadStudentResults();
    else if (name === 'services') loadStudentServices();
    else if (name === 'calendar') loadStudentCalendar();
    else if (name === 'events') loadStudentEvents();
    else if (name === 'mentors') loadStudentMentors();
    else if (name === 'fee') loadStudentFees();
  }

  // --- 1. Results ---
  const resSemesterFilter = document.getElementById('resSemesterFilter');
  const stuResultsBody = document.getElementById('stuResultsBody');
  let cachedResults = [];

  function renderStudentResults() {
    if (!stuResultsBody) return;
    const semVal = resSemesterFilter?.value || '';
    const filtered = semVal ? cachedResults.filter((r) => String(r.semester) === semVal) : cachedResults;
    clearEl(stuResultsBody);

    if (filtered.length === 0) {
      stuResultsBody.appendChild(
        dom('tr', {}, dom('td', { colSpan: 7, className: 'empty-cell' }, buildEmptyState({
          icon: 'award',
          title: 'No results published yet',
          message: 'Semester exam marks and GPA will appear here once published by administration.',
        })))
      );
      return;
    }

    filtered.forEach((r) => {
      stuResultsBody.appendChild(
        dom('tr', {},
          dom('td', { className: 'mono', attrs: { 'data-label': 'Semester' }, text: `Sem ${r.semester}` }),
          dom('td', { className: 'mono', attrs: { 'data-label': 'Code' }, text: r.courseCode }),
          dom('td', { attrs: { 'data-label': 'Subject' } },
            dom('strong', { text: r.subject }),
            dom('div', { className: 'card-subtitle', text: r.examSession || 'Regular' })
          ),
          dom('td', { className: 'tabular', attrs: { 'data-label': 'Credits' }, text: String(r.credits) }),
          dom('td', { className: 'tabular', attrs: { 'data-label': 'Marks' }, text: `${r.marks} / ${r.maxMarks}` }),
          dom('td', { attrs: { 'data-label': 'Grade' } }, dom('span', { className: 'pill-chip mono', text: r.grade })),
          dom('td', { attrs: { 'data-label': 'Status' } },
            dom('span', { className: `badge ${r.status === 'pass' ? 'badge-active' : 'badge-inactive'}`, text: r.status === 'pass' ? 'Pass' : 'Fail' })
          )
        )
      );
    });
  }

  async function loadStudentResults() {
    try {
      const res = await apiRequest('/api/campus/results');
      cachedResults = res.data?.items || [];
      const sum = res.data?.summary || {};
      document.getElementById('resCgpaVal').textContent = Number(sum.cgpa || 0).toFixed(2);
      document.getElementById('resPassedVal').textContent = `${sum.passedCount || 0} / ${sum.totalSubjects || 0}`;
      document.getElementById('resCreditsVal').textContent = String(sum.earnedCredits || 0);
      document.getElementById('resSemsVal').textContent = String((sum.semesters || []).length);

      if (resSemesterFilter) {
        const prev = resSemesterFilter.value;
        clearEl(resSemesterFilter);
        resSemesterFilter.appendChild(dom('option', { value: '', text: 'All Semesters' }));
        (sum.semesters || []).forEach((s) => resSemesterFilter.appendChild(dom('option', { value: String(s), text: `Semester ${s}` })));
        if (prev) resSemesterFilter.value = prev;
      }
      renderStudentResults();
    } catch (err) {
      showToast(err.message || 'Could not load results.', 'error');
    }
  }
  resSemesterFilter?.addEventListener('change', renderStudentResults);
  bindRefreshButton(document.getElementById('resRefreshBtn'), async () => {
    await loadStudentResults();
    showToast('Results refreshed.', 'success');
  });

  // --- 2. Services ---
  const stuServiceForm = document.getElementById('stuServiceForm');
  const svcSubmitBtn = document.getElementById('svcSubmitBtn');
  const stuServicesList = document.getElementById('stuServicesList');

  const SVC_STATUS_META = {
    pending: { label: 'Pending', cls: 'badge-warn' },
    in_review: { label: 'In Review', cls: 'badge-info' },
    approved: { label: 'Approved', cls: 'badge-active' },
    ready: { label: 'Ready for Pickup', cls: 'badge-active' },
    rejected: { label: 'Rejected', cls: 'badge-inactive' },
  };

  function renderStudentServices(items) {
    if (!stuServicesList) return;
    clearEl(stuServicesList);
    if (!items || items.length === 0) {
      stuServicesList.appendChild(buildEmptyState({
        icon: 'clipboard',
        title: 'No service requests yet',
        message: 'Submit the form on the left to request certificates, transcripts, or campus passes.',
      }));
      return;
    }

    items.forEach((reqItem) => {
      const meta = SVC_STATUS_META[reqItem.status] || { label: reqItem.status, cls: 'badge-info' };
      stuServicesList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('span', { className: 'eyebrow', text: reqItem.category }),
              dom('h3', { className: 'campus-item-title', text: reqItem.subject })
            ),
            dom('div', { className: 'action-group' },
              reqItem.priority === 'urgent' ? dom('span', { className: 'badge badge-warn', text: 'Urgent' }) : null,
              dom('span', { className: `badge ${meta.cls}`, text: meta.label })
            )
          ),
          dom('p', { className: 'card-subtitle', text: reqItem.details }),
          reqItem.adminNote ? dom('div', { className: 'campus-note-box', text: `Admin note: ${reqItem.adminNote}` }) : null,
          dom('div', { className: 'campus-item-head' },
            dom('span', { className: 'eyebrow mono', text: `Requested ${formatDate(reqItem.createdAt)}` }),
            reqItem.status === 'pending'
              ? dom('button', {
                  type: 'button',
                  className: 'btn btn-secondary btn-sm',
                  text: 'Cancel Request',
                  on: {
                    click: async () => {
                      try {
                        await apiRequest(`/api/campus/services/${reqItem.id}`, { method: 'DELETE' });
                        showToast('Request cancelled.', 'success');
                        loadStudentServices();
                      } catch (err) {
                        showToast(err.message || 'Could not cancel request.', 'error');
                      }
                    },
                  },
                })
              : null
          )
        )
      );
    });
  }

  async function loadStudentServices() {
    try {
      const res = await apiRequest('/api/campus/services');
      renderStudentServices(res.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load service requests.', 'error');
    }
  }

  stuServiceForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(stuServiceForm);
    const payload = {
      category: stuServiceForm.category.value,
      subject: stuServiceForm.subject.value.trim(),
      priority: stuServiceForm.priority.value,
      details: stuServiceForm.details.value.trim(),
    };
    const errors = {};
    if (payload.subject.length < 3 || payload.subject.length > 120) errors.subject = 'Subject must be 3–120 chars';
    if (payload.details.length < 5 || payload.details.length > 600) errors.details = 'Details must be 5–600 chars';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(stuServiceForm, errors);
      triggerShake(stuServiceForm);
      return;
    }

    setButtonLoading(svcSubmitBtn, true, 'Submitting...', 'Submit Request');
    try {
      await apiRequest('/api/campus/services', { method: 'POST', body: payload });
      stuServiceForm.reset();
      showToast('Service request submitted.', 'success');
      await loadStudentServices();
    } catch (err) {
      if (err.errors) showFieldErrors(stuServiceForm, err.errors);
      showToast(err.message || 'Failed to submit service request.', 'error');
    } finally {
      setButtonLoading(svcSubmitBtn, false, 'Submitting...', 'Submit Request');
    }
  });
  bindRefreshButton(document.getElementById('svcRefreshBtn'), async () => {
    await loadStudentServices();
    showToast('Service requests refreshed.', 'success');
  });

  // --- 3. Academic Calendar ---
  const calDaysGrid = document.getElementById('calDaysGrid');
  const calMonthTitle = document.getElementById('calMonthTitle');
  const calCatFilter = document.getElementById('calCatFilter');
  const calAgendaList = document.getElementById('calAgendaList');
  const calAgendaTitle = document.getElementById('calAgendaTitle');
  const calAgendaSub = document.getElementById('calAgendaSub');
  const calShowMonthBtn = document.getElementById('calShowMonthBtn');

  let calCursor = new Date();
  let calSelectedYmd = '';
  let cachedCalendar = [];

  function renderCalendarUI() {
    if (!calDaysGrid || !calMonthTitle) return;
    const yr = calCursor.getFullYear();
    const mo = calCursor.getMonth();
    const todayYmd = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const catFilter = calCatFilter?.value || '';

    calMonthTitle.textContent = new Date(yr, mo, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
    const filtered = catFilter ? cachedCalendar.filter((it) => it.category === catFilter) : cachedCalendar;

    const byDay = new Map();
    filtered.forEach((it) => {
      const ymd = toYmd(it.date);
      if (!ymd) return;
      if (!byDay.has(ymd)) byDay.set(ymd, []);
      byDay.get(ymd).push(it);
    });

    const firstDayIdx = (new Date(yr, mo, 1).getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    clearEl(calDaysGrid);

    for (let i = 0; i < firstDayIdx; i += 1) {
      calDaysGrid.appendChild(dom('span', { className: 'cal-day-btn is-pad', attrs: { 'aria-hidden': 'true' } }));
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const ymd = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayItems = byDay.get(ymd) || [];
      const dots = dom('span', { className: 'cal-dots' });
      dayItems.slice(0, 3).forEach((item) => dots.appendChild(dom('span', { className: `cal-dot cat-${item.category}` })));

      const cls = ['cal-day-btn'];
      if (ymd === todayYmd) cls.push('is-today');
      if (ymd === calSelectedYmd) cls.push('is-selected');

      calDaysGrid.appendChild(
        dom('button', {
          type: 'button',
          className: cls.join(' '),
          attrs: { 'aria-label': `${ymd}, ${dayItems.length} item${dayItems.length === 1 ? '' : 's'}` },
          on: {
            click: () => {
              calSelectedYmd = calSelectedYmd === ymd ? '' : ymd;
              renderCalendarUI();
            },
          },
        }, dom('span', { className: 'cal-day-num', text: String(d) }), dots)
      );
    }

    const monthPrefix = `${yr}-${String(mo + 1).padStart(2, '0')}`;
    const agendaItems = calSelectedYmd
      ? (byDay.get(calSelectedYmd) || [])
      : filtered.filter((it) => toYmd(it.date).startsWith(monthPrefix));

    if (calAgendaTitle) calAgendaTitle.textContent = calSelectedYmd ? `Schedule for ${calSelectedYmd}` : 'Monthly Schedule';
    if (calAgendaSub) {
      calAgendaSub.textContent = calSelectedYmd
        ? 'Showing entries on selected date'
        : `${agendaItems.length} item${agendaItems.length === 1 ? '' : 's'} in ${calMonthTitle.textContent}`;
    }
    if (calShowMonthBtn) calShowMonthBtn.classList.toggle('hidden', !calSelectedYmd);

    clearEl(calAgendaList);
    if (agendaItems.length === 0) {
      calAgendaList.appendChild(buildEmptyState({
        icon: 'calendar',
        title: calSelectedYmd ? 'No events on this date' : 'Nothing scheduled this month',
        message: 'Check another month or view Campus Events.',
      }));
      return;
    }

    const calBadgeCls = {
      academic: 'badge-info',
      exam: 'badge-inactive',
      holiday: 'badge-active',
      deadline: 'badge-warn',
      event: 'badge-violet',
    };

    agendaItems.forEach((it) => {
      calAgendaList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('strong', { className: 'campus-item-title', text: it.title }),
            dom('span', { className: `badge ${calBadgeCls[it.category] || 'badge-info'}`, text: it.category })
          ),
          dom('div', { className: 'campus-meta-row' },
            dom('span', {}, createIcon('calendar', 'icon-sm'), toYmd(it.date)),
            it.location ? dom('span', {}, createIcon('map-pin', 'icon-sm'), it.location) : null
          ),
          it.description ? dom('p', { className: 'card-subtitle', text: it.description }) : null
        )
      );
    });
  }

  async function loadStudentCalendar() {
    try {
      const res = await apiRequest('/api/campus/calendar');
      cachedCalendar = res.data?.items || [];
      renderCalendarUI();
    } catch (err) {
      showToast(err.message || 'Could not load calendar.', 'error');
    }
  }

  document.getElementById('calPrevMonthBtn')?.addEventListener('click', () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
    calSelectedYmd = '';
    renderCalendarUI();
  });
  document.getElementById('calNextMonthBtn')?.addEventListener('click', () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
    calSelectedYmd = '';
    renderCalendarUI();
  });
  document.getElementById('calTodayBtn')?.addEventListener('click', () => {
    calCursor = new Date();
    calSelectedYmd = '';
    renderCalendarUI();
  });
  calShowMonthBtn?.addEventListener('click', () => {
    calSelectedYmd = '';
    renderCalendarUI();
  });
  calCatFilter?.addEventListener('change', renderCalendarUI);

  // --- 4. Campus Events & Registrations ---
  const stuEventsGrid = document.getElementById('stuEventsGrid');
  let cachedEvents = [];
  let evtFilterMode = 'all';

  function renderStudentEvents() {
    if (!stuEventsGrid) return;
    clearEl(stuEventsGrid);
    const list = evtFilterMode === 'registered' ? cachedEvents.filter((ev) => ev.isRegistered) : cachedEvents;

    if (list.length === 0) {
      stuEventsGrid.appendChild(buildEmptyState({
        icon: 'ticket',
        title: evtFilterMode === 'registered' ? 'No event registrations yet' : 'No upcoming campus events',
        message: evtFilterMode === 'registered'
          ? 'Switch to All Events to browse workshops and reserve a seat.'
          : 'Campus fests, tech talks, and workshops added by administration will appear here.',
      }));
      return;
    }

    list.forEach((ev) => {
      const full = ev.seatsLeft <= 0 && !ev.isRegistered;
      const actionBtn = ev.isRegistered
        ? dom('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: 'Cancel Registration',
            on: {
              click: async () => {
                try {
                  await apiRequest(`/api/campus/events/${ev.id}/register`, { method: 'DELETE' });
                  showToast(`Unregistered from ${ev.title}.`, 'info');
                  await loadStudentEvents();
                } catch (err) {
                  showToast(err.message || 'Could not cancel registration.', 'error');
                }
              },
            },
          })
        : dom('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            attrs: { disabled: !ev.isOpen || full ? 'true' : undefined },
            text: !ev.isOpen ? 'Closed' : full ? 'Full' : 'Register Now',
            on: {
              click: async () => {
                try {
                  await apiRequest(`/api/campus/events/${ev.id}/register`, { method: 'POST' });
                  showToast(`Seat reserved for ${ev.title}!`, 'success');
                  await loadStudentEvents();
                } catch (err) {
                  showToast(err.message || 'Registration failed.', 'error');
                }
              },
            },
          });

      stuEventsGrid.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('span', { className: 'badge badge-violet', text: ev.category }),
            ev.isRegistered
              ? dom('span', { className: 'badge badge-active', text: `Registered · ${ev.ticketCode}` })
              : dom('span', { className: `badge ${ev.isOpen && ev.seatsLeft > 0 ? 'badge-info' : 'badge-inactive'}`, text: ev.isOpen ? `${ev.seatsLeft} / ${ev.maxSeats} seats left` : 'Closed' })
          ),
          dom('h3', { className: 'campus-item-title', text: ev.title }),
          ev.description ? dom('p', { className: 'card-subtitle', text: ev.description }) : null,
          dom('div', { className: 'campus-meta-row' },
            dom('span', {}, createIcon('calendar', 'icon-sm'), `${toYmd(ev.eventDate)} · ${ev.timeSlot}`),
            dom('span', {}, createIcon('map-pin', 'icon-sm'), ev.venue)
          ),
          dom('div', { className: 'campus-item-head' },
            dom('span', { className: 'eyebrow', text: ev.organizer }),
            actionBtn
          )
        )
      );
    });
  }

  async function loadStudentEvents() {
    try {
      const res = await apiRequest('/api/campus/events');
      cachedEvents = res.data?.items || [];
      renderStudentEvents();
    } catch (err) {
      showToast(err.message || 'Failed to load events.', 'error');
    }
  }

  wireSegmented('#evtFilterTabs .seg-btn', 'evfilter', (val) => {
    evtFilterMode = val || 'all';
    renderStudentEvents();
  });
  bindRefreshButton(document.getElementById('evtRefreshBtn'), async () => {
    await loadStudentEvents();
    showToast('Events refreshed.', 'success');
  });

  // --- 5. Contact Mentors ---
  const mntSelect = document.getElementById('mntSelect');
  const stuMentorForm = document.getElementById('stuMentorForm');
  const mntSendBtn = document.getElementById('mntSendBtn');
  const stuMentorDirectory = document.getElementById('stuMentorDirectory');
  const stuMentorInquiries = document.getElementById('stuMentorInquiries');

  function renderMentorSection(mentors, inquiries) {
    if (mntSelect) {
      const prev = mntSelect.value;
      clearEl(mntSelect);
      mntSelect.appendChild(dom('option', { value: '', text: mentors.length ? 'Choose a mentor...' : 'No mentors available' }));
      mentors.forEach((m) => mntSelect.appendChild(dom('option', { value: m.id, text: `${m.name} (${m.department})` })));
      if (prev && mentors.some((m) => m.id === prev)) mntSelect.value = prev;
    }

    if (stuMentorDirectory) {
      clearEl(stuMentorDirectory);
      if (mentors.length === 0) {
        stuMentorDirectory.appendChild(buildEmptyState({
          icon: 'message-circle',
          title: 'No mentors assigned yet',
          message: 'Department faculty advisors added by administration will appear here.',
        }));
      } else {
        mentors.forEach((m, idx) => {
          const av = dom('span');
          renderAvatar(av, { name: m.name, sizeClass: 'avatar-md', colorShift: idx });
          if (m.hasPhoto && m.userId) {
            fetchCachedPhoto(`/api/auth/users/${m.userId}/photo`)
              .then((url) => { if (url) renderAvatar(av, { name: m.name, photoUrl: url, sizeClass: 'avatar-md', colorShift: idx }); })
              .catch((photoErr) => console.warn('Mentor avatar unavailable:', m.userId, photoErr));
          }
          stuMentorDirectory.appendChild(
            dom('article', { className: 'campus-item-card' },
              dom('div', { className: 'user-cell' }, av,
                dom('div', { className: 'user-cell-meta' },
                  dom('strong', { className: 'user-cell-name', text: m.name }),
                  dom('div', { className: 'card-subtitle user-cell-sub', text: `${m.designation} · ${m.department}` })
                )
              ),
              m.specialization ? dom('p', { className: 'card-subtitle', text: m.specialization }) : null,
              dom('div', { className: 'campus-meta-row' },
                m.officeRoom ? dom('span', {}, createIcon('map-pin', 'icon-sm'), m.officeRoom) : null,
                m.officeHours ? dom('span', {}, createIcon('calendar', 'icon-sm'), m.officeHours) : null
              ),
              dom('div', { className: 'action-group' },
                dom('button', {
                  type: 'button',
                  className: 'btn btn-primary btn-sm',
                  text: 'Message Mentor',
                  on: {
                    click: () => {
                      if (mntSelect) mntSelect.value = m.id;
                      document.getElementById('mntSubject')?.focus();
                    },
                  },
                }),
                dom('button', {
                  type: 'button',
                  className: 'btn btn-secondary btn-sm',
                  text: 'Copy Email',
                  on: { click: () => copyToClipboard(m.email, `Copied ${m.email}`) },
                })
              )
            )
          );
        });
      }
    }

    if (stuMentorInquiries) {
      clearEl(stuMentorInquiries);
      if (inquiries.length === 0) {
        stuMentorInquiries.appendChild(buildEmptyState({
          icon: 'mail',
          title: 'No sent messages yet',
          message: 'Use the form on the left to contact a faculty mentor.',
        }));
      } else {
        inquiries.forEach((inq) => {
          const stCls = inq.status === 'resolved' ? 'badge-active' : inq.status === 'replied' ? 'badge-info' : 'badge-warn';
          stuMentorInquiries.appendChild(
            dom('article', { className: 'campus-item-card' },
              dom('div', { className: 'campus-item-head' },
                dom('div', {},
                  dom('span', { className: 'eyebrow', text: `To: ${inq.mentorName} (${inq.mentorDepartment})` }),
                  dom('h4', { className: 'campus-item-title', text: inq.subject })
                ),
                dom('span', { className: `badge ${stCls}`, text: inq.status })
              ),
              dom('p', { className: 'card-subtitle', text: inq.message }),
              inq.reply ? dom('div', { className: 'campus-note-box', text: `Mentor reply: ${inq.reply}` }) : null,
              dom('span', { className: 'eyebrow mono', text: formatDate(inq.createdAt) })
            )
          );
        });
      }
    }
  }

  async function loadStudentMentors() {
    try {
      const [mRes, iRes] = await Promise.all([
        apiRequest('/api/campus/mentors'),
        apiRequest('/api/campus/mentor-inquiries'),
      ]);
      renderMentorSection(mRes.data?.items || [], iRes.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Could not load mentors.', 'error');
    }
  }

  stuMentorForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(stuMentorForm);
    const payload = {
      mentorId: mntSelect?.value || '',
      subject: stuMentorForm.subject.value.trim(),
      message: stuMentorForm.message.value.trim(),
    };
    const errors = {};
    if (!payload.mentorId) errors.mentorId = 'Please choose a mentor';
    if (payload.subject.length < 3 || payload.subject.length > 120) errors.subject = 'Subject must be 3–120 chars';
    if (payload.message.length < 5 || payload.message.length > 800) errors.message = 'Message must be 5–800 chars';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(stuMentorForm, errors);
      triggerShake(stuMentorForm);
      return;
    }

    setButtonLoading(mntSendBtn, true, 'Sending...', 'Send Message');
    try {
      await apiRequest('/api/campus/mentor-inquiries', { method: 'POST', body: payload });
      stuMentorForm.reset();
      showToast('Message sent to mentor.', 'success');
      await loadStudentMentors();
    } catch (err) {
      if (err.errors) showFieldErrors(stuMentorForm, err.errors);
      showToast(err.message || 'Could not send message.', 'error');
    } finally {
      setButtonLoading(mntSendBtn, false, 'Sending...', 'Send Message');
    }
  });
  bindRefreshButton(document.getElementById('mntRefreshBtn'), async () => {
    await loadStudentMentors();
    showToast('Mentors refreshed.', 'success');
  });

  // --- 6. Fee & Payments ---
  const feeStatusFilter = document.getElementById('feeStatusFilter');
  const stuFeeList = document.getElementById('stuFeeList');
  const feePayBackdrop = document.getElementById('feePayBackdrop');
  const feePayModal = document.getElementById('feePayModal');
  const feePayForm = document.getElementById('feePayForm');
  const confirmFeePayBtn = document.getElementById('confirmFeePayBtn');
  const feeReceiptBackdrop = document.getElementById('feeReceiptBackdrop');
  const feeReceiptModal = document.getElementById('feeReceiptModal');
  const feeReceiptBody = document.getElementById('feeReceiptBody');

  let cachedFees = [];
  let activePayFeeId = null;

  const feePayTrap = createFocusTrap(feePayModal, () => {
    feePayBackdrop.classList.add('hidden');
    feePayTrap.deactivate();
  });
  const feeReceiptTrap = createFocusTrap(feeReceiptModal, () => {
    feeReceiptBackdrop.classList.add('hidden');
    feeReceiptTrap.deactivate();
  });

  document.getElementById('closeFeePayBtn')?.addEventListener('click', () => { feePayBackdrop.classList.add('hidden'); feePayTrap.deactivate(); });
  document.getElementById('cancelFeePayBtn')?.addEventListener('click', () => { feePayBackdrop.classList.add('hidden'); feePayTrap.deactivate(); });
  feePayBackdrop?.addEventListener('click', (e) => { if (e.target === feePayBackdrop) { feePayBackdrop.classList.add('hidden'); feePayTrap.deactivate(); } });

  document.getElementById('closeFeeReceiptBtn')?.addEventListener('click', () => { feeReceiptBackdrop.classList.add('hidden'); feeReceiptTrap.deactivate(); });
  document.getElementById('dismissFeeReceiptBtn')?.addEventListener('click', () => { feeReceiptBackdrop.classList.add('hidden'); feeReceiptTrap.deactivate(); });
  feeReceiptBackdrop?.addEventListener('click', (e) => { if (e.target === feeReceiptBackdrop) { feeReceiptBackdrop.classList.add('hidden'); feeReceiptTrap.deactivate(); } });

  function openFeeReceiptModal(fee) {
    if (!feeReceiptBody) return;
    clearEl(feeReceiptBody);
    [
      ['Receipt Number', fee.receiptNo || '-'],
      ['Student Name', currentStudent?.name || fee.studentName || '-'],
      ['Registration No.', currentStudent?.registrationNo || fee.registrationNo || '-'],
      ['Academic Term', fee.term],
      ['Fee Category', `${fee.category} — ${fee.title}`],
      ['Amount Paid', formatINR(fee.amount)],
      ['Payment Mode', fee.paymentMode || 'Verified'],
      ['Reference / UTR', fee.paymentRef || '-'],
      ['Paid On', formatDate(fee.paidAt || fee.createdAt)],
    ].forEach(([label, val]) => {
      feeReceiptBody.appendChild(dom('div', { className: 'fee-receipt-row' }, dom('span', { className: 'muted', text: label }), dom('strong', { text: String(val) })));
    });
    feeReceiptBackdrop.classList.remove('hidden');
    feeReceiptTrap.activate();
  }

  function renderStudentFees() {
    if (!stuFeeList) return;
    clearEl(stuFeeList);
    const stFilter = feeStatusFilter?.value || '';
    const list = stFilter ? cachedFees.filter((f) => f.status === stFilter) : cachedFees;

    if (list.length === 0) {
      stuFeeList.appendChild(buildEmptyState({
        icon: 'wallet',
        title: 'No fee invoices found',
        message: 'Tuition, hostel, and examination invoices issued to your account will appear here.',
      }));
      return;
    }

    const feeBadgeMap = {
      paid: { label: 'Paid', cls: 'badge-active' },
      submitted: { label: 'Submitted · Pending Verification', cls: 'badge-info' },
      pending: { label: 'Pending', cls: 'badge-warn' },
      overdue: { label: 'Overdue', cls: 'badge-inactive' },
    };

    list.forEach((fee) => {
      const meta = feeBadgeMap[fee.status] || { label: fee.status, cls: 'badge-info' };
      const actionEl = fee.status === 'paid'
        ? dom('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: 'View Receipt',
            on: { click: () => openFeeReceiptModal(fee) },
          })
        : fee.status === 'submitted'
          ? dom('span', { className: 'eyebrow mono', text: `Ref: ${fee.paymentRef}` })
          : dom('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Submit Payment Ref',
              on: {
                click: () => {
                  activePayFeeId = fee.id;
                  feePayForm.reset();
                  clearFieldErrors(feePayForm);
                  document.getElementById('feePaySub').textContent = `${fee.title} (${fee.term}) · ${formatINR(fee.amount)}`;
                  feePayBackdrop.classList.remove('hidden');
                  feePayTrap.activate();
                },
              },
            });

      stuFeeList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('span', { className: 'eyebrow', text: `${fee.term} · ${fee.category}` }),
              dom('h3', { className: 'campus-item-title', text: fee.title })
            ),
            dom('span', { className: `badge ${meta.cls}`, text: meta.label })
          ),
          dom('div', { className: 'campus-meta-row' },
            dom('span', {}, createIcon('wallet', 'icon-sm'), formatINR(fee.amount)),
            dom('span', {}, createIcon('calendar', 'icon-sm'), `Due ${formatDate(fee.dueDate)}`),
            fee.receiptNo ? dom('span', { className: 'mono', text: fee.receiptNo }) : null
          ),
          fee.adminNote ? dom('div', { className: 'campus-note-box', text: `Note: ${fee.adminNote}` }) : null,
          dom('div', { className: 'campus-item-head' },
            dom('span', { className: 'eyebrow', text: fee.paidAt ? `Paid ${formatDate(fee.paidAt)}` : 'Awaiting settlement' }),
            actionEl
          )
        )
      );
    });
  }

  async function loadStudentFees() {
    try {
      const res = await apiRequest('/api/campus/fees');
      cachedFees = res.data?.items || [];
      const sum = res.data?.summary || {};
      document.getElementById('feeTotalVal').textContent = formatINR(sum.totalBilled);
      document.getElementById('feePaidVal').textContent = formatINR(sum.totalPaid);
      document.getElementById('feeDueVal').textContent = formatINR(sum.balanceDue);
      document.getElementById('feeCountVal').textContent = String(sum.count || 0);
      renderStudentFees();
    } catch (err) {
      showToast(err.message || 'Could not load fee ledger.', 'error');
    }
  }

  feePayForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activePayFeeId) return;
    clearFieldErrors(feePayForm);
    const payload = {
      paymentMode: feePayForm.paymentMode.value,
      paymentRef: feePayForm.paymentRef.value.trim(),
    };
    if (payload.paymentRef.length < 3 || payload.paymentRef.length > 80) {
      showFieldErrors(feePayForm, { paymentRef: 'Transaction reference must be 3–80 chars' });
      triggerShake(feePayForm);
      return;
    }

    setButtonLoading(confirmFeePayBtn, true, 'Submitting...', 'Submit Reference');
    try {
      await apiRequest(`/api/campus/fees/${activePayFeeId}/submit`, { method: 'POST', body: payload });
      feePayBackdrop.classList.add('hidden');
      feePayTrap.deactivate();
      showToast('Payment reference submitted for admin verification.', 'success');
      await loadStudentFees();
    } catch (err) {
      if (err.errors) showFieldErrors(feePayForm, err.errors);
      showToast(err.message || 'Submission failed.', 'error');
    } finally {
      setButtonLoading(confirmFeePayBtn, false, 'Submitting...', 'Submit Reference');
    }
  });
  feeStatusFilter?.addEventListener('change', renderStudentFees);
  bindRefreshButton(document.getElementById('feeRefreshBtn'), async () => {
    await loadStudentFees();
    showToast('Fee ledger refreshed.', 'success');
  });

  const unsavedTrap = createFocusTrap(unsavedModal, () => {
    unsavedBackdrop.classList.add('hidden');
    unsavedTrap.deactivate();
  });

  const coverModalTrap = createFocusTrap(coverPickerModal, closeCoverModal);

  function closeCoverModal() {
    coverPickerBackdrop.classList.add('hidden');
    coverModalTrap.deactivate();
  }

  function updateCoverPreviewDisplay(idStr) {
    selectedPickerCoverId = idStr || '';
    if (!coverPreviewImg || !coverPreviewLabel) return;
    if (!selectedPickerCoverId) {
      coverPreviewImg.classList.add('hidden');
      coverPreviewImg.classList.remove('is-loaded');
      coverPreviewImg.removeAttribute('src');
      coverPreviewLabel.textContent = 'Default · Campus Skyline';
      return;
    }
    const found = showcaseItemsCache.find((it) => String(it.id) === selectedPickerCoverId);
    coverPreviewLabel.textContent = found ? found.title : 'Campus cover photo';
    fetchCachedPhoto(`/api/showcase/${selectedPickerCoverId}/image`)
      .then((url) => {
        if (!url || selectedPickerCoverId !== (idStr || '')) return;
        coverPreviewImg.src = url;
        coverPreviewImg.classList.remove('hidden');
        requestAnimationFrame(() => coverPreviewImg.classList.add('is-loaded'));
      })
      .catch(() => {});
  }

  function syncCoverRadioSelection(nextId, focusTarget = false) {
    const val = nextId || '';
    updateCoverPreviewDisplay(val);
    const radios = Array.from(coverRadioGrid.querySelectorAll('.cover-option-btn'));
    radios.forEach((btn) => {
      const selected = (btn.dataset.coverId || '') === val;
      btn.setAttribute('aria-checked', String(selected));
      btn.setAttribute('tabindex', selected ? '0' : '-1');
      btn.classList.toggle('selected', selected);
      if (selected && focusTarget) btn.focus();
    });
  }

  function renderCoverRadioOptions(items) {
    clearEl(coverRadioGrid);
    coverEmptyMsg.classList.toggle('hidden', items.length > 0);

    const options = [{ id: '', title: 'Default', isDefault: true }].concat(items);
    options.forEach((opt, idx) => {
      const idStr = opt.id ? String(opt.id) : '';
      const isSelected = (currentStudent?.coverImageId ? String(currentStudent.coverImageId) : '') === idStr;

      const thumbEl = dom('div', { className: 'cover-option-thumb' });
      if (opt.isDefault && skylineTpl) {
        thumbEl.appendChild(cloneSkylineSvg(`opt_${idx}`));
      } else {
        const img = dom('img', { className: 'cs-thumb-img hidden', attrs: { alt: opt.title, decoding: 'async' } });
        const ph = dom('span', { className: 'eyebrow', text: 'Loading...' });
        thumbEl.append(ph, img);
        fetchCachedPhoto(`/api/showcase/${idStr}/image`)
          .then((url) => {
            if (!url) { ph.textContent = 'Unavailable'; return; }
            img.src = url;
            img.classList.remove('hidden');
            ph.classList.add('hidden');
          })
          .catch(() => { ph.textContent = 'Error'; });
      }

      const checkTag = dom('span', { className: 'cover-option-check', aria: { hidden: 'true' } }, createIcon('check', 'icon-sm'));
      thumbEl.appendChild(checkTag);

      const radioBtn = dom('button', {
        type: 'button',
        className: `cover-option-btn${isSelected ? ' selected' : ''}`,
        attrs: {
          role: 'radio',
          'aria-checked': String(isSelected),
          tabindex: isSelected ? '0' : '-1',
          'data-cover-id': idStr,
        },
        on: {
          click: () => syncCoverRadioSelection(idStr, false),
          keydown: (e) => {
            const buttons = Array.from(coverRadioGrid.querySelectorAll('.cover-option-btn'));
            let targetIdx = -1;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') targetIdx = (idx + 1) % buttons.length;
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') targetIdx = (idx - 1 + buttons.length) % buttons.length;
            else if (e.key === 'Home') targetIdx = 0;
            else if (e.key === 'End') targetIdx = buttons.length - 1;
            else if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              syncCoverRadioSelection(idStr, false);
              return;
            }
            if (targetIdx !== -1) {
              e.preventDefault();
              syncCoverRadioSelection(buttons[targetIdx].dataset.coverId || '', true);
            }
          },
        },
      },
        thumbEl,
        dom('span', { className: 'cover-option-title', text: opt.title })
      );
      coverRadioGrid.appendChild(radioBtn);
    });
    syncCoverRadioSelection(currentStudent?.coverImageId ? String(currentStudent.coverImageId) : '', false);
  }

  async function openCoverModal() {
    coverPickerBackdrop.classList.remove('hidden');
    coverModalTrap.activate();
    clearEl(coverRadioGrid);
    coverEmptyMsg.classList.add('hidden');
    coverRadioGrid.appendChild(dom('span', { className: 'card-subtitle', text: 'Loading campus covers...' }));
    try {
      const res = await apiRequest('/api/showcase');
      showcaseItemsCache = res.data?.items || [];
      renderCoverRadioOptions(showcaseItemsCache);
    } catch (err) {
      showcaseItemsCache = [];
      renderCoverRadioOptions([]);
      showToast(err.message || 'Could not load campus photos.', 'error');
    }
  }

  if (changeCoverBtn) changeCoverBtn.addEventListener('click', openCoverModal);
  if (closeCoverModalBtn) closeCoverModalBtn.addEventListener('click', closeCoverModal);
  if (cancelCoverBtn) cancelCoverBtn.addEventListener('click', closeCoverModal);
  if (coverPickerBackdrop) {
    coverPickerBackdrop.addEventListener('click', (e) => {
      if (e.target === coverPickerBackdrop) closeCoverModal();
    });
  }
  if (applyCoverBtn) {
    applyCoverBtn.addEventListener('click', async () => {
      const chosen = selectedPickerCoverId || null;
      setButtonLoading(applyCoverBtn, true, 'Applying...', 'Apply');
      try {
        await apiRequest('/api/students/profile/cover', {
          method: 'PUT',
          body: { coverImageId: chosen },
        });
        if (currentStudent) currentStudent.coverImageId = chosen;
        closeCoverModal();
        await applyStudentCover(chosen, { crossfade: true });
        showToast(chosen ? 'Profile cover updated.' : 'Reverted to default skyline cover.', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to update profile cover.', 'error');
      } finally {
        setButtonLoading(applyCoverBtn, false, 'Applying...', 'Apply');
      }
    });
  }

  function navigateTo(hashTarget) {
    const clean = hashTarget.replace(/^#/, '');
    if (activeRoute === 'edit-profile' && editDirty && !clean.startsWith('edit-profile')) {
      pendingRoute = clean;
      unsavedBackdrop.classList.remove('hidden');
      unsavedTrap.activate();
      return;
    }
    window.location.hash = `#${clean}`;
  }

  stayEditingBtn.addEventListener('click', () => {
    pendingRoute = null;
    unsavedBackdrop.classList.add('hidden');
    unsavedTrap.deactivate();
    if (window.location.hash !== '#edit-profile') history.replaceState(null, '', '#edit-profile');
  });

  discardLeaveBtn.addEventListener('click', () => {
    editDirty = false;
    if (currentStudent) hydrateProfileData(currentStudent);
    const dest = pendingRoute || 'home';
    pendingRoute = null;
    unsavedBackdrop.classList.add('hidden');
    unsavedTrap.deactivate();
    window.location.hash = `#${dest}`;
  });

  window.addEventListener('hashchange', () => {
    const { view } = parseHash(window.location.hash);
    if (activeRoute === 'edit-profile' && editDirty && view !== 'edit-profile') {
      pendingRoute = window.location.hash.replace(/^#/, '');
      unsavedBackdrop.classList.remove('hidden');
      unsavedTrap.activate();
      return;
    }
    applyRoute(window.location.hash);
  });

  profileTabBar.querySelectorAll('.profile-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.ptab;
      window.location.hash = tab === 'overview' ? '#basic-details' : `#basic-details/${tab}`;
    });
  });

  document.querySelectorAll('#subviewNavRail .subview-pill').forEach((pill) => {
    pill.addEventListener('click', () => navigateTo(pill.dataset.subroute));
  });

  [
    ['subviewBackBtn', 'home'],
    ['coverCameraBtn', 'photo'],
    ['personalEditBtn', 'edit-profile'],
    ['contactEditBtn', 'edit-profile'],
    ['bdAddAddressBtn', 'edit-profile'],
    ['sidePrintIdBtn', 'id-card'],
    ['qaEditBtn', 'edit-profile'],
    ['qaPhotoBtn', 'photo'],
    ['qaPwBtn', 'security'],
    ['sideAllActivityBtn', 'activity'],
  ].forEach(([id, route]) => {
    document.getElementById(id).addEventListener('click', () => navigateTo(route));
  });

  document.getElementById('copyRegBtn').addEventListener('click', () => {
    if (currentStudent) copyToClipboard(currentStudent.registrationNo, 'Copied registration number');
  });
  document.getElementById('copyEmailBtn').addEventListener('click', () => {
    if (currentStudent) copyToClipboard(currentStudent.email, 'Copied email address');
  });

  document.getElementById('menuProfileBtn').addEventListener('click', () => {
    userMenu.classList.add('hidden');
    navigateTo('basic-details');
  });
  document.getElementById('menuPasswordBtn').addEventListener('click', () => {
    userMenu.classList.add('hidden');
    navigateTo('security');
  });
  document.getElementById('bellViewAllBtn').addEventListener('click', () => {
    bellPopover.classList.add('hidden');
    navigateTo('announcements');
  });
  document.getElementById('logoutBtn').addEventListener('click', performLogout);
  document.getElementById('printIdBtn').addEventListener('click', () => window.print());

  initHeaderMenus({
    bellBtn,
    bellPopover,
    bellList,
    bellBadge,
    userBtn: userMenuBtn,
    userMenu,
    onBellOpen: () => renderAnnouncements(cachedAnnouncements),
  });

  editProfileForm.addEventListener('input', () => { editDirty = true; });
  resetProfileBtn.addEventListener('click', () => {
    clearFieldErrors(editProfileForm);
    if (currentStudent) hydrateProfileData(currentStudent);
    showToast('Changes discarded.', 'info');
  });

  editProfileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(editProfileForm);

    const name = editProfileForm.name.value.trim();
    const phone = editProfileForm.phone.value.trim();
    const address = editProfileForm.address.value.trim();
    const errors = {};
    if (name.length < 2 || name.length > 100) errors.name = 'Full name must be 2–100 chars';
    if (!/^\+?\d{7,15}$/.test(phone)) errors.phone = 'Phone must be 7–15 digits with optional +';
    if (address.length > 300) errors.address = 'Address cannot exceed 300 characters';

    if (Object.keys(errors).length > 0) {
      showFieldErrors(editProfileForm, errors);
      triggerShake(editProfileForm);
      return;
    }

    setButtonLoading(saveProfileBtn, true, 'Saving...', 'Save Changes');
    try {
      const res = await apiRequest('/api/students/profile', { method: 'PUT', body: { name, phone, address } });
      hydrateProfileData(res.data);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      if (err.errors) showFieldErrors(editProfileForm, err.errors);
      triggerShake(editProfileForm);
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setButtonLoading(saveProfileBtn, false, 'Saving...', 'Save Changes');
    }
  });

  function setUploadRing(pct) {
    const circ = 2 * Math.PI * 18;
    uploadRingFg.style.strokeDasharray = `${circ}`;
    uploadRingFg.style.strokeDashoffset = `${circ * (1 - pct / 100)}`;
    uploadRingPct.textContent = `${pct}%`;
  }

  /** Resize oversized portraits down to <=768px WebP/JPEG for fast MongoDB upload & retrieval. */
  async function optimizePortraitFile(file) {
    const maxDim = 768;
    const targetBytes = 280 * 1024;
    let objectUrl = null;
    try {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = objectUrl;
      });
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h || (w <= maxDim && h <= maxDim && file.size <= targetBytes)) return file;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let mime = file.type === 'image/png' ? 'image/webp' : file.type;
      if (mime !== 'image/webp' && mime !== 'image/jpeg') mime = 'image/jpeg';
      let blob = await new Promise((res) => canvas.toBlob(res, mime, 0.86));
      if (!blob && mime !== 'image/jpeg') {
        mime = 'image/jpeg';
        blob = await new Promise((res) => canvas.toBlob(res, mime, 0.86));
      }
      if (!blob || blob.size >= file.size) return file;
      const ext = mime === 'image/webp' ? 'webp' : 'jpg';
      return new File([blob], `portrait.${ext}`, { type: mime, lastModified: Date.now() });
    } catch (_) {
      return file;
    } finally {
      revokeUrl(objectUrl);
    }
  }

  function handleSelectedFile(file) {
    clearFieldErrors(photoForm);
    photoUploadDoneWrap.classList.add('hidden');
    revokeUrl(previewPhotoUrl);
    previewPhotoUrl = null;

    if (!file) {
      selectedFileName.textContent = 'No new file selected';
      refreshAllAvatars(currentPhotoUrl);
      return;
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      showFieldErrors(photoForm, { photo: 'Only JPEG, PNG, or WebP images are allowed.' });
      photoInput.value = '';
      selectedFileName.textContent = 'Invalid file type';
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      showFieldErrors(photoForm, { photo: 'File exceeds the 2 MB maximum size limit.' });
      photoInput.value = '';
      selectedFileName.textContent = 'File too large';
      return;
    }
    selectedFileName.textContent = `Selected: ${file.name} (${Math.round(file.size / 1024)} KB)`;
    previewPhotoUrl = URL.createObjectURL(file);
    refreshAllAvatars(currentPhotoUrl);
  }

  photoDropzone.addEventListener('click', () => photoInput.click());
  photoDropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      photoInput.click();
    }
  });
  photoDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    photoDropzone.classList.add('dragover');
  });
  photoDropzone.addEventListener('dragleave', () => photoDropzone.classList.remove('dragover'));
  photoDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    photoDropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      const dt = new DataTransfer();
      dt.items.add(file);
      photoInput.files = dt.files;
      handleSelectedFile(file);
    }
  });
  photoInput.addEventListener('change', () => handleSelectedFile(photoInput.files?.[0]));

  photoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(photoForm);
    photoUploadDoneWrap.classList.add('hidden');

    const file = photoInput.files?.[0];
    if (!file) {
      showFieldErrors(photoForm, { photo: 'Please choose an image file first.' });
      triggerShake(photoForm);
      return;
    }

    uploadProgressWrap.classList.remove('hidden');
    if (uploadProgressLabel) uploadProgressLabel.textContent = 'Optimizing photo...';
    setUploadRing(20);
    setButtonLoading(uploadPhotoBtn, true, 'Uploading...', 'Upload Photo');

    try {
      const uploadFile = await optimizePortraitFile(file);
      const formData = new FormData();
      formData.append('photo', uploadFile);

      if (uploadProgressLabel) uploadProgressLabel.textContent = 'Saving photo to database...';
      setUploadRing(55);
      await apiRequest('/api/students/profile/photo', { method: 'POST', body: formData });

      const freshUrl = URL.createObjectURL(uploadFile);
      revokeUrl(currentPhotoUrl);
      currentPhotoUrl = freshUrl;
      revokeUrl(previewPhotoUrl);
      previewPhotoUrl = null;
      photoInput.value = '';
      currentStudent.hasPhoto = true;

      setUploadRing(100);
      if (uploadProgressLabel) uploadProgressLabel.textContent = 'Photo uploaded & verified';
      selectedFileName.textContent = `Saved (${Math.round(uploadFile.size / 1024)} KB)`;
      refreshAllAvatars(currentPhotoUrl);
      updateCompleteness(currentStudent);
      photoUploadDoneWrap.classList.remove('hidden');
      showToast('Profile photo updated successfully.', 'success');
    } catch (err) {
      showFieldErrors(photoForm, { photo: err.message || 'Upload failed.' });
      triggerShake(photoForm);
      showToast(err.message || 'Photo upload failed.', 'error');
    } finally {
      setButtonLoading(uploadPhotoBtn, false, 'Uploading...', 'Upload Photo');
      setTimeout(() => {
        uploadProgressWrap.classList.add('hidden');
        setUploadRing(0);
      }, 600);
    }
  });

  wirePasswordToggle(document.getElementById('currentPassword'), document.getElementById('toggleCurPwBtn'));
  wirePasswordToggle(newPasswordInput, document.getElementById('toggleNewPwBtn'));
  wirePasswordToggle(document.getElementById('confirmNewPassword'), document.getElementById('toggleConfirmNewPwBtn'));
  wirePasswordMeter(newPasswordInput, 'secStrengthBox', 'secStrengthLabel', [
    'secRuleLength',
    'secRuleLetter',
    'secRuleNumber',
    'secRuleBonus',
  ]);

  changePasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(changePasswordForm);
    const currentPassword = changePasswordForm.currentPassword.value;
    const newPassword = changePasswordForm.newPassword.value;
    const confirmPassword = changePasswordForm.confirmPassword.value;
    const errors = {};

    if (!currentPassword) errors.currentPassword = 'Current password is required';
    if (newPassword.length < 8 || newPassword.length > 72 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      errors.newPassword = '8–72 chars with at least 1 letter and 1 number';
    }
    if (confirmPassword !== newPassword) errors.confirmPassword = 'Passwords do not match';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(changePasswordForm, errors);
      triggerShake(changePasswordForm);
      return;
    }

    setButtonLoading(changePwBtn, true, 'Updating...', 'Update Password');
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'PUT',
        body: { currentPassword, newPassword, confirmPassword },
        skipAuthRedirect: true,
      });
      clearToken();
      window.location.href = '/login.html?passwordChanged=1';
    } catch (err) {
      if (err.errors) showFieldErrors(changePasswordForm, err.errors);
      triggerShake(changePasswordForm);
      showToast(err.message || 'Could not update password.', 'error');
    } finally {
      setButtonLoading(changePwBtn, false, 'Updating...', 'Update Password');
    }
  });

  initCommandPalette({
    role: 'student',
    staticActions: [
      { icon: 'user', label: 'Go to Home', hint: 'Dashboard', run: () => navigateTo('home') },
      { icon: 'book', label: 'Go to Profile Overview', hint: 'Profile', run: () => navigateTo('basic-details') },
      { icon: 'award', label: 'Go to Results', hint: 'GPA & Grades', run: () => navigateTo('results') },
      { icon: 'clipboard', label: 'Go to Services', hint: 'Certificates', run: () => navigateTo('services') },
      { icon: 'calendar', label: 'Go to Calendar', hint: 'Schedule', run: () => navigateTo('calendar') },
      { icon: 'ticket', label: 'Go to Events', hint: 'Register', run: () => navigateTo('events') },
      { icon: 'message-circle', label: 'Go to Contact Mentors', hint: 'Advisors', run: () => navigateTo('mentors') },
      { icon: 'wallet', label: 'Go to Fee & Payments', hint: 'Dues & Receipts', run: () => navigateTo('fee') },
      { icon: 'edit', label: 'Go to Edit Profile', hint: 'Edit', run: () => navigateTo('edit-profile') },
      { icon: 'image', label: 'Go to Photo', hint: 'Upload', run: () => navigateTo('photo') },
      { icon: 'megaphone', label: 'Go to Announcements', hint: 'Notices', run: () => navigateTo('announcements') },
      { icon: 'activity', label: 'Go to Login Activity', hint: 'Audit', run: () => navigateTo('activity') },
      { icon: 'shield', label: 'Go to Security', hint: 'Password', run: () => navigateTo('security') },
      { icon: 'id-card', label: 'Go to Digital ID Card', hint: 'Print', run: () => navigateTo('id-card') },
      { icon: 'sun', label: 'Toggle dark mode', hint: 'Theme', run: () => toggleTheme() },
      { icon: 'logout', label: 'Log out', hint: 'Session', run: () => performLogout() },
    ],
  });

  try {
    const authData = await requireAuthAndRole('student');
    if (!authData) return;

    // Reuse user + student data returned by /api/auth/me to eliminate a second waterfall round-trip
    let initialProfile = null;
    if (authData.user && authData.student) {
      initialProfile = {
        ...authData.student,
        userId: authData.user.id,
        name: authData.user.name,
        email: authData.user.email,
        role: authData.user.role,
        isActive: authData.user.isActive,
        coverImageId: authData.student.coverImageId !== undefined
          ? authData.student.coverImageId
          : (authData.user.coverImageId || null),
      };
    } else {
      const profileRes = await apiRequest('/api/students/profile');
      initialProfile = profileRes.data;
    }

    hydrateProfileData(initialProfile);

    // Reveal the dashboard immediately instead of waiting on portrait/announcements/showcase fetches
    loadingSkeleton.classList.add('hidden');
    dashboardApp.classList.remove('hidden');
    applyRoute(window.location.hash || '#home', true);

    await Promise.allSettled([
      loadProtectedPhoto(),
      apiRequest('/api/announcements?limit=20')
        .then((annRes) => {
          cachedAnnouncements = annRes.data?.items || [];
          renderAnnouncements(cachedAnnouncements);
        })
        .catch(() => {
          cachedAnnouncements = [];
          renderAnnouncements(cachedAnnouncements);
        }),
      apiRequest('/api/auth/activity')
        .then((actRes) => {
          cachedActivity = actRes.data?.items || [];
          renderActivity(cachedActivity);
        })
        .catch(() => {
          cachedActivity = [];
          renderActivity(cachedActivity);
        }),
      apiRequest('/api/showcase/partners')
        .then((showcaseRes) => {
          const sc = showcaseRes?.data;
          const scSection = document.getElementById('showcaseSection');
          if (sc && sc.enabled && Array.isArray(sc.items) && sc.items.length > 0 && scSection) {
            document.getElementById('showcaseHeading').textContent = sc.heading || 'Campus Hiring & Partner Network';
            const subEl = document.getElementById('showcaseSubtitle');
            subEl.textContent = sc.subheading || '';
            subEl.classList.toggle('hidden', !sc.subheading);
            renderShowcaseMarquee(document.getElementById('showcaseMarquee'), sc.items, sc.speedSec);
            scSection.classList.remove('hidden');
          }
        })
        .catch(() => {}),
    ]);
  } catch (err) {
    loadingSkeleton.textContent = err.message || 'Failed to load student dashboard.';
  }
});
