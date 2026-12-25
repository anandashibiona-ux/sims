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
    announcements: document.getElementById('secAnnouncements'),
    export: document.getElementById('secExport'),
    securityLog: document.getElementById('secSecurityLog'),
    profile: document.getElementById('secProfile'),
  };

  const SECTION_TITLES = {
    overview: ['Overview', 'Overview'],
    students: ['Students', 'Students Directory'],
    users: ['Users', 'User Governance'],
    faculty: ['Faculty', 'Faculty Directory'],
    announcements: ['Announcements', 'Announcements'],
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
  const dirtySections = new Set(['students', 'users', 'faculty', 'securityLog', 'profile']);

  const annFilter = { audience: '', search: '' };
  const studentState = { page: 1, limit: 10, total: 0, search: '', department: '', year: '', isActive: '', sort: 'newest' };
  const secLogState = { page: 1, limit: 15, total: 0, status: '', days: '14', search: '' };
  const userState = { page: 1, limit: 10, total: 0, search: '', role: '', isActive: '' };

  try { compactMode = localStorage.getItem(DENSITY_KEY) === 'compact'; } catch (_) {}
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
    } catch (_) {}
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
    try { localStorage.setItem(SIDEBAR_KEY, String(collapsed)); } catch (_) {}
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
    renderAvatar(document.getElementById('headerAvatarWrap'), { name: admin.name, sizeClass: 'avatar-sm' });
    renderAvatar(document.getElementById('sidebarAvatarWrap'), { name: admin.name, sizeClass: 'avatar-sm' });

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
      renderAvatar(document.getElementById('admProfAvatarWrap'), { name: admin.name, sizeClass: 'avatar-lg', ring: true });

      document.getElementById('admIdCardName').textContent = admin.name;
      document.getElementById('admIdCardEmail').textContent = admin.email;
      document.getElementById('admIdCardIssued').textContent = `Issued: ${formatDate(admin.createdAt)}`;
      const idTag = document.getElementById('admIdCardStatusTag');
      idTag.textContent = statusStr;
      idTag.className = `badge ${admin.isActive ? 'badge-active' : 'badge-inactive'}`;
      renderAvatar(document.getElementById('admIdCardAvatarWrap'), { name: admin.name, sizeClass: 'avatar-lg', ring: true });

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
  const G_JUMP_MAP = { o: 'overview', s: 'students', u: 'users', f: 'faculty', a: 'announcements', x: 'export', l: 'securityLog', p: 'profile' };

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
        }).catch(() => {});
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
      { label: 'Status', val: studentState.isActive === 'true' ? 'Active' : studentState.isActive === 'false' ? 'Inactive' : '', clear: () => { studentState.isActive = ''; studentFilterForm.isActive.value = ''; } },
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

    items.forEach((student) => {
      const sid = student.id || student._id;
      const avWrap = dom('span');
      renderAvatar(avWrap, { name: student.name, sizeClass: 'avatar-sm' });
      if (student.hasPhoto) {
        fetchCachedPhoto(`/api/students/${sid}/photo`)
          .then((url) => { if (url) renderAvatar(avWrap, { name: student.name, photoUrl: url, sizeClass: 'avatar-sm' }); })
          .catch(() => {});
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
      adminStudentsTableBody.appendChild(tr);
    });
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

  async function loadStudents() {
    stuSkeleton.classList.remove('hidden');
    stuTableWrap?.classList.add('is-loading');
    renderStudentFilterChips();
    try {
      const res = await apiRequest(`/api/students?${buildStudentQueryParams(true).toString()}`);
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
      showToast(err.message || 'Failed to load students.', 'error');
    } finally {
      stuSkeleton.classList.add('hidden');
      stuTableWrap?.classList.remove('is-loading');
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
    try { localStorage.setItem(DENSITY_KEY, compactMode ? 'compact' : 'comfortable'); } catch (_) {}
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

      adminUsersTableBody.appendChild(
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
    applyStagger(adminUsersTableBody);
  }

  async function loadUsers() {
    usrSkeleton.classList.remove('hidden');
    const usrTableWrap = adminUsersTableBody.closest('.table-wrap');
    usrTableWrap?.classList.add('is-loading');

    const params = new URLSearchParams({ page: String(userState.page), limit: String(userState.limit) });
    if (userState.search) params.set('search', userState.search);
    if (userState.role) params.set('role', userState.role);
    if (userState.isActive) params.set('isActive', userState.isActive);

    try {
      const res = await apiRequest(`/api/admin/users?${params.toString()}`);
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
      showToast(err.message || 'Failed to load users.', 'error');
    } finally {
      usrSkeleton.classList.add('hidden');
      usrTableWrap?.classList.remove('is-loading');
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
            dom('span', { className: `badge ${f.isActive ? 'badge-active' : 'badge-inactive'}`, text: f.isActive ? 'Active' : 'Inactive' }),
            dom('span', { className: 'eyebrow mono', text: `Joined ${formatDate(f.createdAt)}` })
          ),
          dom('div', { className: 'fac-card-actions' },
            dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', on: { click: () => openUserActivityModal(f) } },
              createIcon('activity', 'icon-sm'), dom('span', { text: 'Activity' })
            ),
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
    loadStudents();
  }
  studentFilterForm.addEventListener('submit', (e) => { e.preventDefault(); applyStudentFiltersFromForm(); });
  ['year', 'isActive', 'limit'].forEach((field) => studentFilterForm[field]?.addEventListener('change', applyStudentFiltersFromForm));
  const debouncedStudentSearch = debounce(applyStudentFiltersFromForm, 280);
  studentFilterForm.search.addEventListener('input', debouncedStudentSearch);
  studentFilterForm.department.addEventListener('input', debouncedStudentSearch);

  function resetStudentFilters() {
    studentFilterForm.reset();
    Object.assign(studentState, { search: '', department: '', year: '', isActive: '', limit: 10, sort: 'newest', page: 1 });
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
  userFilterForm.search.addEventListener('input', debounce(applyUserFiltersFromForm, 280));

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
    const errors = {};
    if (name.length < 2 || name.length > 100) errors.name = 'Name must be 2–100 chars';
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Valid email required';
    if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password = '8–72 chars with at least 1 letter and 1 number';
    }
    if (Object.keys(errors).length > 0) {
      showFieldErrors(createFacultyForm, errors);
      triggerShake(createFacultyForm);
      return;
    }

    setButtonLoading(createFacultyBtn, true, 'Creating...', 'Create Faculty');
    try {
      await apiRequest('/api/admin/faculty', { method: 'POST', body: { name, email, password } });
      facultyModalCtrl.close(false);
      showToast('Faculty account created.', 'success');
      await markDirtyAndSync('users', 'faculty');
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

  async function loadSecurityLog() {
    if (!secLogTableBody) return;
    secLogSkeleton.classList.remove('hidden');
    const secTableWrap = secLogTableBody.closest('.table-wrap');
    secTableWrap?.classList.add('is-loading');
    renderSecurityFilterChips();
    try {
      const p = new URLSearchParams({ page: String(secLogState.page), limit: String(secLogState.limit), days: secLogState.days });
      if (secLogState.status) p.set('status', secLogState.status);
      if (secLogState.search) p.set('search', secLogState.search);
      const res = await apiRequest(`/api/admin/activity?${p.toString()}`);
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
      showToast(err.message || 'Failed to load security log.', 'error');
    } finally {
      secLogSkeleton.classList.add('hidden');
      secTableWrap?.classList.remove('is-loading');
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
    }, 280));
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
      { icon: 'megaphone', label: 'Go to Announcements', hint: 'g a', run: () => switchSection('announcements') },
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

  try {
    const authData = await requireAuthAndRole('admin');
    if (!authData) return;

    document.getElementById('overviewDateSub').textContent = new Date().toLocaleDateString([], {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    hydrateAdminIdentity(authData.user);
    shuffleTiles('#adminApp .cmd-page-head .tile, #secProfile .tile', '#secProfile .detail-icon');

    loadingSkeleton.classList.add('hidden');
    adminApp.classList.remove('hidden');

    const initialHash = window.location.hash.replace(/^#/, '');
    const initialSection = sections[initialHash] ? initialHash : 'overview';
    if (initialSection !== 'overview') {
      switchSection(initialSection, { updateHash: false });
    }

    const bootTasks = [loadStats(), loadOverviewActivityFeed(), loadAnnouncements()];
    if (initialSection !== 'overview' && initialSection !== 'announcements' && initialSection !== 'export') {
      bootTasks.push(ensureSectionLoaded(initialSection, true));
    }
    await Promise.all(bootTasks);
  } catch (err) {
    loadingSkeleton.textContent = err.message || 'Failed to load admin portal.';
  }
});
