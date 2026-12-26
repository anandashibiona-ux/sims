document.addEventListener('DOMContentLoaded', async () => {
  const {
    apiRequest,
    fetchCachedPhoto,
    clearPhotoCache,
    downloadProtectedFile,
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
    shuffleTiles,
    RELOAD_ACCENT_INDEX,
    createIcon,
    clearEl,
    dom,
    debounce,
    getGreetingName,
    renderAvatar,
    animateCountUp,
    applyStagger,
    triggerShake,
    observeOnce,
    formatRelativeTime,
    copyToClipboard,
    wirePasswordToggle,
    wirePasswordMeter,
    wireSegmented,
    bindRefreshButton,
    renderPaginationNums,
    renderBellPopoverList,
    renderAnnouncementCard,
    renderActivityRows,
    renderShowcaseMarquee,
    mountCoverSystem,
    wireUserPhotoUpload,
    createFocusTrap,
    markAnnouncementsSeen,
    buildEmptyState,
    initHeaderMenus,
    initCommandPalette,
  } = window.CampusUI;

  const SIDEBAR_KEY =
    window.SIMS_STORAGE_KEYS?.ADMIN_SIDEBAR_COLLAPSED || 'sims_admin_sidebar_collapsed';
  const DENSITY_KEY =
    window.SIMS_STORAGE_KEYS?.ADMIN_DENSITY || 'sims_admin_density';

  const loadingSkeleton = document.getElementById('loadingSkeleton');
  const adminApp = document.getElementById('adminApp');
  const adminSidebar = document.getElementById('adminSidebar');
  const sidebarBackdrop = document.getElementById('sidebarMobileBackdrop');
  const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');

  const sections = {
    overview: document.getElementById('secOverview'),
    students: document.getElementById('secStudents'),
    users: document.getElementById('secUsers'),
    faculty: document.getElementById('secFaculty'),
    results: document.getElementById('secResults'),
    services: document.getElementById('secServices'),
    fees: document.getElementById('secFees'),
    calendar: document.getElementById('secCalendar'),
    events: document.getElementById('secEvents'),
    mentors: document.getElementById('secMentors'),
    announcements: document.getElementById('secAnnouncements'),
    showcase: document.getElementById('secShowcase'),
    campusShowcase: document.getElementById('secCampusShowcase'),
    export: document.getElementById('secExport'),
    securityLog: document.getElementById('secSecurityLog'),
    profile: document.getElementById('secProfile'),
  };

  const SECTION_TITLES = {
    overview: ['Overview', 'Overview'],
    students: ['Students', 'Students Directory'],
    users: ['Users', 'User Governance'],
    faculty: ['Faculty', 'Faculty Directory'],
    results: ['Results', 'Student Results'],
    services: ['Services Desk', 'Services & Requests'],
    fees: ['Fee & Billing', 'Fee & Payments'],
    calendar: ['Calendar', 'Campus Calendar'],
    events: ['Events', 'Campus Events'],
    mentors: ['Mentors', 'Mentors & Inquiries'],
    announcements: ['Announcements', 'Announcements'],
    showcase: ['Showcase', 'Partner Showcase'],
    campusShowcase: ['Campus Showcase', 'Campus Showcase'],
    export: ['Export', 'CSV Export'],
    securityLog: ['Security Log', 'Security Log'],
    profile: ['Account', 'Admin Profile'],
  };

  const bellBtn = document.getElementById('bellBtn');
  const bellPopover = document.getElementById('bellPopover');
  const bellList = document.getElementById('bellList');
  const bellBadge = document.getElementById('bellBadge');
  const userMenuBtn = document.getElementById('userMenuBtn');
  const userMenu = document.getElementById('userMenu');

  // Students controls
  const studentFilterForm = document.getElementById('studentFilterForm');
  const stuResetBtn = document.getElementById('stuResetBtn');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const densityToggleBtn = document.getElementById('densityToggleBtn');
  const densityLabel = document.getElementById('densityLabel');
  const stuTableWrap = document.getElementById('stuTableWrap');
  const stuSkeleton = document.getElementById('stuSkeleton');
  const adminStudentsTableBody = document.getElementById('adminStudentsTableBody');
  const stuPaginationInfo = document.getElementById('stuPaginationInfo');
  const stuPageNumbers = document.getElementById('stuPageNumbers');
  const stuSelectAll = document.getElementById('stuSelectAll');
  const stuSelectedBadge = document.getElementById('stuSelectedBadge');
  const stuActiveFilterChips = document.getElementById('stuActiveFilterChips');
  const stuShowingText = document.getElementById('stuShowingText');
  const stuPrevBtn = document.getElementById('stuPrevBtn');
  const stuNextBtn = document.getElementById('stuNextBtn');
  const stuBulkBar = document.getElementById('stuBulkBar');
  const stuBulkCount = document.getElementById('stuBulkCount');

  // Overview & Header Telemetry
  const adminHealthPill = document.getElementById('adminHealthPill');
  const adminHealthDot = document.getElementById('adminHealthDot');
  const adminHealthText = document.getElementById('adminHealthText');
  const overviewRangeSelect = document.getElementById('overviewRangeSelect');
  const overviewActivityFeed = document.getElementById('overviewActivityFeed');
  const overviewRefreshBtn = document.getElementById('overviewRefreshBtn');
  const overviewUpdatedAt = document.getElementById('overviewUpdatedAt');
  const overviewFailed24hPill = document.getElementById('overviewFailed24hPill');
  const sidebarSecAlertBadge = document.getElementById('sidebarSecAlertBadge');
  const sidebarFeeVerifyBadge = document.getElementById('sidebarFeeVerifyBadge');
  const sidebarMentorOpenBadge = document.getElementById('sidebarMentorOpenBadge');
  const departmentDatalist = document.getElementById('departmentDatalist');

  // Security Log
  const secLogDaysSelect = document.getElementById('secLogDaysSelect');
  const secLogSearchForm = document.getElementById('secLogSearchForm');
  const secLogSearchInput = document.getElementById('secLogSearchInput');
  const secLogResetBtn = document.getElementById('secLogResetBtn');
  const secLogRefreshBtn = document.getElementById('secLogRefreshBtn');
  const secLogSkeleton = document.getElementById('secLogSkeleton');
  const secLogTableBody = document.getElementById('secLogTableBody');
  const secLogPaginationInfo = document.getElementById('secLogPaginationInfo');
  const secLogPrevBtn = document.getElementById('secLogPrevBtn');
  const secLogNextBtn = document.getElementById('secLogNextBtn');
  const secLogFilterChips = document.getElementById('secLogFilterChips');

  // Users & Faculty
  const userFilterForm = document.getElementById('userFilterForm');
  const usrResetBtn = document.getElementById('usrResetBtn');
  const usrShowingText = document.getElementById('usrShowingText');
  const usrSkeleton = document.getElementById('usrSkeleton');
  const adminUsersTableBody = document.getElementById('adminUsersTableBody');
  const usrPaginationInfo = document.getElementById('usrPaginationInfo');
  const usrPrevBtn = document.getElementById('usrPrevBtn');
  const usrNextBtn = document.getElementById('usrNextBtn');
  const facultyCardGrid = document.getElementById('facultyCardGrid');
  const facultyFilterForm = document.getElementById('facultyFilterForm');
  const facSearchInput = document.getElementById('facSearchInput');
  const facStatusSelect = document.getElementById('facStatusSelect');
  const facultyCountSub = document.getElementById('facultyCountSub');

  // Announcements & Export
  const adminAnnForm = document.getElementById('adminAnnForm');
  const admAnnEditBanner = document.getElementById('admAnnEditBanner');
  const admAnnBodyInput = document.getElementById('admAnnBody');
  const admAnnCharCount = document.getElementById('admAnnCharCount');
  const admAnnCharBar = document.getElementById('admAnnCharBar');
  const admAnnSubmitBtn = document.getElementById('admAnnSubmitBtn');
  const admAnnCancelBtn = document.getElementById('admAnnCancelBtn');
  const adminAnnList = document.getElementById('adminAnnList');
  const annCountSub = document.getElementById('annCountSub');
  const annSearchInput = document.getElementById('annSearchInput');
  const exportFilterForm = document.getElementById('exportFilterForm');
  const secExportBtn = document.getElementById('secExportBtn');
  const exportEstCount = document.getElementById('exportEstCount');
  const exportScopeChips = document.getElementById('exportScopeChips');

  // Drawers & Modals
  const viewDrawerBackdrop = document.getElementById('viewDrawerBackdrop');
  const viewDrawer = document.getElementById('viewDrawer');
  const admDrawerPrevBtn = document.getElementById('admDrawerPrevBtn');
  const admDrawerNextBtn = document.getElementById('admDrawerNextBtn');
  const admDrawerPosLabel = document.getElementById('admDrawerPosLabel');
  const drawerAvatarBtn = document.getElementById('drawerAvatarBtn');

  const photoLightboxBackdrop = document.getElementById('photoLightboxBackdrop');
  const photoLightboxModal = document.getElementById('photoLightboxModal');
  const photoLightboxTitle = document.getElementById('photoLightboxTitle');
  const photoLightboxImg = document.getElementById('photoLightboxImg');

  const editModalBackdrop = document.getElementById('editModalBackdrop');
  const editModal = document.getElementById('editModal');
  const editStudentForm = document.getElementById('editStudentForm');
  const saveEditStudentBtn = document.getElementById('saveEditStudentBtn');

  const createStudentModalBackdrop = document.getElementById('createStudentModalBackdrop');
  const createStudentModal = document.getElementById('createStudentModal');
  const createStudentForm = document.getElementById('createStudentForm');
  const createStudentAlert = document.getElementById('createStudentAlert');
  const createStudentBtn = document.getElementById('createStudentBtn');
  const createStuPasswordInput = document.getElementById('createStuPassword');

  const userActivityModalBackdrop = document.getElementById('userActivityModalBackdrop');
  const userActivityModal = document.getElementById('userActivityModal');
  const userActivityUserMeta = document.getElementById('userActivityUserMeta');
  const userActivityList = document.getElementById('userActivityList');

  const facultyModalBackdrop = document.getElementById('facultyModalBackdrop');
  const facultyModal = document.getElementById('facultyModal');
  const createFacultyForm = document.getElementById('createFacultyForm');
  const facultyAlert = document.getElementById('facultyAlert');
  const createFacultyBtn = document.getElementById('createFacultyBtn');
  const facPasswordInput = document.getElementById('facPassword');

  const deleteModalBackdrop = document.getElementById('deleteModalBackdrop');
  const deleteModal = document.getElementById('deleteModal');
  const deleteModalTitle = document.getElementById('deleteModalTitle');
  const deleteConfirmMessage = document.getElementById('deleteConfirmMessage');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  const pwModalBackdrop = document.getElementById('pwModalBackdrop');
  const pwModal = document.getElementById('pwModal');
  const changePwModalForm = document.getElementById('changePwModalForm');
  const savePwBtn = document.getElementById('savePwBtn');
  const shortcutsBackdrop = document.getElementById('shortcutsBackdrop');
  const shortcutsModal = document.getElementById('shortcutsModal');

  let currentAdmin = null;
  let editingStudentId = null;
  let editingAnnId = null;
  let activeDrawerStudent = null;
  let returnToDrawerStudentId = null;
  let pendingConfirm = null;
  let cachedAnnouncements = [];
  let cachedFacultyList = [];
  let cachedStats = null;
  let drawerBlobUrl = null;
  let openKebabMenu = null;
  let openKebabTrigger = null;
  let currentSection = 'overview';
  let currentStudentPageItems = [];
  let compactMode = false;

  const selectedStudentIds = new Set();
  const dirtySections = new Set(['students', 'users', 'faculty', 'results', 'services', 'fees', 'calendar', 'events', 'mentors', 'showcase', 'campusShowcase', 'securityLog', 'profile']);

  const annFilter = { audience: '', search: '' };
  const studentState = { page: 1, limit: 10, total: 0, search: '', department: '', year: '', isActive: '', sort: 'newest' };
  const secLogState = { page: 1, limit: 15, total: 0, status: '', days: '14', search: '' };
  const userState = { page: 1, limit: 10, total: 0, search: '', role: '', isActive: '' };

  try { compactMode = localStorage.getItem(DENSITY_KEY) === 'compact'; } catch (_) { /* ignore storage */ }
  if (stuTableWrap && compactMode) {
    stuTableWrap.classList.add('table-compact');
    if (densityLabel) densityLabel.textContent = 'Comfortable';
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function drawChartAxes(svg, w, h, padX, padR, padY, maxVal) {
    [
      { ratio: 0, label: '0' },
      { ratio: 0.5, label: maxVal > 1 ? String(Math.round(maxVal / 2)) : '' },
      { ratio: 1, label: String(maxVal) },
    ].forEach(({ ratio, label }) => {
      const y = h - padY - (h - padY * 2) * ratio;
      svg.appendChild(svgEl('line', { x1: padX, x2: w - padR, y1: y.toFixed(1), y2: y.toFixed(1), stroke: 'var(--border)', 'stroke-width': 1 }));
      if (label) {
        const txt = svgEl('text', { x: padX - 6, y: (y + 3).toFixed(1), 'text-anchor': 'end', class: 'cmd-axis-text' });
        txt.textContent = label;
        svg.appendChild(txt);
      }
    });
  }

  function syncFailedAlerts(failed24h) {
    const f = failed24h || 0;
    if (overviewFailed24hPill) {
      overviewFailed24hPill.textContent = `${f} failed 24h`;
      overviewFailed24hPill.classList.toggle('hidden', f === 0);
    }
    if (sidebarSecAlertBadge) {
      sidebarSecAlertBadge.textContent = f > 99 ? '99+' : String(f);
      sidebarSecAlertBadge.classList.toggle('hidden', f === 0);
    }
    if (adminHealthDot && adminHealthText) {
      adminHealthDot.classList.toggle('inactive', f > 0);
      adminHealthText.textContent = f > 0 ? `${f} failed 24h` : 'Security OK';
    }
  }

  function bindModal(backdrop, dialog, closeIds = [], afterClose) {
    const closeFn = (arg) => {
      backdrop.classList.add('hidden');
      trap.deactivate();
      if (afterClose) afterClose(arg);
    };
    const trap = createFocusTrap(dialog, () => closeFn(true));
    closeIds.forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', () => closeFn(true));
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeFn(true);
    });
    return {
      open() {
        backdrop.classList.remove('hidden');
        trap.activate();
      },
      close: closeFn,
      trap,
    };
  }

  function closeAllKebabs() {
    if (openKebabMenu) {
      openKebabMenu.classList.add('hidden');
      if (openKebabMenu.parentElement === document.body) openKebabMenu.remove();
      openKebabMenu = null;
    }
    openKebabTrigger = null;
  }

  document.addEventListener('click', (e) => {
    if (openKebabMenu && !openKebabMenu.contains(e.target) && (!openKebabTrigger || !openKebabTrigger.contains(e.target))) {
      closeAllKebabs();
    }
  });
  window.addEventListener('scroll', closeAllKebabs, true);
  window.addEventListener('resize', () => {
    closeAllKebabs();
    if (window.innerWidth > 768) closeMobileSidebar();
    loadSidebarState();
  });
  window.addEventListener('beforeunload', clearPhotoCache);

  function loadSidebarState() {
    if (window.innerWidth <= 768) {
      adminSidebar.classList.remove('collapsed');
      sidebarToggleBtn.setAttribute('aria-expanded', String(adminSidebar.classList.contains('mobile-open')));
      return;
    }
    try {
      const collapsed = localStorage.getItem(SIDEBAR_KEY) === 'true';
      adminSidebar.classList.toggle('collapsed', collapsed);
      sidebarToggleBtn.setAttribute('aria-expanded', String(!collapsed));
    } catch (_) { /* ignore storage */ }
  }
  loadSidebarState();

  function closeMobileSidebar() {
    adminSidebar.classList.remove('mobile-open');
    sidebarBackdrop.classList.remove('open');
    if (window.innerWidth <= 768) sidebarToggleBtn.setAttribute('aria-expanded', 'false');
  }

  sidebarToggleBtn.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      const open = adminSidebar.classList.toggle('mobile-open');
      sidebarBackdrop.classList.toggle('open', open);
      sidebarToggleBtn.setAttribute('aria-expanded', String(open));
      return;
    }
    const collapsed = adminSidebar.classList.toggle('collapsed');
    sidebarToggleBtn.setAttribute('aria-expanded', String(!collapsed));
    try { localStorage.setItem(SIDEBAR_KEY, String(collapsed)); } catch (_) { /* ignore storage */ }
  });
  sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  const shortcutsModalCtrl = bindModal(shortcutsBackdrop, shortcutsModal, ['closeShortcutsBtn']);
  document.getElementById('shortcutsHelpBtn').addEventListener('click', shortcutsModalCtrl.open);

  const userActivityCtrl = bindModal(userActivityModalBackdrop, userActivityModal, ['closeUserActivityBtn', 'closeUserActivityFooterBtn']);
  const photoLightboxCtrl = bindModal(photoLightboxBackdrop, photoLightboxModal, ['closePhotoLightboxBtn'], () => {
    if (!viewDrawerBackdrop.classList.contains('hidden')) viewDrawerTrap.activate();
  });

  const viewDrawerTrap = createFocusTrap(viewDrawer, closeViewDrawer);
  function closeViewDrawer() {
    viewDrawerBackdrop.classList.add('hidden');
    activeDrawerStudent = null;
    drawerBlobUrl = null;
    if (drawerAvatarBtn) drawerAvatarBtn.disabled = true;
    viewDrawerTrap.deactivate();
  }
  document.getElementById('closeViewDrawerBtn').addEventListener('click', closeViewDrawer);
  viewDrawerBackdrop.addEventListener('click', (e) => { if (e.target === viewDrawerBackdrop) closeViewDrawer(); });

  if (drawerAvatarBtn) {
    drawerAvatarBtn.addEventListener('click', () => {
      if (!drawerBlobUrl) return;
      photoLightboxTitle.textContent = activeDrawerStudent ? `${activeDrawerStudent.name} — Photo` : 'Student Photo';
      photoLightboxImg.src = drawerBlobUrl;
      viewDrawerTrap.deactivate();
      photoLightboxCtrl.open();
    });
  }

  const editModalCtrl = bindModal(editModalBackdrop, editModal, ['closeEditModalBtn', 'cancelEditModalBtn'], (reopen) => {
    clearFieldErrors(editStudentForm);
    editingStudentId = null;
    if (reopen && returnToDrawerStudentId) {
      const rid = returnToDrawerStudentId;
      returnToDrawerStudentId = null;
      openStudentDrawer(rid);
    }
  });

  const createStuPwMeter = wirePasswordMeter(
    createStuPasswordInput, 'createStuStrengthBox', 'createStuStrengthLabel',
    ['createStuRuleLength', 'createStuRuleLetter', 'createStuRuleNumber', 'createStuRuleBonus']
  );
  wirePasswordToggle(createStuPasswordInput, document.getElementById('toggleCreateStuPwBtn'));

  const createStuModalCtrl = bindModal(createStudentModalBackdrop, createStudentModal, ['closeCreateStudentModalBtn', 'cancelCreateStudentModalBtn'], () => {
    createStudentForm.reset();
    clearFieldErrors(createStudentForm);
    createStudentAlert.classList.add('hidden');
    createStuPwMeter.reset();
  });
  function openCreateStudentModal() {
    clearFieldErrors(createStudentForm);
    createStudentAlert.classList.add('hidden');
    createStuPwMeter.reset();
    createStuModalCtrl.open();
  }
  document.getElementById('openCreateStudentBtn').addEventListener('click', openCreateStudentModal);
  document.getElementById('overviewCreateStuBtn').addEventListener('click', openCreateStudentModal);

  const facPwMeter = wirePasswordMeter(
    facPasswordInput, 'facStrengthBox', 'facStrengthLabel',
    ['facRuleLength', 'facRuleLetter', 'facRuleNumber', 'facRuleBonus']
  );
  wirePasswordToggle(facPasswordInput, document.getElementById('toggleFacPwBtn'));
  const facultyModalCtrl = bindModal(facultyModalBackdrop, facultyModal, ['closeFacultyModalBtn', 'cancelFacultyModalBtn'], () => {
    createFacultyForm.reset();
    clearFieldErrors(createFacultyForm);
    facultyAlert.classList.add('hidden');
    facPwMeter.reset();
  });
  function openFacultyModal() {
    clearFieldErrors(createFacultyForm);
    facultyAlert.classList.add('hidden');
    facPwMeter.reset();
    facultyModalCtrl.open();
  }
  document.getElementById('openCreateFacultyBtn').addEventListener('click', openFacultyModal);
  document.getElementById('overviewCreateFacBtn').addEventListener('click', openFacultyModal);

  const deleteModalCtrl = bindModal(deleteModalBackdrop, deleteModal, ['closeDeleteModalBtn', 'cancelDeleteBtn'], () => {
    if (pendingConfirm?.onCancel) pendingConfirm.onCancel();
    pendingConfirm = null;
  });
  function openConfirmModal(payload) {
    pendingConfirm = payload;
    deleteModalTitle.textContent = payload.title || 'Confirm Action';
    deleteConfirmMessage.textContent = payload.message;
    confirmDeleteBtn.className = `btn ${payload.danger ? 'btn-danger' : 'btn-primary'}`;
    confirmDeleteBtn.querySelector('.btn-label').textContent = payload.confirmText || 'Confirm';
    deleteModalCtrl.open();
  }

  wirePasswordToggle(document.getElementById('admCurPw'), document.getElementById('toggleAdmCurPwBtn'));
  wirePasswordToggle(document.getElementById('admNewPw'), document.getElementById('toggleAdmNewPwBtn'));
  wirePasswordToggle(document.getElementById('admConfPw'), document.getElementById('toggleAdmConfPwBtn'));
  const admPwMeter = wirePasswordMeter(
    document.getElementById('admNewPw'), 'admPwStrengthBox', 'admPwStrengthLabel',
    ['admPwRuleLength', 'admPwRuleLetter', 'admPwRuleNumber', 'admPwRuleBonus']
  );
  const pwModalCtrl = bindModal(pwModalBackdrop, pwModal, ['closePwModalBtn', 'cancelPwBtn'], () => {
    changePwModalForm.reset();
    clearFieldErrors(changePwModalForm);
    admPwMeter.reset();
  });
  document.getElementById('menuChangePwBtn').addEventListener('click', () => {
    userMenu.classList.add('hidden');
    pwModalCtrl.open();
  });
  document.getElementById('menuAdminProfileBtn')?.addEventListener('click', () => {
    userMenu.classList.add('hidden');
    switchSection('profile');
  });
  document.getElementById('sidebarProfileBtn')?.addEventListener('click', () => switchSection('profile'));
  document.getElementById('admProfChangePwBtn')?.addEventListener('click', pwModalCtrl.open);
  document.getElementById('admProfCopyEmailBtn')?.addEventListener('click', () => {
    if (currentAdmin) copyToClipboard(currentAdmin.email, 'Administrator email copied');
  });
  document.getElementById('adminIdPrintBtn')?.addEventListener('click', () => window.print());
  document.getElementById('admProfActRefreshBtn')?.addEventListener('click', () => loadAdminOwnActivity());

  async function loadAdminOwnActivity() {
    const tbody = document.getElementById('admProfileActivityBody');
    if (!tbody) return;
    try {
      const res = await apiRequest('/api/auth/activity');
      renderActivityRows(tbody, res.data?.items || [], { emptyColspan: 3 });
    } catch (err) {
      showToast(err.message || 'Could not load activity.', 'error');
    }
  }

  let currentAdminPhotoUrl = null;
  let currentAdminCoverId = null;

  function renderAllAdminAvatars(admin = currentAdmin) {
    if (!admin) return;
    const opts = { name: admin.name, photoUrl: currentAdminPhotoUrl };
    renderAvatar(document.getElementById('headerAvatarWrap'), { ...opts, sizeClass: 'avatar-sm' });
    renderAvatar(document.getElementById('sidebarAvatarWrap'), { ...opts, sizeClass: 'avatar-sm' });
    const covAv = document.getElementById('admCoverAvatarWrap');
    if (covAv) renderAvatar(covAv, { ...opts, sizeClass: 'avatar-xl', ring: true });
    const profAv = document.getElementById('admProfAvatarWrap');
    if (profAv) renderAvatar(profAv, { ...opts, sizeClass: 'avatar-lg', ring: true });
    const idAv = document.getElementById('admIdCardAvatarWrap');
    if (idAv) renderAvatar(idAv, { ...opts, sizeClass: 'avatar-lg', ring: true });
  }

  async function loadAdminPortrait(user) {
    if (!user?.hasPhoto) {
      currentAdminPhotoUrl = null;
      renderAllAdminAvatars(user);
      return;
    }
    const ver = user.photoUpdatedAt ? encodeURIComponent(user.photoUpdatedAt) : Date.now();
    try {
      const url = await fetchCachedPhoto(`/api/auth/profile/photo?v=${ver}`);
      currentAdminPhotoUrl = url || null;
    } catch (photoErr) {
      console.warn('Admin portrait unavailable:', photoErr);
      currentAdminPhotoUrl = null;
    }
    renderAllAdminAvatars(user);
  }

  const admCoverCtrl = mountCoverSystem({
    skylineContainers: [document.getElementById('admCoverSkylineWrap')],
    coverImgEls: [document.getElementById('admProfileCoverImg')],
    skeletonEl: document.getElementById('admCoverSkeleton'),
    openBtns: [document.getElementById('admChangeCoverBtn')],
    modalBackdrop: document.getElementById('coverPickerBackdrop'),
    modalEl: document.getElementById('coverPickerModal'),
    closeBtns: [document.getElementById('coverModalCloseBtn'), document.getElementById('coverCancelBtn')],
    applyBtn: document.getElementById('applyCoverBtn'),
    radioGrid: document.getElementById('coverRadioGrid'),
    emptyMsg: document.getElementById('coverEmptyState'),
    previewImg: document.getElementById('coverPreviewImg'),
    previewSkylineWrap: document.getElementById('coverPreviewSkyline'),
    previewLabel: document.getElementById('coverPreviewLabel'),
    apiRequest,
    fetchCachedPhoto,
    showToast,
    setButtonLoading,
    endpointPutCover: '/api/auth/profile/cover',
    getCurrentCoverId: () => currentAdminCoverId,
    onCoverUpdated: (nextId) => {
      currentAdminCoverId = nextId || null;
      if (currentAdmin) currentAdmin.coverImageId = currentAdminCoverId;
    },
    prefix: 'admCoverPicker',
  });

  wireUserPhotoUpload({
    inputEl: document.getElementById('admPhotoInput'),
    triggerBtns: [document.getElementById('admCoverCameraBtn')],
    apiRequest,
    clearPhotoCache,
    showToast,
    onUploaded: async (data) => {
      if (currentAdmin) {
        currentAdmin.hasPhoto = Boolean(data?.hasPhoto ?? true);
        currentAdmin.photoUpdatedAt = data?.photoUpdatedAt || new Date().toISOString();
      }
      await loadAdminPortrait(currentAdmin);
    },
  });

  function hydrateAdminIdentity(admin) {
    currentAdmin = admin;
    const firstName = getGreetingName(admin.name || 'Admin');
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    document.getElementById('overviewHeading').textContent = `${greet}, ${firstName}`;
    document.getElementById('headerUserName').textContent = admin.name;
    document.getElementById('menuUserName').textContent = admin.name;
    document.getElementById('menuUserEmail').textContent = `${admin.role} · ${admin.email}`;
    document.getElementById('sidebarUserName').textContent = admin.name;

    const profName = document.getElementById('admProfName');
    if (profName) {
      const statusStr = admin.isActive ? 'Active' : 'Inactive';
      profName.textContent = admin.name;
      document.getElementById('admProfEmail').textContent = admin.email;
      document.getElementById('admProfJoined').textContent = formatDate(admin.createdAt);
      document.getElementById('admProfNameInput').value = admin.name || '';
      const statusBadge = document.getElementById('admProfStatusBadge');
      statusBadge.textContent = statusStr;
      statusBadge.className = `badge ${admin.isActive ? 'badge-active' : 'badge-inactive'}`;

      const covName = document.getElementById('admCoverName');
      if (covName) covName.textContent = admin.name;
      const covEmail = document.getElementById('admCoverEmailText');
      if (covEmail) covEmail.textContent = admin.email;
      const covStatus = document.getElementById('admCoverStatusBadge');
      if (covStatus) {
        covStatus.textContent = statusStr;
        covStatus.className = `badge ${admin.isActive ? 'badge-active' : 'badge-inactive'}`;
      }

      document.getElementById('admIdCardName').textContent = admin.name;
      document.getElementById('admIdCardEmail').textContent = admin.email;
      document.getElementById('admIdCardIssued').textContent = `Issued: ${formatDate(admin.createdAt)}`;
      const idTag = document.getElementById('admIdCardStatusTag');
      idTag.textContent = statusStr;
      idTag.className = `badge ${admin.isActive ? 'badge-active' : 'badge-inactive'}`;

      const qrWrap = document.getElementById('adminIdQrWrap');
      if (qrWrap && window.SIMSQr) {
        clearEl(qrWrap);
        const qrText = [
          'SIMS ADMIN ID',
          `Name: ${admin.name || '-'}`,
          'Role: Administrator',
          `Email: ${admin.email || '-'}`,
          'Access: Full Governance',
          `Status: ${statusStr}`,
        ].join('\n');
        qrWrap.appendChild(window.SIMSQr.renderSvgElement(qrText, { label: `QR code for ${admin.name}` }));
      }
    }
    renderAllAdminAvatars(admin);
  }

  const admProfileForm = document.getElementById('admProfileForm');
  const admProfSaveBtn = document.getElementById('admProfSaveBtn');
  if (admProfileForm) {
    admProfileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFieldErrors(admProfileForm);
      const nextName = admProfileForm.name.value.trim();
      if (nextName.length < 2 || nextName.length > 100) {
        showFieldErrors(admProfileForm, { name: 'Full name must be between 2 and 100 characters' });
        triggerShake(admProfileForm);
        return;
      }
      setButtonLoading(admProfSaveBtn, true, 'Saving...', 'Save Name');
      try {
        const res = await apiRequest('/api/auth/profile', { method: 'PUT', body: { name: nextName } });
        hydrateAdminIdentity(res.data.user);
        showToast('Administrator name updated.', 'success');
      } catch (err) {
        if (err.errors) showFieldErrors(admProfileForm, err.errors);
        showToast(err.message || 'Could not update profile.', 'error');
      } finally {
        setButtonLoading(admProfSaveBtn, false, 'Saving...', 'Save Name');
      }
    });
  }

  // Mark affected tabs dirty and reload what is currently relevant
  function markDirtyAndSync(...names) {
    names.forEach((n) => dirtySections.add(n));
    const tasks = [loadStats(), loadOverviewActivityFeed()];
    if (names.includes(currentSection) && currentSection !== 'overview') {
      tasks.push(ensureSectionLoaded(currentSection, true));
    }
    if (currentSection === 'export') {
      tasks.push(refreshExportEstimate());
    }
    return Promise.all(tasks);
  }

  async function ensureSectionLoaded(name, force = false) {
    if (!force && !dirtySections.has(name)) return;
    dirtySections.delete(name);
    if (name === 'students') await loadStudents();
    else if (name === 'users') await loadUsers();
    else if (name === 'faculty') await loadFacultyGrid();
    else if (name === 'results') await loadAdminResults();
    else if (name === 'services') await loadAdminServices();
    else if (name === 'fees') await loadAdminFees();
    else if (name === 'calendar') await loadAdminCalendar();
    else if (name === 'events') await loadAdminEvents();
    else if (name === 'mentors') await loadAdminMentors();
    else if (name === 'showcase') await loadAdminShowcase();
    else if (name === 'campusShowcase') await loadCampusShowcase();
    else if (name === 'securityLog') await loadSecurityLog();
    else if (name === 'profile') await loadAdminOwnActivity();
  }

  function switchSection(name, { updateHash = true } = {}) {
    const target = sections[name] ? name : 'overview';
    const changed = currentSection !== target;
    currentSection = target;
    Object.entries(sections).forEach(([k, el]) => {
      el.classList.toggle('hidden', k !== target);
      if (k !== target) el.classList.remove('cmd-section-enter');
    });
    const activeEl = sections[target];
    if (activeEl && changed) {
      activeEl.classList.remove('cmd-section-enter');
      void activeEl.offsetWidth;
      activeEl.classList.add('cmd-section-enter');
    }
    document.querySelectorAll('#adminSidebar .sidebar-link').forEach((btn) => {
      const active = btn.dataset.nav === target;
      btn.classList.toggle('active', active);
      if (!active && document.activeElement === btn) btn.blur();
    });

    const [crumb, title] = SECTION_TITLES[target];
    document.getElementById('topBreadcrumb').textContent = crumb;
    document.getElementById('topPageTitle').textContent = title;
    closeMobileSidebar();
    if (updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }

    if (target === 'overview' && dirtySections.has('overview')) {
      dirtySections.delete('overview');
      Promise.all([loadStats(), loadOverviewActivityFeed()]);
    } else if (target === 'export') {
      refreshExportEstimate();
    } else if (target === 'announcements') {
      markAnnouncementsSeen();
      renderBellList(cachedAnnouncements);
    } else {
      ensureSectionLoaded(target);
    }
  }

  async function refreshCurrentSection(announce = false) {
    clearPhotoCache();
    if (currentSection === 'overview') await Promise.all([loadStats(), loadOverviewActivityFeed()]);
    else if (currentSection === 'announcements') await loadAnnouncements();
    else if (currentSection === 'campusShowcase') await loadCampusShowcase();
    else if (currentSection === 'export') await refreshExportEstimate();
    else await ensureSectionLoaded(currentSection, true);
    if (announce) showToast(`${SECTION_TITLES[currentSection][0]} refreshed.`, 'success');
  }

  window.addEventListener('hashchange', () => {
    const hashSection = window.location.hash.replace(/^#/, '');
    if (sections[hashSection] && hashSection !== currentSection) {
      switchSection(hashSection, { updateHash: false });
    }
  });

  document.querySelectorAll('#adminSidebar .sidebar-link').forEach((btn) => {
    btn.addEventListener('click', () => switchSection(btn.dataset.nav));
  });
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => switchSection(btn.dataset.jump));
  });
  document.getElementById('viewAllStudentsBtn').addEventListener('click', () => switchSection('students'));
  document.getElementById('bellManageAnnBtn').addEventListener('click', () => {
    bellPopover.classList.add('hidden');
    switchSection('announcements');
  });
  document.getElementById('logoutBtn').addEventListener('click', performLogout);
  document.getElementById('sidebarLogoutBtn').addEventListener('click', performLogout);
  if (adminHealthPill) adminHealthPill.addEventListener('click', () => switchSection('securityLog'));

  initHeaderMenus({
    bellBtn, bellPopover, bellList, bellBadge, userBtn: userMenuBtn, userMenu,
    onBellOpen: () => { markAnnouncementsSeen(); renderBellList(cachedAnnouncements); },
  });

  let gChordPending = false;
  let gChordTimer = null;
  const G_JUMP_MAP = {
    o: 'overview',
    s: 'students',
    u: 'users',
    f: 'faculty',
    r: 'results',
    v: 'services',
    b: 'fees',
    k: 'calendar',
    e: 'events',
    m: 'mentors',
    a: 'announcements',
    h: 'showcase',
    c: 'campusShowcase',
    x: 'export',
    l: 'securityLog',
    p: 'profile',
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (openKebabMenu) { const trigger = openKebabTrigger; closeAllKebabs(); if (trigger) trigger.focus(); }
      if (adminSidebar.classList.contains('mobile-open')) { closeMobileSidebar(); sidebarToggleBtn.focus(); }
      return;
    }

    const activeEl = document.activeElement;
    const isSelect = activeEl?.tagName === 'SELECT';
    const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);

    if (!viewDrawerBackdrop.classList.contains('hidden') && photoLightboxBackdrop.classList.contains('hidden') && !isTyping) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepAdmDrawer(-1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepAdmDrawer(1); return; }
    }

    if (isTyping || document.querySelector('.backdrop:not(.hidden)') || e.ctrlKey || e.metaKey || e.altKey) return;

    if (gChordPending && !isSelect) {
      gChordPending = false;
      clearTimeout(gChordTimer);
      const dest = G_JUMP_MAP[e.key.toLowerCase()];
      if (dest) {
        e.preventDefault();
        if (activeEl?.closest('#adminSidebar')) activeEl.blur();
        switchSection(dest);
      }
      return;
    }

    if (e.key === 'g' && !isSelect) {
      gChordPending = true;
      gChordTimer = setTimeout(() => { gChordPending = false; }, 900);
    } else if (e.key === '/') {
      e.preventDefault();
      const inputMap = {
        users: 'usrSearchInput',
        faculty: 'facSearchInput',
        announcements: 'annSearchInput',
        securityLog: 'secLogSearchInput',
        export: 'expSearch',
      };
      if (!inputMap[currentSection] && currentSection !== 'students') switchSection('students');
      const targetInput = document.getElementById(inputMap[currentSection] || 'stuSearchInput');
      if (targetInput) {
        const blockSlash = (ev) => { if (ev.data === '/') ev.preventDefault(); };
        targetInput.addEventListener('beforeinput', blockSlash, { once: true });
        setTimeout(() => targetInput.removeEventListener('beforeinput', blockSlash), 40);
        targetInput.focus();
      }
    } else if (e.key === '?') {
      e.preventDefault();
      shortcutsModalCtrl.open();
    } else if (e.key === 'r') {
      e.preventDefault();
      refreshCurrentSection(true);
    }
  });

  function bindInteractiveCard(id, handler) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(); } });
  }

  const syncUserRoleSegmented = wireSegmented('#userRoleSegmented .seg-btn', 'urole', (roleVal) => {
    userState.role = roleVal;
    userState.page = 1;
    loadUsers();
  });
  const syncStuStatusSegmented = wireSegmented('#stuStatusSegmented .seg-btn', 'stustatus', (statusVal) => {
    studentState.isActive = statusVal;
    if (studentFilterForm.isActive) studentFilterForm.isActive.value = statusVal;
    studentState.page = 1;
    loadStudents();
  });
  const syncSecLogSegmented = wireSegmented('#secLogSegmented .seg-btn', 'lstatus', (statusVal) => {
    secLogState.status = statusVal;
    secLogState.page = 1;
    loadSecurityLog();
  });
  const syncAnnAudSegmented = wireSegmented('#annAudienceSegmented .seg-btn', 'annAud', (audVal) => {
    annFilter.audience = audVal;
    renderAdminAnnouncements(cachedAnnouncements);
  });

  bindInteractiveCard('kpiCardStudents', () => switchSection('students'));
  bindInteractiveCard('kpiCardFaculty', () => switchSection('faculty'));
  bindInteractiveCard('kpiCardActive', () => switchSection('users'));
  bindInteractiveCard('kpiCardRecent', () => {
    studentState.sort = 'newest';
    studentState.page = 1;
    resetSortHeaders();
    dirtySections.delete('students');
    switchSection('students');
    loadStudents();
  });
  bindInteractiveCard('kpiCardFailed24h', () => {
    secLogState.status = 'failed';
    secLogState.page = 1;
    syncSecLogSegmented('failed');
    loadSecurityLog();
  });

  [['legendActiveBtn', 'true'], ['legendInactiveBtn', 'false']].forEach(([id, val]) => {
    document.getElementById(id).addEventListener('click', () => {
      syncUserRoleSegmented('');
      userState.role = '';
      userState.isActive = val;
      userFilterForm.isActive.value = val;
      userState.page = 1;
      dirtySections.delete('users');
      switchSection('users');
      loadUsers();
    });
  });

  if (stuSelectedBadge) {
    stuSelectedBadge.addEventListener('click', () => {
      if (stuBulkBar && !stuBulkBar.classList.contains('hidden')) stuBulkBar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  [
    ['drawerCopyRegBtn', 'registrationNo', 'Registration no. copied'],
    ['drawerCopyEmailBtn', 'email', 'Email copied'],
    ['drawerCopyPhoneBtn', 'phone', 'Phone copied'],
  ].forEach(([id, key, label]) => {
    document.getElementById(id).addEventListener('click', () => {
      if (activeDrawerStudent?.[key]) copyToClipboard(activeDrawerStudent[key], label);
    });
  });

  document.getElementById('opsServicesCard')?.addEventListener('click', () => {
    if (admSvcStatusFilter) admSvcStatusFilter.value = 'pending';
    dirtySections.delete('services');
    switchSection('services');
    loadAdminServices();
  });
  document.getElementById('opsFeeCard')?.addEventListener('click', () => switchSection('fees'));
  document.getElementById('opsMentorsCard')?.addEventListener('click', () => switchSection('mentors'));
  document.getElementById('opsEventsCard')?.addEventListener('click', () => switchSection('events'));

  document.getElementById('drawerPubResultBtn')?.addEventListener('click', async () => {
    const target = activeDrawerStudent;
    if (!target) return;
    closeViewDrawer();
    switchSection('results');
    await loadAdminResults();
    if (admResStudent) admResStudent.value = String(target.id || target._id);
    document.getElementById('admResCode')?.focus();
  });

  document.getElementById('drawerIssueFeeBtn')?.addEventListener('click', async () => {
    const target = activeDrawerStudent;
    if (!target) return;
    closeViewDrawer();
    switchSection('fees');
    await loadAdminFees();
    if (admFeeStudent) admFeeStudent.value = String(target.id || target._id);
    document.getElementById('admFeeTitle')?.focus();
  });

  document.getElementById('drawerEditBtn').addEventListener('click', () => {
    const target = activeDrawerStudent;
    if (!target) return;
    returnToDrawerStudentId = target.id;
    closeViewDrawer();
    openEditModal(target);
  });
  document.getElementById('drawerToggleStatusBtn').addEventListener('click', () => {
    const target = activeDrawerStudent;
    if (!target?.userId) return;
    returnToDrawerStudentId = target.id;
    closeViewDrawer();
    openConfirmModal({
      type: 'toggle-status',
      userId: target.userId,
      nextActive: !target.isActive,
      title: `${target.isActive ? 'Deactivate' : 'Activate'} Student`,
      message: `${target.isActive ? 'Deactivate' : 'Activate'} account for "${target.name}"?`,
      confirmText: target.isActive ? 'Deactivate' : 'Activate',
      danger: target.isActive,
      onCancel: () => {
        if (returnToDrawerStudentId) {
          const rid = returnToDrawerStudentId;
          returnToDrawerStudentId = null;
          openStudentDrawer(rid);
        }
      },
    });
  });
  document.getElementById('drawerDeleteBtn').addEventListener('click', () => {
    const target = activeDrawerStudent;
    if (!target) return;
    returnToDrawerStudentId = null;
    closeViewDrawer();
    openConfirmModal({
      type: 'delete-student',
      id: target.id,
      title: 'Delete Student Account',
      message: `Permanently delete "${target.name}" (${target.registrationNo}) and their login credentials?`,
      confirmText: 'Delete Permanently',
      danger: true,
    });
  });

  wireSegmented('#drawerTabs .seg-btn', 'dtab', (tab) => {
    document.getElementById('drawerTabDetails').classList.toggle('hidden', tab !== 'details');
    document.getElementById('drawerTabAccount').classList.toggle('hidden', tab !== 'account');
    document.getElementById('drawerTabActivity').classList.toggle('hidden', tab !== 'activity');
  });

  async function openUserActivityModal(user) {
    userActivityUserMeta.textContent = `${user.name} · ${user.email} (${user.role})`;
    clearEl(userActivityList);
    userActivityList.appendChild(dom('div', { className: 'card-subtitle', text: 'Loading recent login activity...' }));
    userActivityCtrl.open();
    try {
      const res = await apiRequest(`/api/admin/users/${user.id}/activity`);
      renderActivityRows(userActivityList, res.data?.items || [], {
        emptyMsg: 'No sign-in records for this user yet.',
      });
    } catch (err) {
      clearEl(userActivityList);
      userActivityList.appendChild(buildEmptyState({
        icon: 'alert',
        title: 'Could not load activity',
        message: err.message || 'Unable to fetch login activity.',
      }));
    }
  }

  function renderSparkline(svgId, values, strokeColor) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    clearEl(svg);
    const pts = values?.length ? values : [0, 0, 0, 0];
    const max = Math.max(...pts, 1);
    const coords = pts.map((v, i) => `${(pts.length === 1 ? 60 : (i / (pts.length - 1)) * 116 + 2).toFixed(1)},${(28 - (v / max) * 24).toFixed(1)}`);
    svg.appendChild(svgEl('polyline', {
      fill: 'none', stroke: strokeColor, 'stroke-width': 2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', points: coords.join(' '),
    }));
  }

  function renderRegLineChart(days) {
    const svg = document.getElementById('regLineSvg');
    const labelsEl = document.getElementById('regLineLabels');
    const summaryEl = document.getElementById('regChartSummary');
    const tooltipEl = document.getElementById('regLineTooltip');
    if (!svg || !labelsEl) return;
    clearEl(svg);
    clearEl(labelsEl);
    if (tooltipEl) tooltipEl.classList.add('hidden');

    const pts = Array.isArray(days) ? days : [];
    const total = pts.reduce((sum, p) => sum + (p.count || 0), 0);
    if (summaryEl) summaryEl.textContent = `${total} verified student sign-ups across window`;

    const w = 420; const h = 150; const padX = 28; const padR = 14; const padY = 16;
    const rawMax = Math.max(...pts.map((p) => p.count || 0), 0);
    const maxVal = Math.max(rawMax, 1);
    drawChartAxes(svg, w, h, padX, padR, padY, maxVal);
    if (pts.length === 0) return;

    const plotW = w - padX - padR;
    const coords = pts.map((p, i) => [
      pts.length === 1 ? padX + plotW / 2 : padX + (i / (pts.length - 1)) * plotW,
      h - padY - ((p.count || 0) / maxVal) * (h - padY * 2),
    ]);
    const areaPts = [
      `${coords[0][0].toFixed(1)},${(h - padY).toFixed(1)}`,
      ...coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`),
      `${coords[coords.length - 1][0].toFixed(1)},${(h - padY).toFixed(1)}`,
    ];
    svg.appendChild(svgEl('polygon', { fill: 'rgba(6, 182, 212, 0.14)', points: areaPts.join(' ') }));
    svg.appendChild(svgEl('polyline', {
      fill: 'none', stroke: '#06b6d4', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      points: coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
    }));

    if (rawMax === 0) {
      const txt = svgEl('text', { x: padX + plotW / 2, y: h / 2, 'text-anchor': 'middle', class: 'cmd-axis-text' });
      txt.textContent = 'No sign-ups recorded in this window';
      svg.appendChild(txt);
    } else {
      coords.forEach(([cx, cy], idx) => {
        if ((pts[idx].count || 0) > 0) svg.appendChild(svgEl('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 2.5, fill: '#06b6d4' }));
      });
    }

    const hoverGuide = svgEl('line', { y1: padY, y2: h - padY, stroke: '#f59e0b', 'stroke-width': 1, 'stroke-dasharray': '3 3', class: 'hidden' });
    svg.appendChild(hoverGuide);
    const last = coords[coords.length - 1];
    const dot = svgEl('circle', { cx: last[0].toFixed(1), cy: last[1].toFixed(1), r: 4, fill: '#f59e0b' });
    svg.appendChild(dot);

    const slotW = plotW / Math.max(pts.length, 1);
    pts.forEach((p, idx) => {
      const [cx, cy] = coords[idx];
      const hit = svgEl('rect', {
        x: (cx - slotW / 2).toFixed(1), y: padY, width: Math.max(10, slotW).toFixed(1), height: h - padY * 2,
        fill: 'transparent', tabindex: 0, class: 'cmd-chart-hit', 'aria-label': `${p.date}: ${p.count || 0} sign-ups`,
      });
      const showTip = () => {
        dot.setAttribute('cx', cx.toFixed(1));
        dot.setAttribute('cy', cy.toFixed(1));
        hoverGuide.setAttribute('x1', cx.toFixed(1));
        hoverGuide.setAttribute('x2', cx.toFixed(1));
        hoverGuide.classList.remove('hidden');
        if (tooltipEl) {
          tooltipEl.textContent = `${p.date} · ${p.count || 0} sign-up${p.count === 1 ? '' : 's'}`;
          tooltipEl.classList.remove('hidden');
        }
      };
      const hideTip = () => {
        dot.setAttribute('cx', last[0].toFixed(1));
        dot.setAttribute('cy', last[1].toFixed(1));
        hoverGuide.classList.add('hidden');
        if (tooltipEl) tooltipEl.classList.add('hidden');
      };
      hit.addEventListener('mouseenter', showTip);
      hit.addEventListener('focus', showTip);
      hit.addEventListener('mouseleave', hideTip);
      hit.addEventListener('blur', hideTip);
      svg.appendChild(hit);
    });

    [pts[0].date, pts[Math.floor(pts.length / 2)].date, pts[pts.length - 1].date].forEach((lbl) => {
      labelsEl.appendChild(dom('span', { text: lbl.slice(5) }));
    });
  }

  async function loadOverviewActivityFeed() {
    if (!overviewActivityFeed) return;
    try {
      const daysVal = overviewRangeSelect ? overviewRangeSelect.value : '14';
      const res = await apiRequest(`/api/admin/activity?limit=6&days=${daysVal}`);
      const items = res.data?.items || [];
      clearEl(overviewActivityFeed);
      if (items.length === 0) {
        overviewActivityFeed.appendChild(buildEmptyState({ icon: 'activity', title: 'No recent events', message: 'Sign-in telemetry appears as users authenticate.' }));
        return;
      }
      items.forEach((ev) => {
        overviewActivityFeed.appendChild(
          dom('button', {
            type: 'button',
            className: 'timeline-item cmd-recent-btn',
            attrs: { 'aria-label': `Inspect security log for ${ev.email}` },
            on: {
              click: () => {
                if (secLogSearchInput) secLogSearchInput.value = ev.email;
                secLogState.search = ev.email;
                secLogState.page = 1;
                dirtySections.add('securityLog');
                switchSection('securityLog');
              },
            },
          },
            dom('div', {},
              dom('strong', { text: ev.email }),
              dom('div', { className: 'card-subtitle mono', text: `${ev.ipAddress || 'unknown'} · ${formatRelativeTime(ev.loginTime)}` })
            ),
            dom('span', { className: `badge ${ev.status === 'success' ? 'badge-active' : 'badge-inactive'}`, text: ev.status })
          )
        );
      });
    } catch (_) {
      clearEl(overviewActivityFeed);
      overviewActivityFeed.appendChild(buildEmptyState({ icon: 'alert', title: 'Activity unavailable', message: 'Unable to fetch recent login events.' }));
    }
  }

  function applyStatsWindow() {
    if (!cachedStats) return;
    const win = Number.parseInt(overviewRangeSelect ? overviewRangeSelect.value : '14', 10) || 14;
    const titleEl = document.getElementById('regChartTitle');
    if (titleEl) titleEl.textContent = `Registrations (${win} Days)`;
    const allDays = cachedStats.registrationsByDay || [];
    renderRegLineChart(win < allDays.length ? allDays.slice(allDays.length - win) : allDays);
  }

  if (overviewRangeSelect) {
    overviewRangeSelect.addEventListener('change', () => {
      applyStatsWindow();
      loadOverviewActivityFeed();
      overviewRangeSelect.blur();
    });
  }
  bindRefreshButton(overviewRefreshBtn, async () => {
    clearPhotoCache();
    await Promise.all([loadStats(), loadOverviewActivityFeed()]);
    showToast('Overview refreshed.', 'success');
  });

  function formatDelta(elId, delta) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = `${delta > 0 ? '+' : ''}${delta} vs prev 7d`;
    el.className = `delta-text ${delta > 0 ? 'delta-up' : delta < 0 ? 'delta-down' : ''}`;
  }

  async function loadStats() {
    try {
      const res = await apiRequest('/api/admin/stats');
      const stats = res.data;
      cachedStats = stats;

      if (overviewUpdatedAt) {
        overviewUpdatedAt.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }
      syncFailedAlerts(stats.failedLogins24h || 0);

      if (departmentDatalist) {
        clearEl(departmentDatalist);
        (stats.departments || []).forEach((d) => departmentDatalist.appendChild(dom('option', { value: d })));
      }

      animateCountUp(document.getElementById('statTotalStudents'), stats.totalStudents);
      animateCountUp(document.getElementById('statTotalFaculty'), stats.totalFaculty);
      animateCountUp(document.getElementById('statActiveUsers'), stats.activeUsers);
      animateCountUp(document.getElementById('statRecent7d'), stats.recentRegistrations7d);
      document.getElementById('statInactiveSub').textContent = `${stats.inactiveUsers} inactive`;

      const ops = stats.operationsSummary || {};
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt('opsPendingSvcVal', String(ops.pendingServices || 0));
      setTxt('opsSubmittedFeeVal', String(ops.submittedFees || 0));
      setTxt('opsDueBadge', `${formatINR(ops.balanceDueTotal || 0)} due`);
      setTxt('opsOpenInqVal', String(ops.openInquiries || 0));
      setTxt('opsActiveMentorBadge', `${ops.activeMentors || 0} mentor${ops.activeMentors === 1 ? '' : 's'}`);
      setTxt('opsOpenEventsVal', String(ops.upcomingEvents || 0));
      setTxt('opsResultsCountBadge', `${ops.publishedResults || 0} result${ops.publishedResults === 1 ? '' : 's'}`);

      if (sidebarSvcPendingBadge) {
        sidebarSvcPendingBadge.textContent = String(ops.pendingServices || 0);
        sidebarSvcPendingBadge.classList.toggle('hidden', (ops.pendingServices || 0) <= 0);
      }
      if (sidebarFeeVerifyBadge) {
        sidebarFeeVerifyBadge.textContent = String(ops.submittedFees || 0);
        sidebarFeeVerifyBadge.classList.toggle('hidden', (ops.submittedFees || 0) <= 0);
      }
      if (sidebarMentorOpenBadge) {
        sidebarMentorOpenBadge.textContent = String(ops.openInquiries || 0);
        sidebarMentorOpenBadge.classList.toggle('hidden', (ops.openInquiries || 0) <= 0);
      }

      const prev = stats.previousPeriod || {};
      formatDelta('deltaStudents', prev.studentsDelta7d || 0);
      formatDelta('deltaFaculty', prev.facultyDelta7d || 0);
      formatDelta('deltaRecent7d', prev.studentsDelta7d || 0);

      const dayCounts = (stats.registrationsByDay || []).map((d) => d.count);
      const cumCounts = dayCounts.reduce((acc, v) => { acc.push((acc.length ? acc[acc.length - 1] : 0) + v); return acc; }, []);
      renderSparkline('sparkStudents', cumCounts, '#f59e0b');
      renderSparkline('sparkFaculty', [prev.facultyPrev7d || 0, prev.facultyLast7d || 0, stats.totalFaculty], '#f59e0b');
      renderSparkline('sparkActive', [stats.inactiveUsers, stats.activeUsers], '#f59e0b');
      renderSparkline('sparkRecent', dayCounts, '#f59e0b');
      applyStatsWindow();

      const totalAcc = stats.activeUsers + stats.inactiveUsers;
      const activePct = totalAcc > 0 ? Math.round((stats.activeUsers / totalAcc) * 100) : 0;
      const circ = 2 * Math.PI * 16;
      const donutCircle = document.getElementById('donutActiveCircle');
      donutCircle.style.strokeDasharray = `${circ}`;
      donutCircle.style.strokeDashoffset = `${circ}`;
      observeOnce(document.getElementById('statusDonutSvg'), () => {
        donutCircle.style.strokeDashoffset = `${circ * (1 - activePct / 100)}`;
      });
      document.getElementById('donutActiveLabel').textContent = `${stats.activeUsers} (${activePct}%)`;
      document.getElementById('donutInactiveLabel').textContent = `${stats.inactiveUsers} (${totalAcc > 0 ? 100 - activePct : 0}%)`;

      const chartEl = document.getElementById('deptBarChart');
      const summaryEl = document.getElementById('deptChartSummary');
      clearEl(chartEl);
      const depts = stats.studentsByDepartment || [];
      if (depts.length === 0) {
        summaryEl.textContent = 'No student department counts available.';
        chartEl.appendChild(buildEmptyState({ icon: 'chart', title: 'No department data yet', message: 'Department distribution appears as students register.' }));
      } else {
        const totalInChart = depts.reduce((s, d) => s + d.count, 0) || 1;
        const maxCount = Math.max(...depts.map((d) => d.count), 1);
        summaryEl.textContent = depts.map((d) => `${d.department}: ${d.count}`).join(', ');
        depts.forEach((d, idx) => {
          const pct = Math.round((d.count / totalInChart) * 100);
          const barW = Math.max(8, Math.round((d.count / maxCount) * 100));
          const fill = dom('div', { className: `bar-fill bar-c${idx % 8}` });
          fill.style.width = '0%';
          observeOnce(fill, () => { fill.style.width = `${barW}%`; });

          chartEl.appendChild(
            dom('button', {
              type: 'button',
              className: 'dept-bar-btn',
              attrs: { 'aria-label': `Filter students by ${d.department} (${d.count})` },
              on: {
                click: () => {
                  studentFilterForm.department.value = d.department;
                  studentState.department = d.department;
                  studentState.page = 1;
                  dirtySections.delete('students');
                  switchSection('students');
                  loadStudents();
                },
              },
            },
              dom('div', { className: 'bar-row-head' }, dom('span', { text: d.department }), dom('span', { className: 'mono', text: `${d.count} (${pct}%)` })),
              dom('div', { className: 'bar-track' }, fill)
            )
          );
        });
      }

      const recentEl = document.getElementById('recentRegList');
      clearEl(recentEl);
      const recent = stats.recentRegistrations || [];
      if (recent.length === 0) {
        recentEl.appendChild(buildEmptyState({ icon: 'users', title: 'No recent registrations', message: 'New student sign-ups will appear here.' }));
      } else {
        recent.forEach((r) => {
          const av = dom('span');
          renderAvatar(av, { name: r.name, sizeClass: 'avatar-sm' });
          recentEl.appendChild(
            dom('button', { type: 'button', className: 'timeline-item cmd-recent-btn', on: { click: () => openStudentDrawer(r.id) } },
              dom('div', { className: 'user-cell' }, av,
                dom('div', {},
                  dom('strong', { text: r.name }),
                  dom('div', { className: 'card-subtitle mono', text: `${r.registrationNo} · ${r.department} (Yr ${r.year})` })
                )
              ),
              dom('span', { className: 'eyebrow mono timeline-time', text: formatRelativeTime(r.createdAt) })
            )
          );
        });
        applyStagger(recentEl);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load admin statistics.', 'error');
    }
  }

  function updateAdmDrawerNav(studentId) {
    if (!admDrawerPrevBtn || !admDrawerNextBtn || !admDrawerPosLabel) return;
    const idx = currentStudentPageItems.findIndex((item) => (item.id || item._id) === studentId);
    if (idx === -1 || currentStudentPageItems.length <= 1) {
      admDrawerPrevBtn.disabled = true;
      admDrawerNextBtn.disabled = true;
      admDrawerPosLabel.textContent = idx === -1 ? 'Profile' : '1 of 1';
      return;
    }
    admDrawerPrevBtn.disabled = idx <= 0;
    admDrawerNextBtn.disabled = idx >= currentStudentPageItems.length - 1;
    admDrawerPosLabel.textContent = `${idx + 1} of ${currentStudentPageItems.length}`;
  }

  function stepAdmDrawer(delta) {
    if (!activeDrawerStudent) return;
    const currentId = activeDrawerStudent.id || activeDrawerStudent._id;
    const idx = currentStudentPageItems.findIndex((item) => (item.id || item._id) === currentId);
    const target = idx !== -1 ? currentStudentPageItems[idx + delta] : null;
    if (target) openStudentDrawer(target.id || target._id);
  }
  if (admDrawerPrevBtn) admDrawerPrevBtn.addEventListener('click', () => stepAdmDrawer(-1));
  if (admDrawerNextBtn) admDrawerNextBtn.addEventListener('click', () => stepAdmDrawer(1));

  async function openStudentDrawer(studentId) {
    try {
      const res = await apiRequest(`/api/students/${studentId}`);
      const s = res.data;
      activeDrawerStudent = s;
      updateAdmDrawerNav(s.id || studentId);

      const textFields = {
        viewDrawerName: s.name || '-',
        viewDrawerRegNo: s.registrationNo || '-',
        viewDrawerEmail: s.email || '-',
        viewDrawerDept: s.department || '-',
        viewDrawerYear: s.year ? `Year ${s.year}` : '-',
        viewDrawerPhone: s.phone || '-',
        viewDrawerAddress: s.address || 'Not provided',
        viewDrawerRole: s.role || 'student',
        viewDrawerStatus: s.isActive ? 'Active' : 'Deactivated',
        viewDrawerCreated: formatDate(s.createdAt),
      };
      Object.entries(textFields).forEach(([id, val]) => { document.getElementById(id).textContent = val; });

      const badge = document.getElementById('viewDrawerBadge');
      badge.textContent = s.isActive ? 'Active' : 'Inactive';
      badge.className = `badge ${s.isActive ? 'badge-active' : 'badge-inactive'}`;

      const toggleLabel = document.querySelector('#drawerToggleStatusBtn span');
      if (toggleLabel) toggleLabel.textContent = s.isActive ? 'Deactivate' : 'Activate';

      const lastLoginEl = document.getElementById('viewDrawerLastLogin');
      if (lastLoginEl) lastLoginEl.textContent = 'Checking...';

      drawerBlobUrl = null;
      if (drawerAvatarBtn) drawerAvatarBtn.disabled = true;
      const avWrap = document.getElementById('viewDrawerAvatarWrap');
      renderAvatar(avWrap, { name: s.name, photoUrl: null, sizeClass: 'avatar-lg', ring: true });

      document.querySelectorAll('#drawerTabs .seg-btn').forEach((b) => {
        const active = b.dataset.dtab === 'details';
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.getElementById('drawerTabDetails').classList.remove('hidden');
      document.getElementById('drawerTabAccount').classList.add('hidden');
      document.getElementById('drawerTabActivity').classList.add('hidden');

      viewDrawerBackdrop.classList.remove('hidden');
      viewDrawerTrap.activate();

      if (s.hasPhoto) {
        fetchCachedPhoto(`/api/students/${s.id}/photo`).then((url) => {
          if (url && activeDrawerStudent?.id === s.id) {
            drawerBlobUrl = url;
            if (drawerAvatarBtn) drawerAvatarBtn.disabled = false;
            renderAvatar(avWrap, { name: s.name, photoUrl: url, sizeClass: 'avatar-lg', ring: true });
          }
        }).catch((photoErr) => console.warn('Student drawer photo unavailable:', s.id, photoErr));
      }

      const actEl = document.getElementById('drawerTabActivity');
      clearEl(actEl);
      if (s.userId) {
        apiRequest(`/api/admin/users/${s.userId}/activity`).then((actRes) => {
          const logs = actRes.data?.items || [];
          if (lastLoginEl) {
            lastLoginEl.textContent = logs[0] ? `${formatRelativeTime(logs[0].loginTime)} (${logs[0].status})` : 'Never signed in';
          }
          renderActivityRows(actEl, logs);
        }).catch(() => {
          if (lastLoginEl) lastLoginEl.textContent = 'Unavailable';
          actEl.appendChild(buildEmptyState({ icon: 'alert', title: 'Could not load activity', message: 'Unable to fetch login activity.' }));
        });
      }

      ['drawerSnapCgpa', 'drawerSnapFeeDue', 'drawerSnapAct'].forEach((elId) => {
        const el = document.getElementById(elId);
        if (el) el.textContent = '...';
      });
      apiRequest(`/api/campus/students/${s.id || studentId}/summary`).then((sumRes) => {
        if (activeDrawerStudent?.id !== (s.id || studentId)) return;
        const sm = sumRes.data || {};
        document.getElementById('drawerSnapCgpa').textContent = sm.totalResults ? Number(sm.cgpa || 0).toFixed(2) : 'N/A';
        document.getElementById('drawerSnapFeeDue').textContent = formatINR(sm.feeBalanceDue || 0);
        document.getElementById('drawerSnapAct').textContent = `${sm.registeredEvents || 0} evt · ${sm.pendingServices || 0} svc`;
      }).catch(() => {});
    } catch (err) {
      showToast(err.message || 'Failed to load student details.', 'error');
    }
  }

  function openEditModal(student) {
    editingStudentId = student.id || student._id;
    clearFieldErrors(editStudentForm);
    editStudentForm.name.value = student.name || '';
    editStudentForm.registrationNo.value = student.registrationNo || '';
    editStudentForm.department.value = student.department || '';
    editStudentForm.year.value = student.year ? String(student.year) : '1';
    editStudentForm.phone.value = student.phone || '';
    editStudentForm.address.value = student.address || '';
    editModalCtrl.open();
  }

  function buildStudentQueryParams(includePagination = true) {
    const params = new URLSearchParams({ sort: studentState.sort });
    if (includePagination) {
      params.set('page', String(studentState.page));
      params.set('limit', String(studentState.limit));
    }
    if (studentState.search) params.set('search', studentState.search);
    if (studentState.department) params.set('department', studentState.department);
    if (studentState.year) params.set('year', studentState.year);
    if (studentState.isActive) params.set('isActive', studentState.isActive);
    return params;
  }

  function syncSelectionBadge(pageItems = null) {
    const count = selectedStudentIds.size;
    if (stuSelectedBadge) {
      stuSelectedBadge.textContent = `${count} selected`;
      stuSelectedBadge.classList.toggle('hidden', count === 0);
    }
    if (stuBulkBar) stuBulkBar.classList.toggle('hidden', count === 0);
    if (stuBulkCount) stuBulkCount.textContent = `${count} selected`;
    if (stuSelectAll) {
      const checkboxes = Array.from(document.querySelectorAll('#adminStudentsTableBody input[type="checkbox"]'));
      const checkedCount = checkboxes.filter((cb) => cb.checked).length;
      stuSelectAll.checked = checkboxes.length > 0 && checkedCount === checkboxes.length;
      stuSelectAll.indeterminate = checkedCount > 0 && checkedCount < checkboxes.length;
      if (Array.isArray(pageItems) && pageItems.length === 0) {
        stuSelectAll.checked = false;
        stuSelectAll.indeterminate = false;
      }
    }
  }

  function clearStudentSelection() {
    selectedStudentIds.clear();
    document.querySelectorAll('#adminStudentsTableBody input[type="checkbox"]').forEach((cb) => { cb.checked = false; });
    syncSelectionBadge();
  }

  document.getElementById('bulkClearBtn')?.addEventListener('click', clearStudentSelection);
  document.getElementById('bulkActivateBtn')?.addEventListener('click', () => {
    if (selectedStudentIds.size) openConfirmModal({ type: 'bulk-status', studentIds: Array.from(selectedStudentIds), nextActive: true, title: 'Activate Selected Students', message: `Activate ${selectedStudentIds.size} selected student account(s)?`, confirmText: 'Activate Selected', danger: false });
  });
  document.getElementById('bulkDeactivateBtn')?.addEventListener('click', () => {
    if (selectedStudentIds.size) openConfirmModal({ type: 'bulk-status', studentIds: Array.from(selectedStudentIds), nextActive: false, title: 'Deactivate Selected Students', message: `Deactivate ${selectedStudentIds.size} selected student account(s)? They will not be able to log in until reactivated.`, confirmText: 'Deactivate Selected', danger: true });
  });
  document.getElementById('bulkDeleteBtn')?.addEventListener('click', () => {
    if (selectedStudentIds.size) openConfirmModal({ type: 'bulk-delete', studentIds: Array.from(selectedStudentIds), title: 'Delete Selected Students', message: `Permanently delete ${selectedStudentIds.size} selected student account(s) and their uploaded photos? This cannot be undone.`, confirmText: 'Delete Selected', danger: true });
  });

  function renderStudentFilterChips() {
    if (!stuActiveFilterChips) return;
    clearEl(stuActiveFilterChips);
    const activeFilters = [
      { label: 'Search', val: studentState.search, clear: () => { studentState.search = ''; studentFilterForm.search.value = ''; } },
      { label: 'Dept', val: studentState.department, clear: () => { studentState.department = ''; studentFilterForm.department.value = ''; } },
      { label: 'Year', val: studentState.year ? `Year ${studentState.year}` : '', clear: () => { studentState.year = ''; studentFilterForm.year.value = ''; } },
      { label: 'Status', val: studentState.isActive === 'true' ? 'Active' : studentState.isActive === 'false' ? 'Inactive' : '', clear: () => { studentState.isActive = ''; studentFilterForm.isActive.value = ''; syncStuStatusSegmented(''); } },
    ].filter((f) => Boolean(f.val));

    activeFilters.forEach((f) => {
      stuActiveFilterChips.appendChild(
        dom('button', {
          type: 'button',
          className: 'copy-chip',
          text: `${f.label}: ${f.val} ×`,
          attrs: { 'aria-label': `Remove ${f.label} filter` },
          on: { click: () => { f.clear(); studentState.page = 1; loadStudents(); } },
        })
      );
    });
  }

  function renderStudentsTable(items) {
    closeAllKebabs();
    clearEl(adminStudentsTableBody);

    if (!items || items.length === 0) {
      if (stuSelectAll) stuSelectAll.checked = false;
      const hasFilters = Boolean(studentState.search || studentState.department || studentState.year || studentState.isActive);
      adminStudentsTableBody.appendChild(
        dom('tr', {}, dom('td', { colSpan: 8, className: 'empty-cell' }, buildEmptyState({
          icon: 'graduation-cap',
          title: 'No matching students',
          message: hasFilters ? 'Try clearing or adjusting your filter criteria.' : 'Enroll your first student account to populate the directory.',
          actionLabel: hasFilters ? 'Reset filters' : 'New Student',
          onAction: hasFilters ? resetStudentFilters : openCreateStudentModal,
        })))
      );
      syncSelectionBadge([]);
      return;
    }

    const frag = document.createDocumentFragment();
    items.forEach((student) => {
      const sid = student.id || student._id;
      const avWrap = dom('span');
      renderAvatar(avWrap, { name: student.name, sizeClass: 'avatar-sm' });
      if (student.hasPhoto) {
        fetchCachedPhoto(`/api/students/${sid}/photo`)
          .then((url) => { if (url) renderAvatar(avWrap, { name: student.name, photoUrl: url, sizeClass: 'avatar-sm' }); })
          .catch((photoErr) => console.warn('Student avatar unavailable:', sid, photoErr));
      }

      const tr = dom('tr', {
        className: `clickable-row${selectedStudentIds.has(sid) ? ' row-selected' : ''}`,
        dataset: { rowId: sid },
        on: {
          click: (e) => {
            if (!e.target.closest('.menu-wrap') && !e.target.closest('input[type="checkbox"]') && !e.target.closest('button')) {
              openStudentDrawer(sid);
            }
          },
        },
      });

      const cb = dom('input', {
        type: 'checkbox',
        checked: selectedStudentIds.has(sid),
        attrs: { 'aria-label': `Select ${student.name}` },
        on: {
          change: () => {
            if (cb.checked) selectedStudentIds.add(sid);
            else selectedStudentIds.delete(sid);
            tr.classList.toggle('row-selected', cb.checked);
            syncSelectionBadge();
          },
        },
      });

      const addMenuBtn = (icon, label, cls, handler) =>
        dom('button', {
          type: 'button',
          className: `popover-item${cls ? ` ${cls}` : ''}`,
          attrs: { role: 'menuitem' },
          on: { click: () => { closeAllKebabs(); handler(); } },
        }, createIcon(icon, 'icon-sm'), dom('span', { text: label }));

      const pop = dom('div', { className: 'popover sm kebab-pop hidden', attrs: { role: 'menu' } },
        addMenuBtn('user', 'View details', '', () => openStudentDrawer(sid)),
        addMenuBtn('edit', 'Edit student', '', () => openEditModal(student)),
        addMenuBtn('shield', student.isActive ? 'Deactivate' : 'Activate', '', () => openConfirmModal({
          type: 'toggle-status', userId: student.userId, nextActive: !student.isActive,
          title: `${student.isActive ? 'Deactivate' : 'Activate'} Student`,
          message: `${student.isActive ? 'Deactivate' : 'Activate'} account for "${student.name}"?`,
          confirmText: student.isActive ? 'Deactivate' : 'Activate', danger: student.isActive,
        })),
        dom('div', { className: 'popover-divider' }),
        addMenuBtn('trash', 'Delete student', 'danger', () => openConfirmModal({
          type: 'delete-student', id: sid, rowEl: tr,
          title: 'Delete Student Account',
          message: `Permanently delete "${student.name}" (${student.registrationNo}) and their login credentials?`,
          confirmText: 'Delete Permanently', danger: true,
        }))
      );

      const kebabBtn = dom('button', {
        type: 'button',
        className: 'icon-btn',
        attrs: { 'aria-label': `Actions for ${student.name}` },
        on: {
          click: (e) => {
            e.stopPropagation();
            const willOpen = openKebabTrigger !== kebabBtn;
            closeAllKebabs();
            if (willOpen) {
              const rect = kebabBtn.getBoundingClientRect();
              const estH = 195;
              const openUp = window.innerHeight - rect.bottom < estH && rect.top > estH;
              pop.style.left = 'auto';
              pop.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
              pop.style.top = openUp ? 'auto' : `${Math.min(window.innerHeight - estH - 12, rect.bottom + 6)}px`;
              pop.style.bottom = openUp ? `${Math.max(12, window.innerHeight - rect.top + 6)}px` : 'auto';
              document.body.appendChild(pop);
              pop.classList.remove('hidden');
              openKebabMenu = pop;
              openKebabTrigger = kebabBtn;
            }
          },
        },
      }, createIcon('more-vertical', 'icon-sm'));

      tr.append(
        dom('td', { attrs: { 'data-label': 'Select' } }, cb),
        dom('td', { attrs: { 'data-label': 'Student' } },
          dom('div', { className: 'user-cell' }, avWrap,
            dom('div', {}, dom('div', { className: 'user-cell-name', text: student.name }), dom('div', { className: 'user-cell-sub', text: student.email }))
          )
        ),
        dom('td', { className: 'mono', text: student.registrationNo, attrs: { 'data-label': 'Reg. No.' } }),
        dom('td', { attrs: { 'data-label': 'Department' } }, dom('span', { className: 'badge badge-info', text: student.department })),
        dom('td', { className: 'mono', text: `Yr ${student.year}`, attrs: { 'data-label': 'Year' } }),
        dom('td', { attrs: { 'data-label': 'Status' } },
          dom('span', { className: 'pill-chip' }, dom('span', { className: `status-dot${student.isActive ? '' : ' inactive'}` }), dom('span', { text: student.isActive ? 'Active' : 'Inactive' }))
        ),
        dom('td', { className: 'mono', text: formatDate(student.createdAt), attrs: { 'data-label': 'Joined' } }),
        dom('td', { attrs: { 'data-label': 'Actions' } },
          dom('div', { className: 'action-group' },
            dom('button', { type: 'button', className: 'btn btn-secondary btn-sm row-hover-view', text: 'View', on: { click: () => openStudentDrawer(sid) } }),
            dom('div', { className: 'menu-wrap' }, kebabBtn)
          )
        )
      );
      frag.appendChild(tr);
    });
    adminStudentsTableBody.appendChild(frag);
    syncSelectionBadge(items);
  }

  stuSelectAll?.addEventListener('change', () => {
    document.querySelectorAll('#adminStudentsTableBody tr[data-row-id]').forEach((tr) => {
      const cb = tr.querySelector('input[type="checkbox"]');
      const id = tr.dataset.rowId;
      if (cb) cb.checked = stuSelectAll.checked;
      tr.classList.toggle('row-selected', stuSelectAll.checked);
      if (stuSelectAll.checked) selectedStudentIds.add(id);
      else selectedStudentIds.delete(id);
    });
    syncSelectionBadge();
  });

  let studentsAbort = null;

  async function loadStudents() {
    if (studentsAbort) studentsAbort.abort();
    const controller = new AbortController();
    studentsAbort = controller;
    stuSkeleton.classList.remove('hidden');
    stuTableWrap?.classList.add('is-loading');
    renderStudentFilterChips();
    try {
      const res = await apiRequest(`/api/students?${buildStudentQueryParams(true).toString()}`, { signal: controller.signal });
      const { items, page, limit, total } = res.data;
      currentStudentPageItems = items || [];
      Object.assign(studentState, { page, limit, total });

      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = total === 0 ? 0 : (page - 1) * limit + 1;
      const end = Math.min(total, page * limit);
      stuShowingText.textContent = `Showing ${start}–${end} of ${total}`;
      stuPaginationInfo.textContent = `Page ${page} of ${totalPages}`;
      stuPrevBtn.disabled = page <= 1;
      stuNextBtn.disabled = page >= totalPages;

      renderPaginationNums(stuPageNumbers, page, totalPages, (p) => { studentState.page = p; loadStudents(); });
      renderStudentsTable(items);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast(err.message || 'Failed to load students.', 'error');
    } finally {
      if (studentsAbort === controller) {
        studentsAbort = null;
        stuSkeleton.classList.add('hidden');
        stuTableWrap?.classList.remove('is-loading');
      }
    }
  }

  function resetSortHeaders() {
    document.querySelectorAll('.sort-th-btn').forEach((b) => {
      b.classList.remove('active');
      b.closest('th')?.setAttribute('aria-sort', 'none');
      b.querySelector('use')?.setAttribute('href', '/assets/icons.svg#arrow-down');
    });
  }

  document.querySelectorAll('.sort-th-btn').forEach((btn) => {
    const th = btn.closest('th');
    th?.setAttribute('aria-sort', 'none');
    btn.addEventListener('click', () => {
      const col = btn.dataset.sortCol;
      studentState.sort = studentState.sort === col ? `-${col}` : col;
      resetSortHeaders();
      btn.classList.add('active');
      th?.setAttribute('aria-sort', studentState.sort === col ? 'ascending' : 'descending');
      btn.querySelector('use')?.setAttribute('href', `/assets/icons.svg#${studentState.sort === col ? 'arrow-up' : 'arrow-down'}`);
      studentState.page = 1;
      loadStudents();
    });
  });

  densityToggleBtn.addEventListener('click', () => {
    compactMode = !compactMode;
    stuTableWrap.classList.toggle('table-compact', compactMode);
    densityLabel.textContent = compactMode ? 'Comfortable' : 'Compact';
    try { localStorage.setItem(DENSITY_KEY, compactMode ? 'compact' : 'comfortable'); } catch (_) { /* ignore storage */ }
  });

  function renderUsersTable(items) {
    clearEl(adminUsersTableBody);
    if (!items || items.length === 0) {
      const hasUserFilters = Boolean(userState.search || userState.role || userState.isActive);
      adminUsersTableBody.appendChild(
        dom('tr', {}, dom('td', { colSpan: 7, className: 'empty-cell' }, buildEmptyState({
          icon: 'users',
          title: 'No matching users',
          message: 'Try adjusting the role or status filter.',
          actionLabel: hasUserFilters ? 'Reset filters' : '',
          onAction: hasUserFilters ? resetUserFilters : null,
        })))
      );
      return;
    }

    const frag = document.createDocumentFragment();
    items.forEach((user) => {
      const isSelf = currentAdmin && user.id === currentAdmin.id;
      const isProtected = user.role === 'admin' || isSelf;

      let roleCtrlCell;
      if (isProtected) {
        roleCtrlCell = dom('span', { className: 'badge badge-admin' }, createIcon('lock', 'icon-sm'), dom('span', { text: isSelf ? 'Current Admin' : 'Protected' }));
      } else if (user.role === 'faculty' && !user.hasStudentProfile) {
        roleCtrlCell = dom('span', { className: 'card-subtitle', text: 'Faculty only' });
      } else {
        const sel = dom('select', { attrs: { 'aria-label': `Change role for ${user.name}` } },
          ['student', 'faculty'].map((r) => {
            const opt = dom('option', { value: r, text: r[0].toUpperCase() + r.slice(1) });
            if (user.role === r) opt.selected = true;
            return opt;
          })
        );
        sel.addEventListener('change', async () => {
          const prevRole = user.role;
          try {
            await apiRequest(`/api/admin/users/${user.id}/role`, { method: 'PUT', body: { role: sel.value } });
            showToast(`Role updated to ${sel.value}.`, 'success');
            await markDirtyAndSync('users', 'students', 'faculty');
          } catch (err) {
            sel.value = prevRole;
            showToast(err.message || 'Could not update role.', 'error');
          }
        });
        roleCtrlCell = sel;
      }

      let activeCell;
      if (isProtected) {
        activeCell = dom('span', { className: 'badge badge-active' }, createIcon('lock', 'icon-sm'), dom('span', { text: 'Protected' }));
      } else {
        const swInput = dom('input', {
          type: 'checkbox',
          checked: Boolean(user.isActive),
          attrs: { 'aria-label': `Toggle active status for ${user.name}` },
        });
        swInput.addEventListener('change', () => {
          const nextActive = swInput.checked;
          openConfirmModal({
            type: 'toggle-status', userId: user.id, nextActive,
            title: `${nextActive ? 'Activate' : 'Deactivate'} Account`,
            message: `${nextActive ? 'Activate' : 'Deactivate'} user account for "${user.name}"?`,
            confirmText: nextActive ? 'Activate' : 'Deactivate', danger: !nextActive,
            onCancel: () => { swInput.checked = !nextActive; },
          });
        });
        activeCell = dom('label', { className: 'switch' }, swInput, dom('span', { className: 'switch-track' }));
      }

      frag.appendChild(
        dom('tr', {},
          dom('td', { text: user.name, attrs: { 'data-label': 'Name' } }),
          dom('td', { text: user.email, attrs: { 'data-label': 'Email' } }),
          dom('td', { attrs: { 'data-label': 'Role' } }, dom('span', { className: `badge badge-${user.role}`, text: user.role })),
          dom('td', { attrs: { 'data-label': 'Role Switch' } }, roleCtrlCell),
          dom('td', { attrs: { 'data-label': 'Active' } }, activeCell),
          dom('td', { className: 'mono', text: formatDate(user.createdAt), attrs: { 'data-label': 'Joined' } }),
          dom('td', { attrs: { 'data-label': 'Actions' } },
            dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: 'Activity', on: { click: () => openUserActivityModal(user) } })
          )
        )
      );
    });
    adminUsersTableBody.appendChild(frag);
    applyStagger(adminUsersTableBody);
  }

  let usersAbort = null;

  async function loadUsers() {
    if (usersAbort) usersAbort.abort();
    const controller = new AbortController();
    usersAbort = controller;
    usrSkeleton.classList.remove('hidden');
    const usrTableWrap = adminUsersTableBody.closest('.table-wrap');
    usrTableWrap?.classList.add('is-loading');

    const params = new URLSearchParams({ page: String(userState.page), limit: String(userState.limit) });
    if (userState.search) params.set('search', userState.search);
    if (userState.role) params.set('role', userState.role);
    if (userState.isActive) params.set('isActive', userState.isActive);

    try {
      const res = await apiRequest(`/api/admin/users?${params.toString()}`, { signal: controller.signal });
      const { items, page, limit, total } = res.data;
      Object.assign(userState, { page, limit, total });
      const start = total === 0 ? 0 : (page - 1) * limit + 1;
      const end = Math.min(total, page * limit);
      if (usrShowingText) usrShowingText.textContent = `Showing ${start}–${end} of ${total} accounts`;
      usrPaginationInfo.textContent = `Page ${page} of ${Math.max(1, Math.ceil(total / limit))} (${total} total)`;
      usrPrevBtn.disabled = page <= 1;
      usrNextBtn.disabled = page >= Math.max(1, Math.ceil(total / limit));
      renderUsersTable(items);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast(err.message || 'Failed to load users.', 'error');
    } finally {
      if (usersAbort === controller) {
        usersAbort = null;
        usrSkeleton.classList.add('hidden');
        usrTableWrap?.classList.remove('is-loading');
      }
    }
  }

  function renderFacultyGrid() {
    clearEl(facultyCardGrid);
    const q = (facSearchInput?.value || '').trim().toLowerCase();
    const st = facStatusSelect?.value || '';
    const filtered = cachedFacultyList.filter((f) => {
      if (st === 'true' && !f.isActive) return false;
      if (st === 'false' && f.isActive) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.email.toLowerCase().includes(q)) return false;
      return true;
    });

    if (facultyCountSub) {
      facultyCountSub.textContent = `Showing ${filtered.length} of ${cachedFacultyList.length} faculty account${cachedFacultyList.length === 1 ? '' : 's'}`;
    }
    if (cachedFacultyList.length === 0) {
      facultyCardGrid.appendChild(buildEmptyState({ icon: 'book', title: 'No faculty accounts yet', message: 'Create the first faculty account to grant read-only directory access.', actionLabel: 'Create faculty', onAction: openFacultyModal }));
      return;
    }
    if (filtered.length === 0) {
      facultyCardGrid.appendChild(buildEmptyState({ icon: 'search', title: 'No matching faculty', message: 'Try clearing or adjusting your faculty search filter.' }));
      return;
    }

    filtered.forEach((f, idx) => {
      const av = dom('span');
      const cardShift = (idx + RELOAD_ACCENT_INDEX) % 6;
      renderAvatar(av, { name: f.name, sizeClass: 'avatar-md', colorShift: idx });
      if (f.hasPhoto) {
        fetchCachedPhoto(`/api/auth/users/${f.id}/photo`)
          .then((url) => {
            if (url) renderAvatar(av, { name: f.name, photoUrl: url, sizeClass: 'avatar-md', colorShift: idx });
          })
          .catch((photoErr) => console.warn('Faculty avatar unavailable:', f.id, photoErr));
      }
      facultyCardGrid.appendChild(
        dom('article', { className: 'card fac-admin-card', dataset: { accentidx: String(cardShift) } },
          dom('div', { className: 'fac-card-top' },
            dom('div', { className: 'user-cell' }, av,
              dom('div', { className: 'user-cell-meta' },
                dom('strong', { className: 'user-cell-name', text: f.name }),
                dom('div', { className: 'card-subtitle user-cell-sub', text: f.email })
              )
            ),
            dom('button', {
              type: 'button', className: 'copy-chip', attrs: { 'aria-label': `Copy email for ${f.name}` },
              on: { click: () => copyToClipboard(f.email, 'Faculty email copied') },
            }, createIcon('copy', 'icon-sm'))
          ),
          dom('div', { className: 'fac-card-meta-bar' },
            dom('div', { className: 'action-group' },
              dom('span', { className: `badge ${f.isActive ? 'badge-active' : 'badge-inactive'}`, text: f.isActive ? 'Active' : 'Inactive' }),
              f.isActive ? dom('span', { className: 'badge badge-info', text: 'Mentor' }) : null
            ),
            dom('span', { className: 'eyebrow mono', text: `Joined ${formatDate(f.createdAt)}` })
          ),
          dom('div', { className: 'fac-card-actions' },
            dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', on: { click: () => openUserActivityModal(f) } },
              createIcon('activity', 'icon-sm'), dom('span', { text: 'Activity' })
            ),
            f.isActive
              ? dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', on: { click: () => switchSection('mentors') } },
                  createIcon('message-circle', 'icon-sm'), dom('span', { text: 'Mentors' })
                )
              : null,
            dom('button', {
              type: 'button',
              className: `btn ${f.isActive ? 'btn-secondary' : 'btn-primary'} btn-sm`,
              on: {
                click: () => openConfirmModal({
                  type: 'toggle-status', userId: f.id, nextActive: !f.isActive,
                  title: `${f.isActive ? 'Deactivate' : 'Activate'} Faculty`,
                  message: `${f.isActive ? 'Deactivate' : 'Activate'} faculty account for "${f.name}"?`,
                  confirmText: f.isActive ? 'Deactivate' : 'Activate', danger: f.isActive,
                }),
              },
            }, createIcon(f.isActive ? 'lock' : 'check', 'icon-sm'), dom('span', { text: f.isActive ? 'Deactivate' : 'Activate' }))
          )
        )
      );
    });
    applyStagger(facultyCardGrid);
  }

  async function loadFacultyGrid() {
    clearEl(facultyCardGrid);
    try {
      const res = await apiRequest('/api/admin/users?role=faculty&limit=100');
      cachedFacultyList = res.data?.items || [];
      renderFacultyGrid();
    } catch (err) {
      showToast(err.message || 'Failed to load faculty list.', 'error');
    }
  }

  // Partner Showcase Admin Manager (Student Digital ID Marquee)
  const scEnabledInput = document.getElementById('scEnabledInput');
  const scHeadingInput = document.getElementById('scHeadingInput');
  const scSubheadingInput = document.getElementById('scSubheadingInput');
  const scSpeedSelect = document.getElementById('scSpeedSelect');
  const scAddPartnerForm = document.getElementById('scAddPartnerForm');
  const scNewName = document.getElementById('scNewName');
  const scNewCategory = document.getElementById('scNewCategory');
  const scNewAccent = document.getElementById('scNewAccent');
  const scAddError = document.getElementById('scAddError');
  const scPartnerList = document.getElementById('scPartnerList');
  const scPreviewMarquee = document.getElementById('scPreviewMarquee');
  const scPreviewHeading = document.getElementById('scPreviewHeading');
  const scPreviewSub = document.getElementById('scPreviewSub');
  const scStatusBadge = document.getElementById('scStatusBadge');
  const scCountBadge = document.getElementById('scCountBadge');
  const scSaveBtn = document.getElementById('scSaveBtn');

  let showcaseDraft = {
    enabled: true,
    heading: 'Campus Hiring & Partner Network',
    subheading: 'Leading recruiters and technology partners hiring across SIMS campus drives',
    speedSec: 28,
    items: [],
  };

  function syncShowcasePreview() {
    if (!scPreviewMarquee) return;
    const enabled = Boolean(scEnabledInput?.checked);
    const heading = scHeadingInput?.value.trim() || 'Campus Hiring & Partner Network';
    const sub = scSubheadingInput?.value.trim() || '';
    const speedSec = Number(scSpeedSelect?.value) || 28;
    showcaseDraft.enabled = enabled;
    showcaseDraft.heading = heading;
    showcaseDraft.subheading = sub;
    showcaseDraft.speedSec = speedSec;

    if (scPreviewHeading) scPreviewHeading.textContent = heading;
    if (scPreviewSub) {
      scPreviewSub.textContent = sub;
      scPreviewSub.classList.toggle('hidden', !sub);
    }
    if (scStatusBadge) {
      scStatusBadge.textContent = enabled ? 'Visible to Students' : 'Hidden from Students';
      scStatusBadge.className = `badge ${enabled ? 'badge-active' : 'badge-inactive'}`;
    }
    if (scCountBadge) {
      scCountBadge.textContent = `${showcaseDraft.items.length} partner${showcaseDraft.items.length === 1 ? '' : 's'}`;
    }
    renderShowcaseMarquee(scPreviewMarquee, showcaseDraft.items, speedSec);
  }

  function renderShowcaseEditorTags() {
    if (!scPartnerList) return;
    clearEl(scPartnerList);
    if (showcaseDraft.items.length === 0) {
      scPartnerList.appendChild(dom('span', { className: 'card-subtitle', text: 'No partner badges added yet.' }));
      syncShowcasePreview();
      return;
    }
    showcaseDraft.items.forEach((item, idx) => {
      scPartnerList.appendChild(
        dom('div', { className: 'sc-tag-chip' },
          dom('span', { className: `sc-dot sc-${item.accent || 'teal'}`, aria: { hidden: 'true' } }),
          dom('strong', { text: item.name }),
          item.category ? dom('span', { className: 'sc-chip-cat', text: `· ${item.category}` }) : null,
          dom('button', {
            type: 'button',
            className: 'sc-tag-del',
            aria: { label: `Remove ${item.name}` },
            on: {
              click: () => {
                showcaseDraft.items.splice(idx, 1);
                renderShowcaseEditorTags();
              },
            },
          }, createIcon('x', 'icon-sm'))
        )
      );
    });
    syncShowcasePreview();
  }

  async function loadAdminShowcase() {
    try {
      const res = await apiRequest('/api/admin/showcase');
      const d = res.data || {};
      showcaseDraft = {
        enabled: d.enabled !== false,
        heading: d.heading || 'Campus Hiring & Partner Network',
        subheading: d.subheading || '',
        speedSec: Number(d.speedSec) || 28,
        items: Array.isArray(d.items) ? d.items.map((it) => ({ ...it })) : [],
      };
      if (scEnabledInput) scEnabledInput.checked = showcaseDraft.enabled;
      if (scHeadingInput) scHeadingInput.value = showcaseDraft.heading;
      if (scSubheadingInput) scSubheadingInput.value = showcaseDraft.subheading;
      if (scSpeedSelect) {
        const matchOpt = Array.from(scSpeedSelect.options).find((o) => Number(o.value) === showcaseDraft.speedSec);
        scSpeedSelect.value = matchOpt ? matchOpt.value : '28';
      }
      renderShowcaseEditorTags();
    } catch (err) {
      showToast(err.message || 'Failed to load partner showcase.', 'error');
    }
  }

  [scEnabledInput, scHeadingInput, scSubheadingInput, scSpeedSelect].forEach((el) => {
    if (el) el.addEventListener('input', syncShowcasePreview);
    if (el && el.tagName === 'SELECT') el.addEventListener('change', syncShowcasePreview);
    if (el && el.type === 'checkbox') el.addEventListener('change', syncShowcasePreview);
  });

  if (scAddPartnerForm) {
    scAddPartnerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (scAddError) scAddError.textContent = '';
      const name = scNewName.value.trim();
      const category = scNewCategory.value.trim();
      const accent = scNewAccent.value || 'teal';
      if (!name || name.length > 40) {
        if (scAddError) scAddError.textContent = 'Enter a partner name (1–40 characters).';
        return;
      }
      if (showcaseDraft.items.length >= 48) {
        if (scAddError) scAddError.textContent = 'Maximum 48 showcase partners reached.';
        return;
      }
      showcaseDraft.items.unshift({ name, category, accent });
      scNewName.value = '';
      scNewCategory.value = '';
      renderShowcaseEditorTags();
      scNewName.focus();
    });
  }

  if (scSaveBtn) {
    scSaveBtn.addEventListener('click', async () => {
      const settingsForm = document.getElementById('scSettingsForm');
      clearFieldErrors(settingsForm);
      const heading = scHeadingInput.value.trim();
      if (heading.length < 2 || heading.length > 100) {
        showFieldErrors(settingsForm, { heading: 'Heading must be 2–100 characters' });
        triggerShake(settingsForm);
        return;
      }
      setButtonLoading(scSaveBtn, true, 'Saving...', 'Save Showcase');
      try {
        const res = await apiRequest('/api/admin/showcase', {
          method: 'PUT',
          body: {
            enabled: Boolean(scEnabledInput.checked),
            heading,
            subheading: scSubheadingInput.value.trim(),
            speedSec: Number(scSpeedSelect.value) || 28,
            items: showcaseDraft.items,
          },
        });
        showcaseDraft.items = Array.isArray(res.data?.items) ? res.data.items.map((it) => ({ ...it })) : showcaseDraft.items;
        syncShowcasePreview();
        showToast('Partner Showcase saved and synced for students.', 'success');
      } catch (err) {
        if (err.errors) showFieldErrors(settingsForm, err.errors);
        showToast(err.message || 'Failed to save partner showcase.', 'error');
      } finally {
        setButtonLoading(scSaveBtn, false, 'Saving...', 'Save Showcase');
      }
    });
  }

  // Campus Showcase Photo Manager (Admin-only uploads & metadata for student profile covers)
  const csCountPill = document.getElementById('csCountPill');
  const csRefreshBtn = document.getElementById('csRefreshBtn');
  const csDropzone = document.getElementById('csDropzone');
  const csFileInput = document.getElementById('csFileInput');
  const csUploadError = document.getElementById('csUploadError');
  const csQueueGrid = document.getElementById('csQueueGrid');
  const csUploadProgressWrap = document.getElementById('csUploadProgressWrap');
  const csUploadBarFill = document.getElementById('csUploadBarFill');
  const csUploadStatusText = document.getElementById('csUploadStatusText');
  const csUploadActions = document.getElementById('csUploadActions');
  const csUploadBtn = document.getElementById('csUploadBtn');
  const csClearQueueBtn = document.getElementById('csClearQueueBtn');
  const csGallerySkeleton = document.getElementById('csGallerySkeleton');
  const csGalleryGrid = document.getElementById('csGalleryGrid');

  const CS_ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const CS_MAX_BYTES = 5 * 1024 * 1024;
  const CS_MAX_TOTAL = 12;

  let csGalleryItems = [];
  let csPendingFiles = []; // { file, title, previewUrl }

  function updateCampusCounter() {
    if (csCountPill) {
      csCountPill.textContent = `${csGalleryItems.length} / ${CS_MAX_TOTAL} images`;
    }
  }

  function clearCampusQueue() {
    csPendingFiles.forEach((entry) => {
      if (entry.previewUrl && entry.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(entry.previewUrl);
      }
    });
    csPendingFiles = [];
    if (csFileInput) csFileInput.value = '';
    if (csUploadError) csUploadError.textContent = '';
    renderCampusQueue();
  }

  function renderCampusQueue() {
    if (!csQueueGrid) return;
    clearEl(csQueueGrid);
    const hasItems = csPendingFiles.length > 0;
    csQueueGrid.classList.toggle('hidden', !hasItems);
    if (csUploadActions) csUploadActions.classList.toggle('hidden', !hasItems);
    if (!hasItems) return;

    csPendingFiles.forEach((entry, idx) => {
      const titleInput = dom('input', {
        type: 'text',
        value: entry.title,
        attrs: { maxlength: '80', 'aria-label': `Title for ${entry.file.name}`, placeholder: 'Campus photo title' },
        on: { input: (e) => { entry.title = e.target.value; } },
      });
      const img = dom('img', {
        className: 'cs-thumb-img',
        attrs: { src: entry.previewUrl, alt: entry.title || entry.file.name, loading: 'lazy', decoding: 'async' },
      });
      const card = dom('div', { className: 'cs-photo-card' },
        dom('div', { className: 'cs-thumb-wrap' },
          img,
          dom('button', {
            type: 'button',
            className: 'icon-btn cs-thumb-remove',
            aria: { label: `Remove ${entry.file.name} from queue` },
            on: {
              click: () => {
                if (entry.previewUrl.startsWith('blob:')) URL.revokeObjectURL(entry.previewUrl);
                csPendingFiles.splice(idx, 1);
                renderCampusQueue();
              },
            },
          }, createIcon('x', 'icon-sm'))
        ),
        dom('div', { className: 'cs-card-body' },
          titleInput,
          dom('span', { className: 'eyebrow mono', text: `${Math.round(entry.file.size / 1024)} KB` })
        )
      );
      csQueueGrid.appendChild(card);
    });
  }

  function queueCampusFiles(fileList) {
    if (csUploadError) csUploadError.textContent = '';
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const remainingSlots = CS_MAX_TOTAL - csGalleryItems.length - csPendingFiles.length;
    if (remainingSlots <= 0) {
      csUploadError.textContent = `Maximum ${CS_MAX_TOTAL} images reached. Delete an existing photo before adding more.`;
      return;
    }

    const rejected = [];
    for (const file of incoming) {
      if (csPendingFiles.length >= 10 || csGalleryItems.length + csPendingFiles.length >= CS_MAX_TOTAL) {
        rejected.push(`${file.name} (exceeds 12 image total / 10 per upload)`);
        continue;
      }
      if (!CS_ALLOWED_TYPES.has(file.type)) {
        rejected.push(`${file.name} (only JPEG, PNG, WebP allowed)`);
        continue;
      }
      if (file.size > CS_MAX_BYTES) {
        rejected.push(`${file.name} (exceeds 5 MB max size)`);
        continue;
      }
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const title = cleanName.length >= 2 ? cleanName.slice(0, 80) : 'Campus photo';
      csPendingFiles.push({ file, title, previewUrl: URL.createObjectURL(file) });
    }
    if (rejected.length > 0 && csUploadError) {
      csUploadError.textContent = `Skipped: ${rejected.join(', ')}`;
    }
    renderCampusQueue();
  }

  function renderCampusGallery() {
    if (!csGalleryGrid) return;
    clearEl(csGalleryGrid);
    updateCampusCounter();

    if (csGalleryItems.length === 0) {
      csGalleryGrid.appendChild(
        buildEmptyState({
          icon: 'image',
          title: 'No campus showcase photos yet',
          message: 'Upload landscape photos above so students can choose them as profile covers.',
        })
      );
      return;
    }

    for (let idx = 0; idx < csGalleryItems.length; idx += 1) {
      const item = csGalleryItems[idx];
      const imgEl = dom('img', {
        className: 'cs-thumb-img hidden',
        attrs: { alt: item.title || 'Campus photo', decoding: 'async' },
      });
      const fallback = dom('span', { className: 'card-subtitle', text: 'Loading...' });
      const thumbWrap = dom('div', { className: 'cs-thumb-wrap' },
        fallback,
        imgEl,
        dom('span', {
          className: `badge cs-status-badge ${item.isActive ? 'badge-active' : 'badge-inactive'}`,
          text: item.isActive ? 'Active' : 'Hidden',
        })
      );

      fetchCachedPhoto(`/api/showcase/${item.id}/image`)
        .then((blobUrl) => {
          if (!blobUrl) { fallback.textContent = 'Unavailable'; return; }
          imgEl.src = blobUrl;
          imgEl.classList.remove('hidden');
          fallback.classList.add('hidden');
        })
        .catch(() => { fallback.textContent = 'Error'; });

      const titleInput = dom('input', {
        type: 'text',
        value: item.title || 'Campus photo',
        attrs: { maxlength: '80', 'aria-label': `Edit title for ${item.title}` },
      });
      const saveTitleBtn = dom('button', {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        text: 'Save',
        on: {
          click: async () => {
            const nextTitle = titleInput.value.trim();
            if (nextTitle.length < 2 || nextTitle.length > 80) {
              showToast('Title must be 2 to 80 characters.', 'error');
              return;
            }
            setButtonLoading(saveTitleBtn, true, '...', 'Save');
            try {
              await apiRequest(`/api/showcase/${item.id}`, {
                method: 'PATCH',
                body: { title: nextTitle },
              });
              item.title = nextTitle;
              showToast('Photo title saved.', 'success');
            } catch (err) {
              showToast(err.message || 'Could not update title.', 'error');
            } finally {
              setButtonLoading(saveTitleBtn, false, '...', 'Save');
            }
          },
        },
      });

      const toggleActiveBtn = dom('button', {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        text: item.isActive ? 'Hide' : 'Activate',
        on: {
          click: async () => {
            setButtonLoading(toggleActiveBtn, true, '...', item.isActive ? 'Hide' : 'Activate');
            try {
              await apiRequest(`/api/showcase/${item.id}`, {
                method: 'PATCH',
                body: { isActive: !item.isActive },
              });
              showToast(`Photo ${item.isActive ? 'hidden from' : 'visible to'} students.`, 'success');
              await loadCampusShowcase();
            } catch (err) {
              showToast(err.message || 'Failed to update status.', 'error');
              setButtonLoading(toggleActiveBtn, false, '...', item.isActive ? 'Hide' : 'Activate');
            }
          },
        },
      });

      const swapSort = async (neighborIdx) => {
        const other = csGalleryItems[neighborIdx];
        if (!other) return;
        const orderA = Number(item.sortOrder) || idx;
        const orderB = Number(other.sortOrder) || neighborIdx;
        const nextOrderA = orderA === orderB ? neighborIdx : orderB;
        const nextOrderB = orderA === orderB ? idx : orderA;
        try {
          await Promise.all([
            apiRequest(`/api/showcase/${item.id}`, { method: 'PATCH', body: { sortOrder: nextOrderA } }),
            apiRequest(`/api/showcase/${other.id}`, { method: 'PATCH', body: { sortOrder: nextOrderB } }),
          ]);
          await loadCampusShowcase();
        } catch (err) {
          showToast(err.message || 'Could not reorder photos.', 'error');
        }
      };

      const movePrevBtn = dom('button', {
        type: 'button',
        className: 'icon-btn',
        attrs: { disabled: idx === 0 ? 'true' : undefined },
        aria: { label: 'Move photo earlier' },
        on: { click: () => swapSort(idx - 1) },
      }, createIcon('arrow-up', 'icon-sm'));

      const moveNextBtn = dom('button', {
        type: 'button',
        className: 'icon-btn',
        attrs: { disabled: idx === csGalleryItems.length - 1 ? 'true' : undefined },
        aria: { label: 'Move photo later' },
        on: { click: () => swapSort(idx + 1) },
      }, createIcon('arrow-down', 'icon-sm'));

      const delBtn = dom('button', {
        type: 'button',
        className: 'icon-btn cs-del-btn',
        aria: { label: `Delete ${item.title}` },
        on: {
          click: () => {
            const usedCount = Number(item.usedBy) || 0;
            openConfirmModal({
              type: 'delete-campus-img',
              id: item.id,
              title: 'Delete Campus Photo',
              message:
                usedCount > 0
                  ? `Delete "${item.title}"? It is currently used by ${usedCount} student${usedCount === 1 ? '' : 's'} — their cover will reset to the default illustration.`
                  : `Delete "${item.title}"? Currently used by 0 students.`,
              confirmText: 'Delete Photo',
              danger: true,
            });
          },
        },
      }, createIcon('trash', 'icon-sm'));

      const usedCount = Number(item.usedBy) || 0;
      const card = dom('article', { className: 'cs-photo-card' },
        thumbWrap,
        dom('div', { className: 'cs-card-body' },
          dom('div', { className: 'cs-title-row' }, titleInput, saveTitleBtn),
          dom('div', { className: 'cs-card-meta' },
            dom('span', { className: 'pill-chip mono', text: `Used by ${usedCount} student${usedCount === 1 ? '' : 's'}` }),
            dom('span', { className: 'eyebrow mono', text: `${Math.round(item.size / 1024)} KB` })
          ),
          dom('div', { className: 'cs-card-actions' },
            toggleActiveBtn,
            dom('div', { className: 'action-group' }, movePrevBtn, moveNextBtn, delBtn)
          )
        )
      );
      csGalleryGrid.appendChild(card);
    }
  }

  async function loadCampusShowcase() {
    if (csGallerySkeleton) csGallerySkeleton.classList.remove('hidden');
    if (csGalleryGrid) csGalleryGrid.classList.add('hidden');
    try {
      const res = await apiRequest('/api/showcase?all=true');
      csGalleryItems = res.data?.items || [];
      await renderCampusGallery();
    } catch (err) {
      showToast(err.message || 'Failed to load campus showcase.', 'error');
    } finally {
      if (csGallerySkeleton) csGallerySkeleton.classList.add('hidden');
      if (csGalleryGrid) csGalleryGrid.classList.remove('hidden');
    }
  }

  if (csDropzone && csFileInput) {
    csDropzone.addEventListener('click', () => csFileInput.click());
    csDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        csFileInput.click();
      }
    });
    csDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      csDropzone.classList.add('dragover');
    });
    csDropzone.addEventListener('dragleave', () => csDropzone.classList.remove('dragover'));
    csDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      csDropzone.classList.remove('dragover');
      queueCampusFiles(e.dataTransfer?.files);
    });
    csFileInput.addEventListener('change', () => {
      queueCampusFiles(csFileInput.files);
      csFileInput.value = '';
    });
  }

  if (csClearQueueBtn) csClearQueueBtn.addEventListener('click', clearCampusQueue);
  if (csRefreshBtn) {
    bindRefreshButton(csRefreshBtn, async () => {
      clearPhotoCache();
      await loadCampusShowcase();
      showToast('Campus gallery refreshed.', 'success');
    });
  }

  if (csUploadBtn) {
    csUploadBtn.addEventListener('click', async () => {
      if (csPendingFiles.length === 0) return;
      if (csUploadError) csUploadError.textContent = '';

      const invalidTitle = csPendingFiles.find((p) => !p.title || p.title.trim().length < 2 || p.title.trim().length > 80);
      if (invalidTitle) {
        if (csUploadError) csUploadError.textContent = 'Every photo title must be between 2 and 80 characters.';
        return;
      }

      const MAX_BATCH_BYTES = 3.5 * 1024 * 1024;
      const batches = [];
      let currentBatch = [];
      let currentBytes = 0;
      csPendingFiles.forEach((entry) => {
        const fileBytes = entry.file.size || 0;
        if (currentBatch.length > 0 && currentBytes + fileBytes > MAX_BATCH_BYTES) {
          batches.push(currentBatch);
          currentBatch = [];
          currentBytes = 0;
        }
        currentBatch.push(entry);
        currentBytes += fileBytes;
      });
      if (currentBatch.length > 0) batches.push(currentBatch);

      if (csUploadProgressWrap) csUploadProgressWrap.classList.remove('hidden');
      if (csUploadBarFill) csUploadBarFill.style.transform = 'scaleX(0.15)';
      if (csUploadStatusText) csUploadStatusText.textContent = `Uploading ${csPendingFiles.length} image(s)...`;
      setButtonLoading(csUploadBtn, true, 'Uploading...', 'Upload Photos');

      let uploadedCount = 0;
      try {
        for (let i = 0; i < batches.length; i += 1) {
          const batch = batches[i];
          const formData = new FormData();
          const titles = [];
          batch.forEach((entry) => {
            formData.append('images', entry.file);
            titles.push(entry.title.trim());
          });
          formData.append('titles', JSON.stringify(titles));
          if (csUploadStatusText) {
            csUploadStatusText.textContent = batches.length > 1
              ? `Uploading batch ${i + 1} of ${batches.length}...`
              : `Uploading ${csPendingFiles.length} image(s)...`;
          }
          const res = await apiRequest('/api/showcase', { method: 'POST', body: formData });
          uploadedCount += Array.isArray(res.data?.items) ? res.data.items.length : batch.length;
          if (csUploadBarFill) {
            const pct = Math.min(1, (i + 1) / batches.length);
            csUploadBarFill.style.transform = `scaleX(${pct})`;
          }
        }
        if (csUploadStatusText) csUploadStatusText.textContent = 'Upload complete';
        clearCampusQueue();
        clearPhotoCache();
        showToast(`${uploadedCount} campus photo(s) uploaded.`, 'success');
        await loadCampusShowcase();
      } catch (err) {
        if (csUploadError) csUploadError.textContent = err.message || 'Upload failed.';
        showToast(err.message || 'Campus photo upload failed.', 'error');
        if (uploadedCount > 0) await loadCampusShowcase();
      } finally {
        setButtonLoading(csUploadBtn, false, 'Uploading...', 'Upload Photos');
        setTimeout(() => {
          if (csUploadProgressWrap) csUploadProgressWrap.classList.add('hidden');
          if (csUploadBarFill) csUploadBarFill.style.transform = 'scaleX(0)';
        }, 550);
      }
    });
  }

  /* ========================================================================
   * ADMIN CAMPUS SUITE: RESULTS, SERVICES, FEES, CALENDAR, EVENTS & MENTORS
   * ====================================================================== */

  const formatINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const toYmd = (raw) => {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  };

  async function ensureStudentOptions(selectEls, includeAllOptionIds = []) {
    try {
      const res = await apiRequest('/api/students?limit=100&sort=name_asc');
      const students = res.data?.items || [];
      const studentIdSet = new Set(students.map((s) => String(s.id)));
      const includeAllSet = new Set(includeAllOptionIds);
      const optionFrag = document.createDocumentFragment();
      students.forEach((s) => {
        optionFrag.appendChild(dom('option', { value: s.id, text: `${s.name} (${s.registrationNo})` }));
      });
      selectEls.forEach((sel) => {
        if (!sel) return;
        const prev = sel.value;
        clearEl(sel);
        sel.appendChild(dom('option', { value: '', text: includeAllSet.has(sel.id) ? 'All Students' : 'Select student...' }));
        sel.appendChild(optionFrag.cloneNode(true));
        if (prev && studentIdSet.has(prev)) sel.value = prev;
      });
    } catch (err) {
      console.warn('Student dropdown prefill unavailable:', err);
    }
  }

  // --- 1. Results ---
  const admResultForm = document.getElementById('admResultForm');
  const admResSaveBtn = document.getElementById('admResSaveBtn');
  const admResCancelEditBtn = document.getElementById('admResCancelEditBtn');
  const admResStudent = document.getElementById('admResStudent');
  const admResFilterStu = document.getElementById('admResFilterStu');
  const admResFilterSem = document.getElementById('admResFilterSem');
  const admResultsBody = document.getElementById('admResultsBody');
  let editingResultId = null;

  function resetAdminResultForm() {
    editingResultId = null;
    if (!admResultForm) return;
    admResultForm.reset();
    if (admResStudent) admResStudent.disabled = false;
    clearFieldErrors(admResultForm);
    document.getElementById('admResFormTitle').textContent = 'Publish Result';
    admResSaveBtn.querySelector('.btn-label').textContent = 'Publish Result';
    admResCancelEditBtn?.classList.add('hidden');
  }
  admResCancelEditBtn?.addEventListener('click', resetAdminResultForm);

  function renderAdminResults(items) {
    if (!admResultsBody) return;
    const sub = document.getElementById('admResSub');
    if (sub) sub.textContent = `${items.length} record${items.length === 1 ? '' : 's'}`;
    clearEl(admResultsBody);
    if (items.length === 0) {
      admResultsBody.appendChild(
        dom('tr', {}, dom('td', { colSpan: 6, className: 'empty-cell' }, buildEmptyState({
          icon: 'award',
          title: 'No results match this filter',
          message: 'Use the form on the left to publish grades for any enrolled student.',
        })))
      );
      return;
    }

    items.forEach((r) => {
      admResultsBody.appendChild(
        dom('tr', {},
          dom('td', { attrs: { 'data-label': 'Student' } },
            dom('strong', { text: r.studentName }),
            dom('div', { className: 'card-subtitle mono', text: r.registrationNo })
          ),
          dom('td', { attrs: { 'data-label': 'Course' } },
            dom('span', { className: 'mono', text: r.courseCode }),
            dom('div', { className: 'card-subtitle', text: r.subject })
          ),
          dom('td', { className: 'mono', attrs: { 'data-label': 'Sem' }, text: `Sem ${r.semester}` }),
          dom('td', { className: 'tabular', attrs: { 'data-label': 'Marks' }, text: `${r.marks}/${r.maxMarks}` }),
          dom('td', { attrs: { 'data-label': 'Grade' } },
            dom('span', { className: `badge ${r.status === 'pass' ? 'badge-active' : 'badge-inactive'}`, text: `${r.grade} · ${r.status}` })
          ),
          dom('td', { attrs: { 'data-label': 'Actions' } },
            dom('div', { className: 'action-group' },
              dom('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Edit',
                on: {
                  click: () => {
                    editingResultId = r.id;
                    if (admResStudent) { admResStudent.value = String(r.studentId || ''); admResStudent.disabled = true; }
                    admResultForm.semester.value = String(r.semester);
                    admResultForm.examSession.value = r.examSession || '';
                    admResultForm.courseCode.value = r.courseCode || '';
                    admResultForm.credits.value = String(r.credits || 4);
                    admResultForm.subject.value = r.subject || '';
                    admResultForm.marks.value = String(r.marks);
                    admResultForm.maxMarks.value = String(r.maxMarks || 100);
                    admResultForm.grade.value = r.grade || '';
                    document.getElementById('admResFormTitle').textContent = `Edit ${r.courseCode}`;
                    admResSaveBtn.querySelector('.btn-label').textContent = 'Save Changes';
                    admResCancelEditBtn?.classList.remove('hidden');
                  },
                },
              }),
              dom('button', {
                type: 'button',
                className: 'btn btn-danger btn-sm',
                text: 'Delete',
                on: {
                  click: () => openConfirmModal({
                    type: 'delete-result',
                    id: r.id,
                    title: 'Delete Result Record',
                    message: `Delete result "${r.courseCode} – ${r.subject}" for ${r.studentName}?`,
                    confirmText: 'Delete',
                    danger: true,
                  }),
                },
              })
            )
          )
        )
      );
    });
  }

  async function loadAdminResults() {
    await ensureStudentOptions([admResStudent, admResFilterStu], ['admResFilterStu']);
    try {
      const p = new URLSearchParams();
      if (admResFilterStu?.value) p.set('studentId', admResFilterStu.value);
      if (admResFilterSem?.value) p.set('semester', admResFilterSem.value);
      const res = await apiRequest(`/api/campus/results${p.toString() ? `?${p.toString()}` : ''}`);
      renderAdminResults(res.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load results.', 'error');
    }
  }

  admResultForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(admResultForm);
    const payload = {
      semester: Number(admResultForm.semester.value),
      examSession: admResultForm.examSession.value.trim() || 'Regular 2026',
      courseCode: admResultForm.courseCode.value.trim().toUpperCase(),
      subject: admResultForm.subject.value.trim(),
      credits: Number(admResultForm.credits.value) || 4,
      marks: Number(admResultForm.marks.value),
      maxMarks: Number(admResultForm.maxMarks.value) || 100,
    };
    if (!editingResultId) payload.studentId = admResStudent?.value || '';
    if (admResultForm.grade.value) payload.grade = admResultForm.grade.value;

    const errors = {};
    if (!editingResultId && !payload.studentId) errors.studentId = 'Select a student';
    if (payload.courseCode.length < 2) errors.courseCode = 'Enter course code';
    if (payload.subject.length < 2) errors.subject = 'Enter subject title';
    if (!Number.isFinite(payload.marks) || payload.marks < 0 || payload.marks > payload.maxMarks) errors.marks = 'Marks must be between 0 and max marks';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(admResultForm, errors);
      triggerShake(admResultForm);
      return;
    }

    const label = editingResultId ? 'Save Changes' : 'Publish Result';
    setButtonLoading(admResSaveBtn, true, 'Saving...', label);
    try {
      await apiRequest(editingResultId ? `/api/campus/results/${editingResultId}` : '/api/campus/results', {
        method: editingResultId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingResultId ? 'Result updated.' : 'Result published.', 'success');
      resetAdminResultForm();
      dirtySections.add('overview');
      await Promise.all([loadAdminResults(), loadStats()]);
    } catch (err) {
      if (err.errors) showFieldErrors(admResultForm, err.errors);
      showToast(err.message || 'Could not save result.', 'error');
    } finally {
      setButtonLoading(admResSaveBtn, false, 'Saving...', editingResultId ? 'Save Changes' : 'Publish Result');
    }
  });
  admResFilterStu?.addEventListener('change', loadAdminResults);
  admResFilterSem?.addEventListener('change', loadAdminResults);
  bindRefreshButton(document.getElementById('admResRefreshBtn'), async () => {
    await loadAdminResults();
    showToast('Results refreshed.', 'success');
  });

  // Bulk Results CSV Import
  const admResultCsvForm = document.getElementById('admResultCsvForm');
  const admResCsvFile = document.getElementById('admResCsvFile');
  const admResCsvImportBtn = document.getElementById('admResCsvImportBtn');
  const admResCsvSummary = document.getElementById('admResCsvSummary');

  document.getElementById('admResFocusCsvBtn')?.addEventListener('click', () => {
    admResultCsvForm?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    admResCsvFile?.focus();
  });

  function downloadSampleResultsCsv() {
    const sampleRegs = [...(admResStudent?.options || [])]
      .filter((o) => o.value)
      .slice(0, 2)
      .map((o) => {
        const m = o.text.match(/\(([^)]+)\)\s*$/);
        return m ? m[1] : 'CS2026-001';
      });
    const r1 = sampleRegs[0] || 'CS2026-001';
    const r2 = sampleRegs[1] || r1;
    const lines = [
      'registrationNo,semester,examSession,courseCode,subject,credits,marks,maxMarks,grade',
      `${r1},3,Fall 2026,CS301,Operating Systems,4,92,100,`,
      `${r2},3,Fall 2026,CS302,Database Systems,4,86,100,`,
    ];
    const blob = new Blob([`${lines.join('\n')}\n`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sims-results-sample.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Sample CSV downloaded.', 'success');
  }

  document.getElementById('admResSampleCsvBtn')?.addEventListener('click', downloadSampleResultsCsv);
  document.getElementById('admResCsvTemplateBtn')?.addEventListener('click', downloadSampleResultsCsv);

  function renderCsvImportReport(isOk, titleText, detailRows = []) {
    if (!admResCsvSummary) return;
    clearEl(admResCsvSummary);
    admResCsvSummary.classList.remove('hidden', 'is-ok', 'is-err');
    admResCsvSummary.classList.add(isOk ? 'is-ok' : 'is-err');
    admResCsvSummary.appendChild(dom('strong', { text: titleText }));
    if (detailRows.length > 0) {
      const list = dom('ul', { className: 'csv-error-list' });
      detailRows.slice(0, 5).forEach((item) => {
        const line = typeof item === 'string'
          ? item
          : `Row ${item.row} (${item.identifier}): ${item.message}`;
        list.appendChild(dom('li', { text: line }));
      });
      if (detailRows.length > 5) {
        list.appendChild(dom('li', { text: `...and ${detailRows.length - 5} more skipped rows.` }));
      }
      admResCsvSummary.appendChild(list);
    }
  }

  admResultCsvForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(admResultCsvForm);
    const file = admResCsvFile?.files?.[0];
    if (!file) {
      showFieldErrors(admResultCsvForm, { file: 'Select a .csv file first' });
      triggerShake(admResultCsvForm);
      return;
    }
    if (!/\.csv$/i.test(file.name) && file.type && !file.type.includes('csv')) {
      showFieldErrors(admResultCsvForm, { file: 'Only .csv files are supported' });
      triggerShake(admResultCsvForm);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showFieldErrors(admResultCsvForm, { file: 'CSV file must be 2 MB or smaller' });
      triggerShake(admResultCsvForm);
      return;
    }

    const fd = new FormData();
    fd.append('file', file);
    if (admResultForm?.examSession?.value?.trim()) {
      fd.append('examSession', admResultForm.examSession.value.trim());
    }

    setButtonLoading(admResCsvImportBtn, true, 'Importing...', 'Upload & Import CSV');
    try {
      const res = await apiRequest('/api/campus/results/import', {
        method: 'POST',
        body: fd,
      });
      const d = res.data || {};
      const summary = `${d.importedCount || 0} imported (${d.createdCount || 0} added, ${d.updatedCount || 0} updated)${d.skippedCount ? `, ${d.skippedCount} skipped` : ''}`;
      renderCsvImportReport(true, summary, d.errors || []);
      showToast(res.message || 'Results CSV imported.', 'success');
      if (admResCsvFile) admResCsvFile.value = '';
      dirtySections.add('overview');
      await Promise.all([loadAdminResults(), loadStats()]);
    } catch (err) {
      renderCsvImportReport(false, err.message || 'CSV import failed.', Array.isArray(err.errors) ? err.errors : []);
      showToast(err.message || 'Could not import CSV results.', 'error');
    } finally {
      setButtonLoading(admResCsvImportBtn, false, 'Importing...', 'Upload & Import CSV');
    }
  });

  // --- 2. Services Desk ---
  const admSvcStatusFilter = document.getElementById('admSvcStatusFilter');
  const admServicesList = document.getElementById('admServicesList');
  const sidebarSvcPendingBadge = document.getElementById('sidebarSvcPendingBadge');

  function syncServiceBadge(items) {
    if (!sidebarSvcPendingBadge) return;
    const pending = (items || []).filter((it) => it.status === 'pending').length;
    sidebarSvcPendingBadge.textContent = String(pending);
    sidebarSvcPendingBadge.classList.toggle('hidden', pending <= 0);
  }

  function renderAdminServices(items) {
    if (!admServicesList) return;
    clearEl(admServicesList);
    if (items.length === 0) {
      admServicesList.appendChild(buildEmptyState({
        icon: 'clipboard',
        title: 'No service requests',
        message: 'Student applications for certificates, transcripts, and campus passes appear here.',
      }));
      return;
    }

    items.forEach((reqItem) => {
      const sel = dom('select', { attrs: { 'aria-label': `Status for ${reqItem.subject}` } },
        dom('option', { value: 'pending', text: 'Pending' }),
        dom('option', { value: 'in_review', text: 'In Review' }),
        dom('option', { value: 'approved', text: 'Approved' }),
        dom('option', { value: 'ready', text: 'Ready for Pickup' }),
        dom('option', { value: 'rejected', text: 'Rejected' })
      );
      sel.value = reqItem.status;

      const noteInput = dom('input', {
        type: 'text',
        value: reqItem.adminNote || '',
        attrs: { placeholder: 'Admin remark / pickup instructions...', maxlength: '400' },
      });

      const saveBtn = dom('button', {
        type: 'button',
        className: 'btn btn-primary btn-sm',
        text: 'Update',
        on: {
          click: async () => {
            setButtonLoading(saveBtn, true, '...', 'Update');
            try {
              await apiRequest(`/api/campus/services/${reqItem.id}`, {
                method: 'PATCH',
                body: { status: sel.value, adminNote: noteInput.value.trim() },
              });
              showToast('Service request updated.', 'success');
              dirtySections.add('overview');
              await Promise.all([loadAdminServices(), loadStats()]);
            } catch (err) {
              showToast(err.message || 'Update failed.', 'error');
              setButtonLoading(saveBtn, false, '...', 'Update');
            }
          },
        },
      });

      admServicesList.appendChild(
        dom('article', { className: 'card admin-stack' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('span', { className: 'eyebrow', text: `${reqItem.studentName} (${reqItem.registrationNo}) · ${reqItem.category}` }),
              dom('h3', { className: 'campus-item-title', text: reqItem.subject })
            ),
            dom('div', { className: 'action-group' },
              reqItem.priority === 'urgent' ? dom('span', { className: 'badge badge-warn', text: 'Urgent' }) : null,
              dom('span', { className: 'eyebrow mono', text: formatDate(reqItem.createdAt) })
            )
          ),
          dom('p', { className: 'card-subtitle', text: reqItem.details }),
          dom('div', { className: 'action-group' },
            sel,
            noteInput,
            saveBtn,
            dom('button', {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              text: 'Delete',
              on: {
                click: () => openConfirmModal({
                  type: 'delete-service',
                  id: reqItem.id,
                  title: 'Delete Service Request',
                  message: `Delete service request "${reqItem.subject}" from ${reqItem.studentName}?`,
                  confirmText: 'Delete',
                  danger: true,
                }),
              },
            })
          )
        )
      );
    });
  }

  async function loadAdminServices() {
    try {
      const q = admSvcStatusFilter?.value ? `?status=${encodeURIComponent(admSvcStatusFilter.value)}` : '';
      const res = await apiRequest(`/api/campus/services${q}`);
      const items = res.data?.items || [];
      if (!admSvcStatusFilter?.value) syncServiceBadge(items);
      renderAdminServices(items);
    } catch (err) {
      showToast(err.message || 'Failed to load service requests.', 'error');
    }
  }
  admSvcStatusFilter?.addEventListener('change', loadAdminServices);
  bindRefreshButton(document.getElementById('admSvcRefreshBtn'), async () => {
    await loadAdminServices();
    showToast('Services refreshed.', 'success');
  });

  // --- 3. Fees & Billing ---
  const admFeeForm = document.getElementById('admFeeForm');
  const admFeeStudent = document.getElementById('admFeeStudent');
  const admFeeSaveBtn = document.getElementById('admFeeSaveBtn');
  const admFeeCancelEditBtn = document.getElementById('admFeeCancelEditBtn');
  const admFeeStatusFilter = document.getElementById('admFeeStatusFilter');
  const admFeeList = document.getElementById('admFeeList');
  let editingFeeId = null;

  function resetAdminFeeForm() {
    editingFeeId = null;
    if (!admFeeForm) return;
    admFeeForm.reset();
    if (admFeeStudent) admFeeStudent.disabled = false;
    clearFieldErrors(admFeeForm);
    document.getElementById('admFeeFormTitle').textContent = 'Issue Fee Invoice';
    admFeeSaveBtn.querySelector('.btn-label').textContent = 'Issue Invoice';
    admFeeCancelEditBtn?.classList.add('hidden');
  }
  admFeeCancelEditBtn?.addEventListener('click', resetAdminFeeForm);

  function renderAdminFees(items) {
    if (!admFeeList) return;
    clearEl(admFeeList);
    if (items.length === 0) {
      admFeeList.appendChild(buildEmptyState({
        icon: 'wallet',
        title: 'No fee invoices',
        message: 'Issue an invoice using the form on the left.',
      }));
      return;
    }

    const badgeMap = {
      paid: { label: 'Paid', cls: 'badge-active' },
      submitted: { label: 'Submitted · Verify', cls: 'badge-info' },
      pending: { label: 'Pending', cls: 'badge-warn' },
      overdue: { label: 'Overdue', cls: 'badge-inactive' },
    };

    items.forEach((f) => {
      const meta = badgeMap[f.status] || { label: f.status, cls: 'badge-info' };
      admFeeList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('span', { className: 'eyebrow', text: `${f.studentName} (${f.registrationNo}) · ${f.term}` }),
              dom('h3', { className: 'campus-item-title', text: `${f.title} (${f.category})` })
            ),
            dom('span', { className: `badge ${meta.cls}`, text: meta.label })
          ),
          dom('div', { className: 'campus-meta-row' },
            dom('span', {}, createIcon('wallet', 'icon-sm'), formatINR(f.amount)),
            dom('span', {}, createIcon('calendar', 'icon-sm'), `Due ${formatDate(f.dueDate)}`),
            f.paymentRef ? dom('span', { className: 'mono', text: `${f.paymentMode}: ${f.paymentRef}` }) : null,
            f.receiptNo ? dom('span', { className: 'mono', text: f.receiptNo }) : null
          ),
          dom('div', { className: 'action-group' },
            f.status !== 'paid'
              ? dom('button', {
                  type: 'button',
                  className: 'btn btn-primary btn-sm',
                  text: f.status === 'submitted' ? 'Verify & Mark Paid' : 'Mark Paid',
                  on: {
                    click: async () => {
                      try {
                        await apiRequest(`/api/campus/fees/${f.id}`, { method: 'PUT', body: { status: 'paid' } });
                        showToast('Invoice marked paid and receipt generated.', 'success');
                        dirtySections.add('overview');
                        await Promise.all([loadAdminFees(), loadStats()]);
                      } catch (err) {
                        showToast(err.message || 'Action failed.', 'error');
                      }
                    },
                  },
                })
              : null,
            dom('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Edit',
              on: {
                click: () => {
                  editingFeeId = f.id;
                  if (admFeeStudent) { admFeeStudent.value = String(f.studentId || ''); admFeeStudent.disabled = true; }
                  admFeeForm.term.value = f.term || '';
                  admFeeForm.category.value = f.category || 'Tuition';
                  admFeeForm.title.value = f.title || '';
                  admFeeForm.amount.value = String(f.amount || '');
                  admFeeForm.dueDate.value = toYmd(f.dueDate);
                  admFeeForm.status.value = f.status === 'submitted' ? 'pending' : f.status;
                  admFeeForm.adminNote.value = f.adminNote || '';
                  document.getElementById('admFeeFormTitle').textContent = 'Edit Fee Invoice';
                  admFeeSaveBtn.querySelector('.btn-label').textContent = 'Save Invoice';
                  admFeeCancelEditBtn?.classList.remove('hidden');
                },
              },
            }),
            dom('button', {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              text: 'Delete',
              on: {
                click: () => openConfirmModal({
                  type: 'delete-fee',
                  id: f.id,
                  title: 'Delete Fee Invoice',
                  message: `Delete invoice "${f.title}" (${formatINR(f.amount)}) for ${f.studentName}?`,
                  confirmText: 'Delete',
                  danger: true,
                }),
              },
            })
          )
        )
      );
    });
  }

  async function loadAdminFees() {
    await ensureStudentOptions([admFeeStudent]);
    try {
      const q = admFeeStatusFilter?.value ? `?status=${encodeURIComponent(admFeeStatusFilter.value)}` : '';
      const res = await apiRequest(`/api/campus/fees${q}`);
      const items = res.data?.items || [];
      const sum = res.data?.summary || {};
      document.getElementById('admFeeTotalVal').textContent = formatINR(sum.totalBilled);
      document.getElementById('admFeePaidVal').textContent = formatINR(sum.totalPaid);
      document.getElementById('admFeeDueVal').textContent = formatINR(sum.balanceDue);
      document.getElementById('admFeeSubVal').textContent = String(sum.submittedCount || 0);
      renderAdminFees(items);
    } catch (err) {
      showToast(err.message || 'Failed to load fees.', 'error');
    }
  }

  admFeeForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(admFeeForm);
    const payload = {
      term: admFeeForm.term.value.trim(),
      category: admFeeForm.category.value,
      title: admFeeForm.title.value.trim(),
      amount: Number(admFeeForm.amount.value),
      dueDate: admFeeForm.dueDate.value,
      status: admFeeForm.status.value,
      adminNote: admFeeForm.adminNote.value.trim(),
    };
    if (!editingFeeId) payload.studentId = admFeeStudent?.value || '';

    const errors = {};
    if (!editingFeeId && !payload.studentId) errors.studentId = 'Select a student';
    if (payload.title.length < 2) errors.title = 'Enter fee title';
    if (!Number.isFinite(payload.amount) || payload.amount < 1) errors.amount = 'Enter valid amount';
    if (!payload.dueDate) errors.dueDate = 'Choose due date';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(admFeeForm, errors);
      triggerShake(admFeeForm);
      return;
    }

    const label = editingFeeId ? 'Save Invoice' : 'Issue Invoice';
    setButtonLoading(admFeeSaveBtn, true, 'Saving...', label);
    try {
      await apiRequest(editingFeeId ? `/api/campus/fees/${editingFeeId}` : '/api/campus/fees', {
        method: editingFeeId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingFeeId ? 'Fee invoice updated.' : 'Fee invoice issued.', 'success');
      resetAdminFeeForm();
      dirtySections.add('overview');
      await Promise.all([loadAdminFees(), loadStats()]);
    } catch (err) {
      if (err.errors) showFieldErrors(admFeeForm, err.errors);
      showToast(err.message || 'Could not save invoice.', 'error');
    } finally {
      setButtonLoading(admFeeSaveBtn, false, 'Saving...', editingFeeId ? 'Save Invoice' : 'Issue Invoice');
    }
  });
  admFeeStatusFilter?.addEventListener('change', loadAdminFees);
  bindRefreshButton(document.getElementById('admFeeRefreshBtn'), async () => {
    await loadAdminFees();
    showToast('Fee ledger refreshed.', 'success');
  });

  // --- 4. Calendar ---
  const admCalForm = document.getElementById('admCalForm');
  const admCalSaveBtn = document.getElementById('admCalSaveBtn');
  const admCalCancelEditBtn = document.getElementById('admCalCancelEditBtn');
  const admCalList = document.getElementById('admCalList');
  let editingCalId = null;

  function resetAdminCalForm() {
    editingCalId = null;
    if (!admCalForm) return;
    admCalForm.reset();
    clearFieldErrors(admCalForm);
    document.getElementById('admCalFormTitle').textContent = 'Add Calendar Item';
    admCalSaveBtn.querySelector('.btn-label').textContent = 'Save Entry';
    admCalCancelEditBtn?.classList.add('hidden');
  }
  admCalCancelEditBtn?.addEventListener('click', resetAdminCalForm);

  function renderAdminCalendar(items) {
    if (!admCalList) return;
    clearEl(admCalList);
    if (items.length === 0) {
      admCalList.appendChild(buildEmptyState({
        icon: 'calendar',
        title: 'No calendar items published',
        message: 'Add semester dates, holidays, or exam schedules on the left.',
      }));
      return;
    }

    items.forEach((c) => {
      admCalList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('strong', { className: 'campus-item-title', text: c.title }),
              dom('div', { className: 'card-subtitle mono', text: `${toYmd(c.date)}${c.location ? ` · ${c.location}` : ''}` })
            ),
            dom('span', { className: 'badge badge-info', text: c.category })
          ),
          c.description ? dom('p', { className: 'card-subtitle', text: c.description }) : null,
          dom('div', { className: 'action-group' },
            dom('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Edit',
              on: {
                click: () => {
                  editingCalId = c.id;
                  admCalForm.title.value = c.title || '';
                  admCalForm.date.value = toYmd(c.date);
                  admCalForm.category.value = c.category || 'academic';
                  admCalForm.location.value = c.location || '';
                  admCalForm.description.value = c.description || '';
                  document.getElementById('admCalFormTitle').textContent = 'Edit Calendar Item';
                  admCalSaveBtn.querySelector('.btn-label').textContent = 'Save Changes';
                  admCalCancelEditBtn?.classList.remove('hidden');
                },
              },
            }),
            dom('button', {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              text: 'Delete',
              on: {
                click: () => openConfirmModal({
                  type: 'delete-calendar',
                  id: c.id,
                  title: 'Delete Calendar Entry',
                  message: `Delete calendar entry "${c.title}"?`,
                  confirmText: 'Delete',
                  danger: true,
                }),
              },
            })
          )
        )
      );
    });
  }

  async function loadAdminCalendar() {
    try {
      const res = await apiRequest('/api/campus/calendar');
      renderAdminCalendar(res.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load calendar.', 'error');
    }
  }

  admCalForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(admCalForm);
    const payload = {
      title: admCalForm.title.value.trim(),
      date: admCalForm.date.value,
      category: admCalForm.category.value,
      location: admCalForm.location.value.trim(),
      description: admCalForm.description.value.trim(),
    };
    if (payload.title.length < 2 || !payload.date) {
      showFieldErrors(admCalForm, { title: payload.title.length < 2 ? 'Title min 2 chars' : undefined });
      triggerShake(admCalForm);
      return;
    }

    const label = editingCalId ? 'Save Changes' : 'Save Entry';
    setButtonLoading(admCalSaveBtn, true, 'Saving...', label);
    try {
      await apiRequest(editingCalId ? `/api/campus/calendar/${editingCalId}` : '/api/campus/calendar', {
        method: editingCalId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingCalId ? 'Calendar item updated.' : 'Calendar item added.', 'success');
      resetAdminCalForm();
      await loadAdminCalendar();
    } catch (err) {
      if (err.errors) showFieldErrors(admCalForm, err.errors);
      showToast(err.message || 'Could not save calendar item.', 'error');
    } finally {
      setButtonLoading(admCalSaveBtn, false, 'Saving...', editingCalId ? 'Save Changes' : 'Save Entry');
    }
  });
  bindRefreshButton(document.getElementById('admCalRefreshBtn'), async () => {
    await loadAdminCalendar();
    showToast('Calendar refreshed.', 'success');
  });

  // --- 5. Campus Events & Attendees ---
  const admEvtForm = document.getElementById('admEvtForm');
  const admEvtSaveBtn = document.getElementById('admEvtSaveBtn');
  const admEvtCancelEditBtn = document.getElementById('admEvtCancelEditBtn');
  const admEvtList = document.getElementById('admEvtList');
  const evtAttendeesBackdrop = document.getElementById('evtAttendeesBackdrop');
  const evtAttendeesModal = document.getElementById('evtAttendeesModal');
  const evtAttendeesList = document.getElementById('evtAttendeesList');
  const evtAttendeesCtrl = bindModal(evtAttendeesBackdrop, evtAttendeesModal, ['closeEvtAttendeesBtn']);
  let editingEvtId = null;

  function resetAdminEvtForm() {
    editingEvtId = null;
    if (!admEvtForm) return;
    admEvtForm.reset();
    clearFieldErrors(admEvtForm);
    document.getElementById('admEvtFormTitle').textContent = 'Create Event';
    admEvtSaveBtn.querySelector('.btn-label').textContent = 'Save Event';
    admEvtCancelEditBtn?.classList.add('hidden');
  }
  admEvtCancelEditBtn?.addEventListener('click', resetAdminEvtForm);

  function renderAdminEvents(items) {
    if (!admEvtList) return;
    clearEl(admEvtList);
    if (items.length === 0) {
      admEvtList.appendChild(buildEmptyState({
        icon: 'ticket',
        title: 'No campus events published',
        message: 'Create workshops, career fairs, or tech talks on the left so students can register.',
      }));
      return;
    }

    items.forEach((ev) => {
      admEvtList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('span', { className: 'eyebrow', text: `${ev.category} · ${ev.organizer}` }),
              dom('h3', { className: 'campus-item-title', text: ev.title })
            ),
            dom('span', { className: `badge ${ev.isOpen ? 'badge-active' : 'badge-inactive'}`, text: ev.isOpen ? 'Open' : 'Closed' })
          ),
          dom('div', { className: 'campus-meta-row' },
            dom('span', {}, createIcon('calendar', 'icon-sm'), `${toYmd(ev.eventDate)} · ${ev.timeSlot}`),
            dom('span', {}, createIcon('map-pin', 'icon-sm'), ev.venue),
            dom('span', { className: 'mono', text: `${ev.registeredCount} / ${ev.maxSeats} registered` })
          ),
          dom('div', { className: 'action-group' },
            dom('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: `Attendees (${ev.registeredCount})`,
              on: {
                click: () => {
                  document.getElementById('evtAttendeesTitle').textContent = ev.title;
                  document.getElementById('evtAttendeesSub').textContent = `${ev.registeredCount} of ${ev.maxSeats} seats filled`;
                  clearEl(evtAttendeesList);
                  const regs = ev.registrations || [];
                  if (regs.length === 0) {
                    evtAttendeesList.appendChild(buildEmptyState({ icon: 'users', title: 'No registrations yet', message: 'Students who register will appear here.' }));
                  } else {
                    regs.forEach((r) => {
                      evtAttendeesList.appendChild(
                        dom('div', { className: 'campus-item-card' },
                          dom('strong', { text: `${r.studentName} (${r.registrationNo})` }),
                          dom('span', { className: 'card-subtitle', text: `${r.department} · Registered ${formatDate(r.registeredAt)}` })
                        )
                      );
                    });
                  }
                  evtAttendeesCtrl.open();
                },
              },
            }),
            dom('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: ev.isOpen ? 'Close Reg' : 'Open Reg',
              on: {
                click: async () => {
                  try {
                    await apiRequest(`/api/campus/events/${ev.id}`, { method: 'PUT', body: { isOpen: !ev.isOpen } });
                    await loadAdminEvents();
                  } catch (err) {
                    showToast(err.message || 'Could not toggle registration.', 'error');
                  }
                },
              },
            }),
            dom('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Edit',
              on: {
                click: () => {
                  editingEvtId = ev.id;
                  admEvtForm.title.value = ev.title || '';
                  admEvtForm.category.value = ev.category || 'Tech';
                  admEvtForm.eventDate.value = toYmd(ev.eventDate);
                  admEvtForm.timeSlot.value = ev.timeSlot || '';
                  admEvtForm.maxSeats.value = String(ev.maxSeats || 120);
                  admEvtForm.venue.value = ev.venue || '';
                  admEvtForm.organizer.value = ev.organizer || '';
                  admEvtForm.description.value = ev.description || '';
                  document.getElementById('admEvtFormTitle').textContent = 'Edit Event';
                  admEvtSaveBtn.querySelector('.btn-label').textContent = 'Save Changes';
                  admEvtCancelEditBtn?.classList.remove('hidden');
                },
              },
            }),
            dom('button', {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              text: 'Delete',
              on: {
                click: () => openConfirmModal({
                  type: 'delete-event',
                  id: ev.id,
                  title: 'Delete Campus Event',
                  message: `Delete event "${ev.title}" (${ev.registeredCount} registered)?`,
                  confirmText: 'Delete',
                  danger: true,
                }),
              },
            })
          )
        )
      );
    });
  }

  async function loadAdminEvents() {
    try {
      const res = await apiRequest('/api/campus/events?includeRegistrations=true');
      renderAdminEvents(res.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load events.', 'error');
    }
  }

  admEvtForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(admEvtForm);
    const payload = {
      title: admEvtForm.title.value.trim(),
      category: admEvtForm.category.value,
      eventDate: admEvtForm.eventDate.value,
      timeSlot: admEvtForm.timeSlot.value.trim(),
      maxSeats: Number(admEvtForm.maxSeats.value) || 120,
      venue: admEvtForm.venue.value.trim(),
      organizer: admEvtForm.organizer.value.trim(),
      description: admEvtForm.description.value.trim(),
    };
    if (payload.title.length < 3 || !payload.eventDate || payload.venue.length < 2) {
      showFieldErrors(admEvtForm, { title: payload.title.length < 3 ? 'Min 3 chars' : undefined });
      triggerShake(admEvtForm);
      return;
    }

    const label = editingEvtId ? 'Save Changes' : 'Save Event';
    setButtonLoading(admEvtSaveBtn, true, 'Saving...', label);
    try {
      await apiRequest(editingEvtId ? `/api/campus/events/${editingEvtId}` : '/api/campus/events', {
        method: editingEvtId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingEvtId ? 'Event updated.' : 'Event created.', 'success');
      resetAdminEvtForm();
      dirtySections.add('overview');
      await Promise.all([loadAdminEvents(), loadStats()]);
    } catch (err) {
      if (err.errors) showFieldErrors(admEvtForm, err.errors);
      showToast(err.message || 'Could not save event.', 'error');
    } finally {
      setButtonLoading(admEvtSaveBtn, false, 'Saving...', editingEvtId ? 'Save Changes' : 'Save Event');
    }
  });
  bindRefreshButton(document.getElementById('admEvtRefreshBtn'), async () => {
    await loadAdminEvents();
    showToast('Events refreshed.', 'success');
  });

  // --- 6. Mentors & Student Inquiries ---
  const admMntForm = document.getElementById('admMntForm');
  const admMntPrefillFac = document.getElementById('admMntPrefillFac');
  const admMntSaveBtn = document.getElementById('admMntSaveBtn');
  const admMntCancelEditBtn = document.getElementById('admMntCancelEditBtn');
  const admMntList = document.getElementById('admMntList');
  const admMntInquiriesList = document.getElementById('admMntInquiriesList');
  let editingMentorId = null;

  function resetAdminMentorForm() {
    editingMentorId = null;
    if (!admMntForm) return;
    admMntForm.reset();
    clearFieldErrors(admMntForm);
    document.getElementById('admMntFormTitle').textContent = 'Add Mentor Profile';
    admMntSaveBtn.querySelector('.btn-label').textContent = 'Save Mentor';
    admMntCancelEditBtn?.classList.add('hidden');
  }
  admMntCancelEditBtn?.addEventListener('click', resetAdminMentorForm);

  admMntPrefillFac?.addEventListener('change', () => {
    const id = admMntPrefillFac.value;
    if (!id || !admMntForm) return;
    const fac = cachedFacultyList.find((f) => String(f.id) === id);
    if (!fac) return;
    admMntForm.name.value = fac.name || '';
    admMntForm.email.value = fac.email || '';
    if (!admMntForm.department.value.trim()) admMntForm.department.value = 'Computer Science';
  });

  function renderAdminMentors(mentors, inquiries) {
    if (admMntList) {
      clearEl(admMntList);
      if (mentors.length === 0) {
        admMntList.appendChild(buildEmptyState({
          icon: 'message-circle',
          title: 'No mentor profiles yet',
          message: 'Add a faculty mentor on the left so students can send inquiries.',
        }));
      } else {
        mentors.forEach((m, idx) => {
          const av = dom('span');
          renderAvatar(av, { name: m.name, sizeClass: 'avatar-md', colorShift: idx });
          if (m.hasPhoto && m.userId) {
            fetchCachedPhoto(`/api/auth/users/${m.userId}/photo`)
              .then((url) => {
                if (url) renderAvatar(av, { name: m.name, photoUrl: url, sizeClass: 'avatar-md', colorShift: idx });
              })
              .catch((photoErr) => console.warn('Mentor avatar unavailable:', m.userId, photoErr));
          }
          admMntList.appendChild(
            dom('article', { className: 'campus-item-card' },
              dom('div', { className: 'user-cell' }, av,
                dom('div', { className: 'user-cell-meta' },
                  dom('div', { className: 'action-group' },
                    dom('strong', { className: 'user-cell-name', text: m.name }),
                    m.isFaculty ? dom('span', { className: 'badge badge-info', text: 'Faculty Mentor' }) : null
                  ),
                  dom('div', { className: 'card-subtitle user-cell-sub', text: `${m.designation} · ${m.department}` })
                )
              ),
              dom('span', { className: 'eyebrow', text: `${m.email} · ${m.officeRoom}` }),
              dom('div', { className: 'action-group' },
                dom('button', {
                  type: 'button',
                  className: 'btn btn-secondary btn-sm',
                  text: m.isActive ? 'Deactivate' : 'Activate',
                  on: {
                    click: async () => {
                      await apiRequest(`/api/campus/mentors/${m.id}`, { method: 'PUT', body: { isActive: !m.isActive } });
                      dirtySections.add('overview');
                      await Promise.all([loadAdminMentors(), loadStats()]);
                    },
                  },
                }),
                dom('button', {
                  type: 'button',
                  className: 'btn btn-secondary btn-sm',
                  text: 'Edit',
                  on: {
                    click: () => {
                      editingMentorId = m.id;
                      admMntForm.name.value = m.name || '';
                      admMntForm.email.value = m.email || '';
                      admMntForm.department.value = m.department || '';
                      admMntForm.designation.value = m.designation || '';
                      admMntForm.officeRoom.value = m.officeRoom || '';
                      admMntForm.officeHours.value = m.officeHours || '';
                      admMntForm.specialization.value = m.specialization || '';
                      document.getElementById('admMntFormTitle').textContent = 'Edit Mentor Profile';
                      admMntSaveBtn.querySelector('.btn-label').textContent = 'Save Changes';
                      admMntCancelEditBtn?.classList.remove('hidden');
                    },
                  },
                }),
                dom('button', {
                  type: 'button',
                  className: 'btn btn-danger btn-sm',
                  text: 'Delete',
                  on: {
                    click: () => openConfirmModal({
                      type: 'delete-mentor',
                      id: m.id,
                      title: 'Remove Mentor',
                      message: `Remove mentor "${m.name}" and associated student inquiries?`,
                      confirmText: 'Remove',
                      danger: true,
                    }),
                  },
                })
              )
            )
          );
        });
      }
    }

    if (admMntInquiriesList) {
      clearEl(admMntInquiriesList);
      if (inquiries.length === 0) {
        admMntInquiriesList.appendChild(buildEmptyState({
          icon: 'mail',
          title: 'No mentor inquiries yet',
          message: 'Messages sent by students to mentors appear here for reply.',
        }));
      } else {
        inquiries.forEach((inq) => {
          const stSel = dom('select', {},
            dom('option', { value: 'open', text: 'Open' }),
            dom('option', { value: 'replied', text: 'Replied' }),
            dom('option', { value: 'resolved', text: 'Resolved' })
          );
          stSel.value = inq.status;
          const replyInp = dom('input', {
            type: 'text',
            value: inq.reply || '',
            attrs: { placeholder: 'Write guidance / reply for student...', maxlength: '800' },
          });
          const replyBtn = dom('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: 'Save Reply',
            on: {
              click: async () => {
                setButtonLoading(replyBtn, true, '...', 'Save Reply');
                try {
                  await apiRequest(`/api/campus/mentor-inquiries/${inq.id}`, {
                    method: 'PATCH',
                    body: { status: stSel.value, reply: replyInp.value.trim() },
                  });
                  showToast('Inquiry reply saved.', 'success');
                  dirtySections.add('overview');
                  await Promise.all([loadAdminMentors(), loadStats()]);
                } catch (err) {
                  showToast(err.message || 'Could not save reply.', 'error');
                  setButtonLoading(replyBtn, false, '...', 'Save Reply');
                }
              },
            },
          });

          admMntInquiriesList.appendChild(
            dom('article', { className: 'campus-item-card' },
              dom('div', { className: 'campus-item-head' },
                dom('div', {},
                  dom('span', { className: 'eyebrow', text: `${inq.studentName} (${inq.registrationNo}) -> ${inq.mentorName}` }),
                  dom('h4', { className: 'campus-item-title', text: inq.subject })
                ),
                dom('span', { className: `badge ${inq.status === 'resolved' ? 'badge-active' : inq.status === 'replied' ? 'badge-info' : 'badge-warn'}`, text: inq.status })
              ),
              dom('p', { className: 'card-subtitle', text: inq.message }),
              dom('div', { className: 'action-group' }, stSel, replyInp, replyBtn)
            )
          );
        });
      }
    }
  }

  async function loadAdminMentors() {
    try {
      const [facRes, mRes, iRes] = await Promise.all([
        cachedFacultyList.length > 0 ? Promise.resolve(null) : apiRequest('/api/admin/users?role=faculty&limit=100').catch(() => null),
        apiRequest('/api/campus/mentors?all=true'),
        apiRequest('/api/campus/mentor-inquiries'),
      ]);
      if (facRes?.data?.items) cachedFacultyList = facRes.data.items;
      if (admMntPrefillFac) {
        const prev = admMntPrefillFac.value;
        clearEl(admMntPrefillFac);
        admMntPrefillFac.appendChild(dom('option', { value: '', text: 'Choose faculty account...' }));
        cachedFacultyList.forEach((f) => admMntPrefillFac.appendChild(dom('option', { value: f.id, text: `${f.name} (${f.email})` })));
        if (prev) admMntPrefillFac.value = prev;
      }
      renderAdminMentors(mRes.data?.items || [], iRes.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load mentors.', 'error');
    }
  }

  admMntForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(admMntForm);
    const payload = {
      name: admMntForm.name.value.trim(),
      email: admMntForm.email.value.trim().toLowerCase(),
      department: admMntForm.department.value.trim(),
      designation: admMntForm.designation.value.trim(),
      officeRoom: admMntForm.officeRoom.value.trim(),
      officeHours: admMntForm.officeHours.value.trim(),
      specialization: admMntForm.specialization.value.trim(),
    };
    const errors = {};
    if (payload.name.length < 2) errors.name = 'Name min 2 chars';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) errors.email = 'Valid email required';
    if (payload.department.length < 2) errors.department = 'Department required';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(admMntForm, errors);
      triggerShake(admMntForm);
      return;
    }

    const label = editingMentorId ? 'Save Changes' : 'Save Mentor';
    setButtonLoading(admMntSaveBtn, true, 'Saving...', label);
    try {
      await apiRequest(editingMentorId ? `/api/campus/mentors/${editingMentorId}` : '/api/campus/mentors', {
        method: editingMentorId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingMentorId ? 'Mentor updated.' : 'Mentor added.', 'success');
      resetAdminMentorForm();
      dirtySections.add('overview');
      await Promise.all([loadAdminMentors(), loadStats()]);
    } catch (err) {
      if (err.errors) showFieldErrors(admMntForm, err.errors);
      showToast(err.message || 'Could not save mentor.', 'error');
    } finally {
      setButtonLoading(admMntSaveBtn, false, 'Saving...', editingMentorId ? 'Save Changes' : 'Save Mentor');
    }
  });
  bindRefreshButton(document.getElementById('admMntRefreshBtn'), async () => {
    await loadAdminMentors();
    showToast('Mentors refreshed.', 'success');
  });

  function renderBellList(items) {
    renderBellPopoverList(bellList, bellBadge, items, {
      showAudience: true,
      onSelect: () => {
        bellPopover.classList.add('hidden');
        switchSection('announcements');
      },
    });
  }

  function renderAdminAnnouncements(items) {
    cachedAnnouncements = items || [];
    renderBellList(cachedAnnouncements);

    const q = annFilter.search.trim().toLowerCase();
    const visible = cachedAnnouncements.filter((a) => {
      if (annFilter.audience && a.audience !== annFilter.audience) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.body.toLowerCase().includes(q)) return false;
      return true;
    });

    if (annCountSub) {
      annCountSub.textContent = `${visible.length} of ${cachedAnnouncements.length} notice${cachedAnnouncements.length === 1 ? '' : 's'}`;
    }

    clearEl(adminAnnList);
    if (cachedAnnouncements.length === 0) {
      adminAnnList.appendChild(buildEmptyState({ icon: 'megaphone', title: 'No announcements', message: 'Use the composer to broadcast notices.' }));
      return;
    }
    if (visible.length === 0) {
      adminAnnList.appendChild(buildEmptyState({
        icon: 'search',
        title: 'No matching notices',
        message: 'Try clearing the audience tab or search filter.',
        actionLabel: 'Reset filters',
        onAction: () => {
          annFilter.audience = '';
          annFilter.search = '';
          if (annSearchInput) annSearchInput.value = '';
          syncAnnAudSegmented('');
          renderAdminAnnouncements(cachedAnnouncements);
        },
      }));
      return;
    }

    visible.forEach((a) => {
      adminAnnList.appendChild(renderAnnouncementCard(a, {
        metaPrefix: 'By',
        actions: [
          dom('button', {
            type: 'button', className: 'btn btn-secondary btn-sm', text: a.pinned ? 'Unpin' : 'Pin',
            on: {
              click: async () => {
                try {
                  await apiRequest(`/api/announcements/${a.id}`, { method: 'PUT', body: { pinned: !a.pinned } });
                  showToast(a.pinned ? 'Unpinned.' : 'Pinned to top.', 'success');
                  await loadAnnouncements();
                } catch (err) { showToast(err.message || 'Could not toggle pin.', 'error'); }
              },
            },
          }),
          dom('button', {
            type: 'button', className: 'btn btn-secondary btn-sm', text: 'Edit',
            on: {
              click: () => {
                editingAnnId = a.id;
                adminAnnForm.title.value = a.title;
                adminAnnForm.body.value = a.body;
                adminAnnForm.audience.value = a.audience;
                adminAnnForm.pinned.checked = Boolean(a.pinned);
                syncAnnCharMeter(a.body.length);
                if (admAnnEditBanner) {
                  admAnnEditBanner.textContent = `Editing "${a.title}" — save changes or cancel.`;
                  admAnnEditBanner.classList.remove('hidden');
                }
                admAnnCancelBtn.classList.remove('hidden');
                admAnnSubmitBtn.querySelector('.btn-label').textContent = 'Save Update';
                adminAnnForm.title.focus();
              },
            },
          }),
          dom('button', {
            type: 'button', className: 'btn btn-danger btn-sm', text: 'Delete',
            on: {
              click: () => openConfirmModal({
                type: 'delete-ann', id: a.id, title: 'Delete Announcement',
                message: `Delete announcement "${a.title}" permanently?`, confirmText: 'Delete', danger: true,
              }),
            },
          }),
        ],
      }));
    });
    applyStagger(adminAnnList);
  }

  async function loadAnnouncements() {
    try {
      const res = await apiRequest('/api/announcements?limit=50');
      renderAdminAnnouncements(res.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load announcements.', 'error');
    }
  }

  annSearchInput?.addEventListener('input', debounce(() => {
    annFilter.search = annSearchInput.value;
    renderAdminAnnouncements(cachedAnnouncements);
  }, 180));

  function syncAnnCharMeter(len) {
    admAnnCharCount.textContent = `${len} / 2000 characters`;
    if (admAnnCharBar) {
      admAnnCharBar.style.width = `${Math.min(100, Math.round((len / 2000) * 100))}%`;
      admAnnCharBar.classList.toggle('warn', len >= 1600 && len < 1900);
      admAnnCharBar.classList.toggle('danger', len >= 1900);
    }
  }
  admAnnBodyInput.addEventListener('input', () => syncAnnCharMeter(admAnnBodyInput.value.length));

  function resetAnnForm() {
    editingAnnId = null;
    adminAnnForm.reset();
    syncAnnCharMeter(0);
    clearFieldErrors(adminAnnForm);
    if (admAnnEditBanner) { admAnnEditBanner.textContent = ''; admAnnEditBanner.classList.add('hidden'); }
    admAnnCancelBtn.classList.add('hidden');
    admAnnSubmitBtn.querySelector('.btn-label').textContent = 'Publish Announcement';
  }
  admAnnCancelBtn.addEventListener('click', resetAnnForm);

  adminAnnForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(adminAnnForm);
    const payload = {
      title: adminAnnForm.title.value.trim(),
      body: adminAnnForm.body.value.trim(),
      audience: adminAnnForm.audience.value,
      pinned: adminAnnForm.pinned.checked,
    };
    const errors = {};
    if (payload.title.length < 3 || payload.title.length > 120) errors.title = 'Title must be 3–120 chars';
    if (!payload.body || payload.body.length > 2000) errors.body = 'Body must be 1–2000 chars';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(adminAnnForm, errors);
      triggerShake(adminAnnForm);
      return;
    }

    const label = editingAnnId ? 'Save Update' : 'Publish Announcement';
    setButtonLoading(admAnnSubmitBtn, true, 'Saving...', label);
    try {
      await apiRequest(editingAnnId ? `/api/announcements/${editingAnnId}` : '/api/announcements', {
        method: editingAnnId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingAnnId ? 'Announcement updated.' : 'Announcement published.', 'success');
      resetAnnForm();
      await loadAnnouncements();
    } catch (err) {
      if (err.errors) showFieldErrors(adminAnnForm, err.errors);
      showToast(err.message || 'Could not save announcement.', 'error');
    } finally {
      setButtonLoading(admAnnSubmitBtn, false, 'Saving...', editingAnnId ? 'Save Update' : 'Publish Announcement');
    }
  });

  function applyStudentFiltersFromForm() {
    Object.assign(studentState, {
      search: studentFilterForm.search.value.trim(),
      department: studentFilterForm.department.value.trim(),
      year: studentFilterForm.year.value,
      isActive: studentFilterForm.isActive.value,
      limit: Number.parseInt(studentFilterForm.limit.value, 10) || 10,
      page: 1,
    });
    syncStuStatusSegmented(studentState.isActive);
    loadStudents();
  }
  studentFilterForm.addEventListener('submit', (e) => { e.preventDefault(); applyStudentFiltersFromForm(); });
  ['year', 'isActive', 'limit'].forEach((field) => studentFilterForm[field]?.addEventListener('change', applyStudentFiltersFromForm));
  const debouncedStudentSearch = debounce(applyStudentFiltersFromForm, 250);
  studentFilterForm.search.addEventListener('input', debouncedStudentSearch);
  studentFilterForm.department.addEventListener('input', debouncedStudentSearch);

  function resetStudentFilters() {
    studentFilterForm.reset();
    Object.assign(studentState, { search: '', department: '', year: '', isActive: '', limit: 10, sort: 'newest', page: 1 });
    syncStuStatusSegmented('');
    resetSortHeaders();
    loadStudents();
  }
  stuResetBtn.addEventListener('click', resetStudentFilters);
  stuPrevBtn.addEventListener('click', () => { if (studentState.page > 1) { studentState.page -= 1; loadStudents(); } });
  stuNextBtn.addEventListener('click', () => {
    if (studentState.page < Math.max(1, Math.ceil(studentState.total / studentState.limit))) { studentState.page += 1; loadStudents(); }
  });

  function applyUserFiltersFromForm() {
    Object.assign(userState, {
      search: userFilterForm.search.value.trim(),
      isActive: userFilterForm.isActive.value,
      limit: Number.parseInt(userFilterForm.limit.value, 10) || 10,
      page: 1,
    });
    loadUsers();
  }
  userFilterForm.addEventListener('submit', (e) => { e.preventDefault(); applyUserFiltersFromForm(); });
  userFilterForm.isActive.addEventListener('change', applyUserFiltersFromForm);
  userFilterForm.limit?.addEventListener('change', applyUserFiltersFromForm);
  userFilterForm.search.addEventListener('input', debounce(applyUserFiltersFromForm, 250));

  function resetUserFilters() {
    userFilterForm.reset();
    Object.assign(userState, { search: '', role: '', isActive: '', limit: 10, page: 1 });
    syncUserRoleSegmented('');
    loadUsers();
  }
  usrResetBtn.addEventListener('click', resetUserFilters);
  usrPrevBtn.addEventListener('click', () => { if (userState.page > 1) { userState.page -= 1; loadUsers(); } });
  usrNextBtn.addEventListener('click', () => {
    if (userState.page < Math.max(1, Math.ceil(userState.total / userState.limit))) { userState.page += 1; loadUsers(); }
  });

  if (facultyFilterForm) {
    facultyFilterForm.addEventListener('submit', (e) => e.preventDefault());
    facSearchInput.addEventListener('input', debounce(renderFacultyGrid, 160));
    facStatusSelect.addEventListener('change', renderFacultyGrid);
    document.getElementById('facResetBtn').addEventListener('click', () => {
      facultyFilterForm.reset();
      renderFacultyGrid();
    });
  }

  function validateStudentPayload(payload, { requireAuth = false } = {}) {
    const errors = {};
    if (payload.name.length < 2 || payload.name.length > 100) errors.name = 'Name must be 2–100 chars';
    if (requireAuth && (!payload.email || payload.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))) {
      errors.email = 'Valid email required';
    }
    if (!/^[A-Za-z0-9/-]{3,30}$/.test(payload.registrationNo)) errors.registrationNo = '3–30 chars (letters, digits, -, /)';
    if (payload.department.length < 2 || payload.department.length > 100) errors.department = '2–100 chars';
    else if (payload.department.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.department)) errors.department = 'Enter a department name, not an email';
    else if (!/[A-Za-z]/.test(payload.department)) errors.department = 'Department must include letters';
    if (!Number.isInteger(payload.year) || payload.year < 1 || payload.year > 6) errors.year = 'Year 1–6';
    if (!/^\+?\d{7,15}$/.test(payload.phone)) errors.phone = '7–15 digits with optional +';
    if (payload.address.length > 300) errors.address = 'Max 300 chars';
    if (requireAuth && (payload.password.length < 8 || payload.password.length > 72 || !/[A-Za-z]/.test(payload.password) || !/\d/.test(payload.password))) {
      errors.password = '8–72 chars with at least 1 letter and 1 number';
    }
    return errors;
  }

  editStudentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!editingStudentId) return;
    clearFieldErrors(editStudentForm);

    const payload = {
      name: editStudentForm.name.value.trim(),
      registrationNo: editStudentForm.registrationNo.value.trim().toUpperCase(),
      department: editStudentForm.department.value.trim(),
      year: Number.parseInt(editStudentForm.year.value, 10),
      phone: editStudentForm.phone.value.trim(),
      address: editStudentForm.address.value.trim(),
    };
    const errors = validateStudentPayload(payload);
    if (Object.keys(errors).length > 0) {
      showFieldErrors(editStudentForm, errors);
      triggerShake(editStudentForm);
      return;
    }

    setButtonLoading(saveEditStudentBtn, true, 'Saving...', 'Save Changes');
    try {
      await apiRequest(`/api/students/${editingStudentId}`, { method: 'PUT', body: payload });
      editModalCtrl.close(false);
      showToast('Student updated.', 'success');
      await markDirtyAndSync('students', 'users');
      if (returnToDrawerStudentId) {
        const rid = returnToDrawerStudentId;
        returnToDrawerStudentId = null;
        openStudentDrawer(rid);
      }
    } catch (err) {
      if (err.errors) showFieldErrors(editStudentForm, err.errors);
      showToast(err.message || 'Update failed.', 'error');
    } finally {
      setButtonLoading(saveEditStudentBtn, false, 'Saving...', 'Save Changes');
    }
  });

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!pendingConfirm) return;
    const action = pendingConfirm;
    pendingConfirm = null;
    setButtonLoading(confirmDeleteBtn, true, 'Processing...', action.confirmText || 'Confirm');
    try {
      if (action.type === 'delete-student') {
        await apiRequest(`/api/students/${action.id}`, { method: 'DELETE' });
        selectedStudentIds.delete(action.id);
        syncSelectionBadge();
        if (action.rowEl) action.rowEl.classList.add('row-fade-out');
        deleteModalCtrl.close(false);
        showToast('Student deleted.', 'success');
        setTimeout(() => markDirtyAndSync('students', 'users'), 180);
      } else if (action.type === 'bulk-status') {
        const res = await apiRequest('/api/admin/students/bulk-status', { method: 'PATCH', body: { studentIds: action.studentIds, isActive: action.nextActive } });
        clearStudentSelection();
        deleteModalCtrl.close(false);
        showToast(res?.message || 'Students updated.', 'success');
        await markDirtyAndSync('students', 'users');
      } else if (action.type === 'bulk-delete') {
        const res = await apiRequest('/api/admin/students/bulk-delete', { method: 'POST', body: { studentIds: action.studentIds } });
        clearStudentSelection();
        deleteModalCtrl.close(false);
        showToast(res?.message || 'Selected students deleted.', 'success');
        await markDirtyAndSync('students', 'users');
      } else if (action.type === 'delete-ann') {
        await apiRequest(`/api/announcements/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Announcement deleted.', 'success');
        await loadAnnouncements();
      } else if (action.type === 'delete-campus-img') {
        await apiRequest(`/api/showcase/${action.id}`, { method: 'DELETE' });
        clearPhotoCache();
        if (currentAdminCoverId && currentAdminCoverId === action.id) {
          currentAdminCoverId = null;
          if (currentAdmin) currentAdmin.coverImageId = null;
          await admCoverCtrl.applyCover(null);
        }
        deleteModalCtrl.close(false);
        showToast('Campus showcase photo deleted.', 'success');
        await loadCampusShowcase();
      } else if (action.type === 'delete-result') {
        await apiRequest(`/api/campus/results/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Result deleted.', 'success');
        dirtySections.add('overview');
        await Promise.all([loadAdminResults(), loadStats()]);
      } else if (action.type === 'delete-service') {
        await apiRequest(`/api/campus/services/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Service request deleted.', 'success');
        dirtySections.add('overview');
        await Promise.all([loadAdminServices(), loadStats()]);
      } else if (action.type === 'delete-fee') {
        await apiRequest(`/api/campus/fees/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Fee invoice deleted.', 'success');
        dirtySections.add('overview');
        await Promise.all([loadAdminFees(), loadStats()]);
      } else if (action.type === 'delete-calendar') {
        await apiRequest(`/api/campus/calendar/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Calendar item deleted.', 'success');
        await loadAdminCalendar();
      } else if (action.type === 'delete-event') {
        await apiRequest(`/api/campus/events/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Event deleted.', 'success');
        dirtySections.add('overview');
        await Promise.all([loadAdminEvents(), loadStats()]);
      } else if (action.type === 'delete-mentor') {
        await apiRequest(`/api/campus/mentors/${action.id}`, { method: 'DELETE' });
        deleteModalCtrl.close(false);
        showToast('Mentor removed.', 'success');
        dirtySections.add('overview');
        await Promise.all([loadAdminMentors(), loadStats()]);
      } else if (action.type === 'toggle-status') {
        await apiRequest(`/api/admin/users/${action.userId}/status`, { method: 'PATCH', body: { isActive: action.nextActive } });
        deleteModalCtrl.close(false);
        showToast(`Account ${action.nextActive ? 'activated' : 'deactivated'}.`, 'success');
        await markDirtyAndSync('users', 'students', 'faculty');
        if (returnToDrawerStudentId) {
          const rid = returnToDrawerStudentId;
          returnToDrawerStudentId = null;
          openStudentDrawer(rid);
        }
      }
    } catch (err) {
      if (action.onCancel) action.onCancel();
      deleteModalCtrl.close(false);
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setButtonLoading(confirmDeleteBtn, false, 'Processing...', 'Confirm');
    }
  });

  createStudentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(createStudentForm);
    createStudentAlert.classList.add('hidden');
    const payload = {
      name: createStudentForm.name.value.trim(),
      email: createStudentForm.email.value.trim().toLowerCase(),
      registrationNo: createStudentForm.registrationNo.value.trim().toUpperCase(),
      department: createStudentForm.department.value.trim(),
      year: Number.parseInt(createStudentForm.year.value, 10),
      phone: createStudentForm.phone.value.trim(),
      address: createStudentForm.address.value.trim(),
      password: createStudentForm.password.value,
    };
    const errors = validateStudentPayload(payload, { requireAuth: true });
    if (Object.keys(errors).length > 0) {
      showFieldErrors(createStudentForm, errors);
      triggerShake(createStudentForm);
      return;
    }

    setButtonLoading(createStudentBtn, true, 'Enrolling...', 'Enroll Student');
    try {
      await apiRequest('/api/admin/students', { method: 'POST', body: payload });
      createStuModalCtrl.close(false);
      showToast('Student account created.', 'success');
      await markDirtyAndSync('students', 'users');
    } catch (err) {
      if (err.errors) showFieldErrors(createStudentForm, err.errors);
      createStudentAlert.textContent = err.message || 'Could not create student account.';
      createStudentAlert.classList.remove('hidden');
      triggerShake(createStudentForm);
    } finally {
      setButtonLoading(createStudentBtn, false, 'Enrolling...', 'Enroll Student');
    }
  });

  createFacultyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(createFacultyForm);
    facultyAlert.classList.add('hidden');
    const name = createFacultyForm.name.value.trim();
    const email = createFacultyForm.email.value.trim().toLowerCase();
    const password = createFacultyForm.password.value;
    const department = (createFacultyForm.department?.value || '').trim();
    const designation = (createFacultyForm.designation?.value || '').trim();
    const officeRoom = (createFacultyForm.officeRoom?.value || '').trim();
    const officeHours = (createFacultyForm.officeHours?.value || '').trim();
    const errors = {};
    if (name.length < 2 || name.length > 100) errors.name = 'Name must be 2–100 chars';
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Valid email required';
    if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password = '8–72 chars with at least 1 letter and 1 number';
    }
    if (department && (department.includes('@') || !/[A-Za-z]/.test(department))) {
      errors.department = 'Enter a department name, not an email';
    }
    if (Object.keys(errors).length > 0) {
      showFieldErrors(createFacultyForm, errors);
      triggerShake(createFacultyForm);
      return;
    }

    const body = { name, email, password };
    if (department) body.department = department;
    if (designation) body.designation = designation;
    if (officeRoom) body.officeRoom = officeRoom;
    if (officeHours) body.officeHours = officeHours;

    setButtonLoading(createFacultyBtn, true, 'Creating...', 'Create Faculty');
    try {
      await apiRequest('/api/admin/faculty', { method: 'POST', body });
      facultyModalCtrl.close(false);
      showToast('Faculty mentor account created.', 'success');
      await markDirtyAndSync('users', 'faculty', 'mentors');
    } catch (err) {
      if (err.errors) showFieldErrors(createFacultyForm, err.errors);
      facultyAlert.textContent = err.message || 'Could not create faculty account.';
      facultyAlert.classList.remove('hidden');
      triggerShake(createFacultyForm);
    } finally {
      setButtonLoading(createFacultyBtn, false, 'Creating...', 'Create Faculty');
    }
  });

  changePwModalForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(changePwModalForm);
    const currentPassword = changePwModalForm.currentPassword.value;
    const newPassword = changePwModalForm.newPassword.value;
    const confirmPassword = changePwModalForm.confirmPassword.value;
    const errors = {};
    if (!currentPassword) errors.currentPassword = 'Current password is required';
    if (newPassword.length < 8 || newPassword.length > 72 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      errors.newPassword = '8–72 chars with at least 1 letter and 1 number';
    }
    if (confirmPassword !== newPassword) errors.confirmPassword = 'Passwords do not match';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(changePwModalForm, errors);
      triggerShake(changePwModalForm);
      return;
    }

    setButtonLoading(savePwBtn, true, 'Updating...', 'Update Password');
    try {
      await apiRequest('/api/auth/change-password', { method: 'PUT', body: { currentPassword, newPassword, confirmPassword }, skipAuthRedirect: true });
      clearToken();
      window.location.href = '/login.html?passwordChanged=1';
    } catch (err) {
      if (err.errors) showFieldErrors(changePwModalForm, err.errors);
      showToast(err.message || 'Password update failed.', 'error');
    } finally {
      setButtonLoading(savePwBtn, false, 'Updating...', 'Update Password');
    }
  });

  function buildExportQuery() {
    const p = new URLSearchParams();
    if (exportFilterForm.search.value.trim()) p.set('search', exportFilterForm.search.value.trim());
    if (exportFilterForm.department.value.trim()) p.set('department', exportFilterForm.department.value.trim());
    if (exportFilterForm.year.value) p.set('year', exportFilterForm.year.value);
    if (exportFilterForm.isActive.value) p.set('isActive', exportFilterForm.isActive.value);
    return p;
  }

  function renderExportScopeChips() {
    if (!exportScopeChips) return;
    clearEl(exportScopeChips);
    const scopes = [];
    if (exportFilterForm.search.value.trim()) scopes.push(`Search: ${exportFilterForm.search.value.trim()}`);
    if (exportFilterForm.department.value.trim()) scopes.push(`Dept: ${exportFilterForm.department.value.trim()}`);
    if (exportFilterForm.year.value) scopes.push(`Year ${exportFilterForm.year.value}`);
    if (exportFilterForm.isActive.value === 'true') scopes.push('Active only');
    if (exportFilterForm.isActive.value === 'false') scopes.push('Inactive only');
    if (scopes.length === 0) scopes.push('All students');
    scopes.forEach((lbl) => exportScopeChips.appendChild(dom('span', { className: 'pill-chip mono', text: lbl })));
  }

  async function refreshExportEstimate() {
    renderExportScopeChips();
    try {
      const p = buildExportQuery();
      p.set('limit', '1');
      const res = await apiRequest(`/api/students?${p.toString()}`);
      exportEstCount.textContent = `Estimated rows: ${res.data ? res.data.total : 0}`;
    } catch (_) {
      exportEstCount.textContent = 'Estimated rows: unavailable';
    }
  }

  exportFilterForm.addEventListener('input', debounce(refreshExportEstimate, 220));
  exportFilterForm.addEventListener('change', refreshExportEstimate);
  document.getElementById('expResetBtn')?.addEventListener('click', () => { exportFilterForm.reset(); refreshExportEstimate(); });
  document.getElementById('expPresetActive')?.addEventListener('click', () => { exportFilterForm.reset(); exportFilterForm.isActive.value = 'true'; refreshExportEstimate(); });
  document.getElementById('expPresetInactive')?.addEventListener('click', () => { exportFilterForm.reset(); exportFilterForm.isActive.value = 'false'; refreshExportEstimate(); });
  document.getElementById('expCopyDirectoryBtn')?.addEventListener('click', () => {
    exportFilterForm.search.value = studentState.search;
    exportFilterForm.department.value = studentState.department;
    exportFilterForm.year.value = studentState.year;
    exportFilterForm.isActive.value = studentState.isActive;
    refreshExportEstimate();
    showToast('Copied directory filters to export scope.', 'success');
  });

  function renderSecurityStackedChart(series) {
    const svg = document.getElementById('secStackedSvg');
    const labelsEl = document.getElementById('secStackedLabels');
    const summaryEl = document.getElementById('secBarChartSummary');
    const tooltipEl = document.getElementById('secStackedTooltip');
    const titleEl = document.getElementById('secChartTitle');
    if (!svg || !labelsEl) return;
    clearEl(svg);
    clearEl(labelsEl);
    if (tooltipEl) tooltipEl.classList.add('hidden');

    const pts = Array.isArray(series) ? series : [];
    if (titleEl) titleEl.textContent = `Daily Sign-In Outcome (${pts.length || secLogState.days} Days)`;
    const maxTotal = Math.max(...pts.map((p) => (p.success || 0) + (p.failed || 0)), 1);
    const totalSuccess = pts.reduce((a, p) => a + (p.success || 0), 0);
    const totalFail = pts.reduce((a, p) => a + (p.failed || 0), 0);
    if (summaryEl) summaryEl.textContent = `${totalSuccess} succeeded, ${totalFail} failed over ${pts.length || secLogState.days} days`;

    const w = 420; const h = 140; const padX = 28; const padR = 10; const padY = 12;
    const plotW = w - padX - padR;
    const slotW = pts.length > 0 ? plotW / pts.length : 24;
    const barW = Math.max(6, slotW - (pts.length > 20 ? 4 : 8));
    drawChartAxes(svg, w, h, padX, padR, padY, maxTotal);

    if (totalSuccess + totalFail === 0) {
      const txt = svgEl('text', { x: padX + plotW / 2, y: h / 2, 'text-anchor': 'middle', class: 'cmd-axis-text' });
      txt.textContent = 'No authentication events in this window';
      svg.appendChild(txt);
    }

    pts.forEach((p, idx) => {
      const sCount = p.success || 0;
      const fCount = p.failed || 0;
      const sH = (sCount / maxTotal) * (h - padY * 2);
      const fH = (fCount / maxTotal) * (h - padY * 2);
      const x = padX + idx * slotW + Math.max(2, (slotW - barW) / 2);

      if (sCount > 0) svg.appendChild(svgEl('rect', { x: x.toFixed(1), y: (h - padY - sH).toFixed(1), width: barW.toFixed(1), height: Math.max(2, sH).toFixed(1), rx: 2, fill: '#22c55e' }));
      if (fCount > 0) svg.appendChild(svgEl('rect', { x: x.toFixed(1), y: (h - padY - sH - fH).toFixed(1), width: barW.toFixed(1), height: Math.max(2, fH).toFixed(1), rx: 2, fill: '#f43f5e' }));

      const hit = svgEl('rect', {
        x: (padX + idx * slotW).toFixed(1), y: padY, width: slotW.toFixed(1), height: h - padY * 2,
        fill: 'transparent', tabindex: 0, class: 'cmd-chart-hit', 'aria-label': `${p.date}: ${sCount} succeeded, ${fCount} failed`,
      });
      const showTip = () => { if (tooltipEl) { tooltipEl.textContent = `${p.date} · ${sCount} ok · ${fCount} failed`; tooltipEl.classList.remove('hidden'); } };
      const hideTip = () => { if (tooltipEl) tooltipEl.classList.add('hidden'); };
      hit.addEventListener('mouseenter', showTip);
      hit.addEventListener('focus', showTip);
      hit.addEventListener('mouseleave', hideTip);
      hit.addEventListener('blur', hideTip);
      svg.appendChild(hit);
    });

    if (pts.length > 0) {
      [pts[0].date, pts[Math.floor(pts.length / 2)].date, pts[pts.length - 1].date].forEach((d) => {
        labelsEl.appendChild(dom('span', { text: d.slice(5) }));
      });
    }
  }

  function resetSecurityLogFilters() {
    if (secLogSearchInput) secLogSearchInput.value = '';
    Object.assign(secLogState, { search: '', status: '', page: 1 });
    syncSecLogSegmented('');
    loadSecurityLog();
  }

  function renderSecurityFilterChips() {
    if (!secLogFilterChips) return;
    clearEl(secLogFilterChips);
    const chips = [];
    if (secLogState.status) {
      chips.push({ label: `Status: ${secLogState.status} ×`, clear: () => { secLogState.status = ''; syncSecLogSegmented(''); } });
    }
    if (secLogState.search) {
      chips.push({ label: `Query: ${secLogState.search} ×`, clear: () => { secLogState.search = ''; if (secLogSearchInput) secLogSearchInput.value = ''; } });
    }
    chips.forEach((c) => {
      secLogFilterChips.appendChild(
        dom('button', { type: 'button', className: 'copy-chip', text: c.label, on: { click: () => { c.clear(); secLogState.page = 1; loadSecurityLog(); } } })
      );
    });
  }

  function renderSecurityLogTable(items) {
    clearEl(secLogTableBody);
    if (!items || items.length === 0) {
      const hasFilters = Boolean(secLogState.search || secLogState.status);
      secLogTableBody.appendChild(
        dom('tr', {}, dom('td', { colSpan: 4, className: 'empty-cell' }, buildEmptyState({
          icon: 'terminal',
          title: 'No matching activity',
          message: 'No sign-in records match this filter window.',
          actionLabel: hasFilters ? 'Reset filters' : '',
          onAction: hasFilters ? resetSecurityLogFilters : null,
        })))
      );
      return;
    }

    const filterBy = (val) => {
      if (secLogSearchInput) secLogSearchInput.value = val;
      secLogState.search = val;
      secLogState.page = 1;
      loadSecurityLog();
    };

    items.forEach((ev) => {
      secLogTableBody.appendChild(
        dom('tr', { className: ev.status === 'failed' ? 'cmd-row-failed' : '' },
          dom('td', { className: 'mono', text: new Date(ev.loginTime).toLocaleString(), attrs: { 'data-label': 'Time' } }),
          dom('td', { attrs: { 'data-label': 'Attempted Email' } },
            dom('button', { type: 'button', className: 'cmd-inline-filter-btn', title: `Filter log by ${ev.email}`, text: ev.email, on: { click: () => filterBy(ev.email) } })
          ),
          dom('td', { attrs: { 'data-label': 'Status' } },
            dom('span', { className: `badge ${ev.status === 'success' ? 'badge-active' : 'badge-inactive'}`, text: ev.status })
          ),
          dom('td', { className: 'mono', attrs: { 'data-label': 'IP Address' } },
            ev.ipAddress
              ? dom('button', { type: 'button', className: 'cmd-inline-filter-btn mono', title: `Filter log by IP ${ev.ipAddress}`, text: ev.ipAddress, on: { click: () => filterBy(ev.ipAddress) } })
              : 'unknown'
          )
        )
      );
    });
  }

  let secLogAbort = null;

  async function loadSecurityLog() {
    if (!secLogTableBody) return;
    if (secLogAbort) secLogAbort.abort();
    const controller = new AbortController();
    secLogAbort = controller;
    secLogSkeleton.classList.remove('hidden');
    const secTableWrap = secLogTableBody.closest('.table-wrap');
    secTableWrap?.classList.add('is-loading');
    const totalSubEl = document.getElementById('statLogTotalSub');
    if (totalSubEl && secLogState.total === 0) totalSubEl.textContent = 'Loading events...';
    renderSecurityFilterChips();
    try {
      const p = new URLSearchParams({ page: String(secLogState.page), limit: String(secLogState.limit), days: secLogState.days });
      if (secLogState.status) p.set('status', secLogState.status);
      if (secLogState.search) p.set('search', secLogState.search);
      const res = await apiRequest(`/api/admin/activity?${p.toString()}`, { signal: controller.signal });
      const d = res.data || {};
      secLogState.page = d.page || 1;
      secLogState.total = d.total || 0;

      const f24 = d.failedLast24h || 0;
      animateCountUp(document.getElementById('statFailed24h'), f24);
      syncFailedAlerts(f24);

      document.getElementById('statLogTotalSub').textContent = `${secLogState.total} matching events`;
      renderSecurityStackedChart(d.dailySeries || []);
      renderSecurityLogTable(d.items || []);

      const totalPages = Math.max(1, Math.ceil(secLogState.total / secLogState.limit));
      secLogPaginationInfo.textContent = `Page ${secLogState.page} of ${totalPages}`;
      secLogPrevBtn.disabled = secLogState.page <= 1;
      secLogNextBtn.disabled = secLogState.page >= totalPages;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast(err.message || 'Failed to load security log.', 'error');
    } finally {
      if (secLogAbort === controller) {
        secLogAbort = null;
        secLogSkeleton.classList.add('hidden');
        secTableWrap?.classList.remove('is-loading');
      }
    }
  }

  secLogDaysSelect?.addEventListener('change', () => {
    secLogState.days = secLogDaysSelect.value;
    secLogState.page = 1;
    loadSecurityLog();
    secLogDaysSelect.blur();
  });
  if (secLogSearchForm) {
    secLogSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      secLogState.search = secLogSearchInput.value.trim();
      secLogState.page = 1;
      loadSecurityLog();
    });
    secLogSearchInput.addEventListener('input', debounce(() => {
      secLogState.search = secLogSearchInput.value.trim();
      secLogState.page = 1;
      loadSecurityLog();
    }, 250));
  }
  secLogResetBtn?.addEventListener('click', resetSecurityLogFilters);
  bindRefreshButton(secLogRefreshBtn, async () => {
    await loadSecurityLog();
    showToast('Security log refreshed.', 'success');
  });
  secLogPrevBtn.addEventListener('click', () => { if (secLogState.page > 1) { secLogState.page -= 1; loadSecurityLog(); } });
  secLogNextBtn.addEventListener('click', () => {
    if (secLogState.page < Math.max(1, Math.ceil(secLogState.total / secLogState.limit))) { secLogState.page += 1; loadSecurityLog(); }
  });

  async function runCsvExport(btn, params, label) {
    setButtonLoading(btn, true, 'Exporting...', label);
    try {
      await downloadProtectedFile(`/api/admin/students/export?${params.toString()}`, 'students.csv');
      showToast('CSV export downloaded.', 'success');
    } catch (err) {
      showToast(err.message || 'CSV export failed.', 'error');
    } finally {
      setButtonLoading(btn, false, 'Exporting...', label);
    }
  }
  exportCsvBtn.addEventListener('click', () => runCsvExport(exportCsvBtn, buildStudentQueryParams(false), 'Export CSV'));
  document.getElementById('overviewExportBtn').addEventListener('click', () =>
    runCsvExport(document.getElementById('overviewExportBtn'), new URLSearchParams(), 'Export CSV')
  );
  exportFilterForm.addEventListener('submit', (e) => { e.preventDefault(); runCsvExport(secExportBtn, buildExportQuery(), 'Download CSV Stream'); });

  initCommandPalette({
    role: 'admin',
    staticActions: [
      { icon: 'chart', label: 'Go to Overview', hint: 'g o', run: () => switchSection('overview') },
      { icon: 'graduation-cap', label: 'Go to Students', hint: 'g s', run: () => switchSection('students') },
      { icon: 'plus', label: 'Enroll Student Account', hint: 'Create', run: () => { switchSection('students'); openCreateStudentModal(); } },
      { icon: 'shield', label: 'Filter Inactive Students', hint: 'Students', run: () => { studentFilterForm.isActive.value = 'false'; studentState.isActive = 'false'; studentState.page = 1; dirtySections.delete('students'); switchSection('students'); loadStudents(); } },
      { icon: 'users', label: 'Go to Users', hint: 'g u', run: () => switchSection('users') },
      { icon: 'book', label: 'Go to Faculty Directory', hint: 'g f', run: () => switchSection('faculty') },
      { icon: 'plus', label: 'Create Faculty Account', hint: 'Create', run: () => { switchSection('faculty'); openFacultyModal(); } },
      { icon: 'award', label: 'Go to Student Results', hint: 'g r', run: () => switchSection('results') },
      { icon: 'clipboard', label: 'Go to Services Desk', hint: 'g v', run: () => switchSection('services') },
      { icon: 'wallet', label: 'Go to Fee & Billing', hint: 'g b', run: () => switchSection('fees') },
      { icon: 'calendar', label: 'Go to Campus Calendar', hint: 'g k', run: () => switchSection('calendar') },
      { icon: 'ticket', label: 'Go to Campus Events', hint: 'g e', run: () => switchSection('events') },
      { icon: 'message-circle', label: 'Go to Mentors & Inquiries', hint: 'g m', run: () => switchSection('mentors') },
      { icon: 'megaphone', label: 'Go to Announcements', hint: 'g a', run: () => switchSection('announcements') },
      { icon: 'layers', label: 'Go to Partner Showcase', hint: 'g h', run: () => switchSection('showcase') },
      { icon: 'image', label: 'Go to Campus Showcase', hint: 'g c', run: () => switchSection('campusShowcase') },
      { icon: 'download', label: 'Go to CSV Export', hint: 'g x', run: () => switchSection('export') },
      { icon: 'terminal', label: 'Go to Security Log', hint: 'g l', run: () => switchSection('securityLog') },
      { icon: 'user', label: 'Go to My Profile', hint: 'g p', run: () => switchSection('profile') },
      { icon: 'alert', label: 'View Failed Login Attempts', hint: 'Security', run: () => { secLogState.status = 'failed'; secLogState.page = 1; syncSecLogSegmented('failed'); switchSection('securityLog'); } },
      { icon: 'refresh', label: 'Refresh Active View', hint: 'r', run: () => refreshCurrentSection(true) },
      { icon: 'keyboard', label: 'Keyboard Shortcuts', hint: '?', run: shortcutsModalCtrl.open },
      { icon: 'key', label: 'Change password', hint: 'Security', run: pwModalCtrl.open },
      { icon: 'sun', label: 'Toggle dark mode', hint: 'Theme', run: () => toggleTheme() },
      { icon: 'logout', label: 'Log out', hint: 'Session', run: () => performLogout() },
    ],
    onStudentSelect: (s) => openStudentDrawer(s.id || s._id),
  });

  // Sync page header/sidebar from initial URL hash immediately so reload doesn't flash Overview
  const initialHash = window.location.hash.replace(/^#/, '');
  const initialSection = sections[initialHash] ? initialHash : 'overview';
  if (initialSection !== 'overview') {
    const [initCrumb, initTitle] = SECTION_TITLES[initialSection];
    document.getElementById('topBreadcrumb').textContent = initCrumb;
    document.getElementById('topPageTitle').textContent = initTitle;
    document.querySelectorAll('#adminSidebar .sidebar-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === initialSection);
    });
  }

  try {
    const authData = await requireAuthAndRole('admin');
    if (!authData) return;

    document.getElementById('overviewDateSub').textContent = new Date().toLocaleDateString([], {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    hydrateAdminIdentity(authData.user);
    currentAdminCoverId = authData.user?.coverImageId || null;
    shuffleTiles('#adminApp .cmd-page-head .tile, #secProfile .tile', '#secProfile .detail-icon');

    loadingSkeleton.classList.add('hidden');
    adminApp.classList.remove('hidden');

    if (initialSection !== 'overview') {
      // switchSection triggers ensureSectionLoaded(initialSection) cleanly without a duplicate abort
      switchSection(initialSection, { updateHash: false });
    }

    const bootTasks = [
      loadStats(),
      loadOverviewActivityFeed(),
      loadAnnouncements(),
      loadAdminPortrait(authData.user),
      admCoverCtrl.applyCover(currentAdminCoverId),
      apiRequest('/api/campus/services?status=pending').then((r) => syncServiceBadge(r.data?.items || [])).catch(() => {}),
    ];
    await Promise.all(bootTasks);
  } catch (err) {
    loadingSkeleton.textContent = err.message || 'Failed to load admin portal.';
  }
});
