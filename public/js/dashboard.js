document.addEventListener('DOMContentLoaded', async () => {
  const {
    apiRequest,
    fetchProtectedBlob,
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
    createFocusTrap,
    countUnreadAnnouncements,
    markAnnouncementsSeen,
    buildEmptyState,
    renderBellPopoverList,
    renderAnnouncementCard,
    renderActivityRows,
    initHeaderMenus,
    initCommandPalette,
  } = window.CampusUI;

  const MAX_PHOTO_SIZE = 2 * 1024 * 1024;
  const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const PROFILE_TABS = new Set(['overview', 'academic', 'contact', 'account']);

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
  };

  function randomizeDashboardIconColors() {
    const palette = ['tile-teal', 'tile-coral', 'tile-sun', 'tile-sky', 'tile-violet', 'tile-lime', 'tile-ink'];
    const detailColors = ['c-teal', 'c-coral', 'c-sun', 'c-violet'];
    let prevFirst = '';
    try { prevFirst = sessionStorage.getItem('sims_tile_first') || ''; } catch (e) {}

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
    try { sessionStorage.setItem('sims_tile_first', picked[0]); } catch (e) {}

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
  setInterval(updateClock, 1000);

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

    [
      ['completenessCircle', 'completenessPct', 'completenessHint'],
      ['sideCompCircle', 'sideCompPct', 'sideCompHint'],
    ].forEach(([circleId, pctId, hintId]) => {
      const c = document.getElementById(circleId);
      c.style.strokeDasharray = `${circumference}`;
      c.style.strokeDashoffset = `${offset}`;
      document.getElementById(pctId).textContent = `${pct}%`;
      document.getElementById(hintId).textContent =
        pct === 100 ? 'All 8 items complete' : `${doneCount} of ${items.length} complete`;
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

        Object.entries(SUBVIEWS).forEach(([key, v]) => {
          v.panel.classList.toggle('hidden', key !== view);
          v.panel.classList.remove('view-enter');
        });
        if (sameShellSwap && !immediate) {
          void cfg.panel.offsetWidth;
          cfg.panel.classList.add('view-enter');
        }

        if (view === 'basic-details') {
          requestAnimationFrame(() => updateProfileTabUI(tab));
          applyStagger(document.getElementById('profileMainCol'));
        } else if (view === 'announcements') {
          markAnnouncementsSeen();
          renderAnnouncements(cachedAnnouncements);
        }
      },
    });
  }

  const unsavedTrap = createFocusTrap(unsavedModal, () => {
    unsavedBackdrop.classList.add('hidden');
    unsavedTrap.deactivate();
  });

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

    const [profileRes, annRes, actRes] = await Promise.all([
      apiRequest('/api/students/profile'),
      apiRequest('/api/announcements?limit=20').catch(() => ({ data: { items: [] } })),
      apiRequest('/api/auth/activity').catch(() => ({ data: { items: [] } })),
    ]);

    cachedAnnouncements = annRes.data?.items || [];
    cachedActivity = actRes.data?.items || [];

    hydrateProfileData(profileRes.data);
    renderAnnouncements(cachedAnnouncements);
    renderActivity(cachedActivity);
    await loadProtectedPhoto();

    loadingSkeleton.classList.add('hidden');
    dashboardApp.classList.remove('hidden');
    applyRoute(window.location.hash || '#home', true);
  } catch (err) {
    loadingSkeleton.textContent = err.message || 'Failed to load student dashboard.';
  }
});
