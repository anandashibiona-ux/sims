document.addEventListener('DOMContentLoaded', async () => {
  const {
    apiRequest,
    fetchCachedPhoto,
    clearPhotoCache,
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
    clearEl,
    dom,
    debounce,
    getGreetingName,
    renderAvatar,
    animateCountUp,
    applyStagger,
    wirePasswordToggle,
    wirePasswordMeter,
    wireSegmented,
    bindRefreshButton,
    renderPaginationNums,
    renderBellPopoverList,
    renderAnnouncementCard,
    renderActivityRows,
    triggerShake,
    createFocusTrap,
    copyToClipboard,
    markAnnouncementsSeen,
    buildEmptyState,
    initHeaderMenus,
    initCommandPalette,
    mountCoverSystem,
    wireUserPhotoUpload,
  } = window.CampusUI;

  const VIEW_MODE_KEY =
    (window.SIMS_STORAGE_KEYS && window.SIMS_STORAGE_KEYS.FACULTY_VIEW_MODE) ||
    'sims_faculty_view_mode';

  const loadingSkeleton = document.getElementById('loadingSkeleton');
  const facultyContent = document.getElementById('facultyContent');
  const tabDirBtn = document.getElementById('tabDirBtn');
  const tabMentorBtn = document.getElementById('tabMentorBtn');
  const tabMentorBadge = document.getElementById('tabMentorBadge');
  const tabAnnBtn = document.getElementById('tabAnnBtn');
  const tabProfileBtn = document.getElementById('tabProfileBtn');
  const tabAnnBadge = document.getElementById('tabAnnBadge');
  const directoryPanel = document.getElementById('directoryPanel');
  const mentorshipPanel = document.getElementById('mentorshipPanel');
  const announcementsPanel = document.getElementById('announcementsPanel');
  const profilePanel = document.getElementById('profilePanel');

  const filterForm = document.getElementById('filterForm');
  const searchInput = document.getElementById('searchInput');
  const departmentInput = document.getElementById('departmentInput');
  const yearSelect = document.getElementById('yearSelect');
  const statusSelect = document.getElementById('statusSelect');
  const sortSelect = document.getElementById('sortSelect');
  const facLimitSelect = document.getElementById('facLimitSelect');
  const resetFilterBtn = document.getElementById('resetFilterBtn');
  const facDeptDatalist = document.getElementById('facDeptDatalist');
  const facActiveFilterChips = document.getElementById('facActiveFilterChips');

  const facViewTableBtn = document.getElementById('facViewTableBtn');
  const facViewCardsBtn = document.getElementById('facViewCardsBtn');
  const facTableWrap = document.getElementById('facTableWrap');
  const studentsCardGrid = document.getElementById('studentsCardGrid');
  const tableSkeleton = document.getElementById('tableSkeleton');
  const tableBody = document.getElementById('studentsTableBody');

  const totalStudentsCount = document.getElementById('totalStudentsCount');
  const heroVisibleMetric = document.getElementById('heroVisibleMetric');
  const heroActiveMetric = document.getElementById('heroActiveMetric');
  const heroAnnMetric = document.getElementById('heroAnnMetric');
  const heroRefreshBtn = document.getElementById('heroRefreshBtn');
  const heroPublishAnnBtn = document.getElementById('heroPublishAnnBtn');

  const paginationInfo = document.getElementById('paginationInfo');
  const facPageNumbers = document.getElementById('facPageNumbers');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');

  const detailDrawerBackdrop = document.getElementById('detailDrawerBackdrop');
  const detailDrawer = document.getElementById('detailDrawer');
  const facDrawerAvatarBtn = document.getElementById('facDrawerAvatarBtn');
  const drawerPrevBtn = document.getElementById('drawerPrevBtn');
  const drawerNextBtn = document.getElementById('drawerNextBtn');
  const drawerPosLabel = document.getElementById('drawerPosLabel');

  const facPhotoLightboxBackdrop = document.getElementById('facPhotoLightboxBackdrop');
  const facPhotoLightboxModal = document.getElementById('facPhotoLightboxModal');
  const facPhotoLightboxTitle = document.getElementById('facPhotoLightboxTitle');
  const facPhotoLightboxImg = document.getElementById('facPhotoLightboxImg');

  const bellBtn = document.getElementById('bellBtn');
  const bellPopover = document.getElementById('bellPopover');
  const bellList = document.getElementById('bellList');
  const bellBadge = document.getElementById('bellBadge');
  const userMenuBtn = document.getElementById('userMenuBtn');
  const userMenu = document.getElementById('userMenu');

  const facultyAnnForm = document.getElementById('facultyAnnForm');
  const facAnnEditBanner = document.getElementById('facAnnEditBanner');
  const facAnnBody = document.getElementById('facAnnBody');
  const facAnnCharBar = document.getElementById('facAnnCharBar');
  const facAnnCharCount = document.getElementById('facAnnCharCount');
  const facAnnSubmitBtn = document.getElementById('facAnnSubmitBtn');
  const facAnnCancelEditBtn = document.getElementById('facAnnCancelEditBtn');
  const facAnnCountSub = document.getElementById('facAnnCountSub');
  const facAnnSearchInput = document.getElementById('facAnnSearchInput');
  const facultyAnnList = document.getElementById('facultyAnnList');

  const confirmDelBackdrop = document.getElementById('confirmDeleteAnnBackdrop');
  const confirmDelModal = document.getElementById('confirmDeleteAnnModal');
  const pwModalBackdrop = document.getElementById('pwModalBackdrop');
  const pwModal = document.getElementById('pwModal');
  const changePwModalForm = document.getElementById('changePwModalForm');
  const savePwBtn = document.getElementById('savePwBtn');
  const newPwInput = document.getElementById('newPwInput');

  let currentUser = null;
  let currentTab = 'directory';
  let editingAnnId = null;
  let deletingAnnId = null;
  let drawerBlobUrl = null;
  let cachedAnnouncements = [];
  let currentPageItems = [];
  let activeDrawerStudent = null;
  let baselineTotal = null;
  const knownDepartments = new Set();

  let viewMode = 'table';
  try {
    if (localStorage.getItem(VIEW_MODE_KEY) === 'cards') viewMode = 'cards';
  } catch (_) { /* ignore storage */ }

  const annFilter = { audience: '', search: '' };
  const state = {
    page: 1,
    limit: 10,
    total: 0,
    search: '',
    department: '',
    year: '',
    isActive: '',
    sort: 'newest',
  };

  window.addEventListener('beforeunload', clearPhotoCache);

  function updateViewModeUI() {
    const isCards = viewMode === 'cards';
    facViewTableBtn.classList.toggle('active', !isCards);
    facViewTableBtn.setAttribute('aria-pressed', String(!isCards));
    facViewCardsBtn.classList.toggle('active', isCards);
    facViewCardsBtn.setAttribute('aria-pressed', String(isCards));
    facTableWrap.classList.toggle('hidden', isCards);
    studentsCardGrid.classList.toggle('hidden', !isCards);
  }

  function setViewMode(mode) {
    viewMode = mode === 'cards' ? 'cards' : 'table';
    try { localStorage.setItem(VIEW_MODE_KEY, viewMode); } catch (_) { /* ignore storage */ }
    updateViewModeUI();
    renderStudentsView(currentPageItems);
  }

  facViewTableBtn.addEventListener('click', () => setViewMode('table'));
  facViewCardsBtn.addEventListener('click', () => setViewMode('cards'));
  updateViewModeUI();

  function syncQuickYearPills() {
    document.querySelectorAll('#facQuickYearBar .quick-pill').forEach((btn) => {
      btn.classList.toggle('active', (btn.dataset.qyear || '') === state.year);
    });
  }

  function syncSortHeaders() {
    document.querySelectorAll('[data-fac-sort]').forEach((btn) => {
      const col = btn.dataset.facSort;
      const isAsc = state.sort === col;
      const isDesc = state.sort === `-${col}`;
      btn.classList.toggle('active', isAsc || isDesc);
      const th = btn.closest('th');
      if (th) th.setAttribute('aria-sort', isAsc ? 'ascending' : isDesc ? 'descending' : 'none');
      const use = btn.querySelector('use');
      if (use) use.setAttribute('href', `/assets/icons.svg#${isAsc ? 'arrow-up' : 'arrow-down'}`);
    });
  }

  document.querySelectorAll('[data-fac-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.facSort;
      state.sort = state.sort === col ? `-${col}` : col;
      sortSelect.value = state.sort;
      state.page = 1;
      syncSortHeaders();
      loadStudents();
    });
  });

  let currentUserPhotoUrl = null;
  const facCoverCtrl = mountCoverSystem({
    skylineContainers: [
      document.getElementById('facProfileSkylineWrap'),
      document.getElementById('facHeroSkylineWrap'),
    ],
    coverImgEls: [
      document.getElementById('facProfileCoverImg'),
      document.getElementById('facHeroCoverImg'),
    ],
    skeletonEl: document.getElementById('facProfileCoverSkeleton'),
    openBtns: [
      document.getElementById('facChangeCoverBtn'),
    ],
    modalBackdrop: document.getElementById('coverPickerBackdrop'),
    modalEl: document.getElementById('coverPickerModal'),
    closeBtns: [
      document.getElementById('closeCoverModalBtn'),
      document.getElementById('cancelCoverBtn'),
    ],
    applyBtn: document.getElementById('applyCoverBtn'),
    radioGrid: document.getElementById('coverRadioGrid'),
    emptyMsg: document.getElementById('coverEmptyMsg'),
    previewImg: document.getElementById('coverPreviewImg'),
    previewSkylineWrap: document.getElementById('coverPreviewSkylineWrap'),
    previewLabel: document.getElementById('coverPreviewLabel'),
    apiRequest,
    fetchCachedPhoto,
    showToast,
    setButtonLoading,
    endpointPutCover: '/api/auth/profile/cover',
    getCurrentCoverId: () => currentUser?.coverImageId || '',
    onCoverUpdated: (nextId) => { if (currentUser) currentUser.coverImageId = nextId || null; },
    prefix: 'fac',
  });

  function renderAllFacultyAvatars(user) {
    const opts = { name: user.name, photoUrl: currentUserPhotoUrl };
    renderAvatar(document.getElementById('headerAvatarWrap'), { ...opts, sizeClass: 'avatar-sm' });
    renderAvatar(document.getElementById('heroAvatarWrap'), { ...opts, sizeClass: 'avatar-lg', ring: true });
    renderAvatar(document.getElementById('facCoverAvatarWrap'), { ...opts, sizeClass: 'avatar-xl', ring: true });
    renderAvatar(document.getElementById('facProfAvatarWrap'), { ...opts, sizeClass: 'avatar-lg', ring: true });
    renderAvatar(document.getElementById('facIdCardAvatarWrap'), { ...opts, sizeClass: 'avatar-lg', ring: true });
  }

  async function loadFacultyPortrait() {
    if (!currentUser || !currentUser.hasPhoto) {
      currentUserPhotoUrl = null;
      if (currentUser) renderAllFacultyAvatars(currentUser);
      return;
    }
    try {
      currentUserPhotoUrl = await fetchCachedPhoto('/api/auth/profile/photo');
    } catch (photoErr) {
      console.warn('Faculty portrait unavailable:', photoErr);
      currentUserPhotoUrl = null;
    }
    renderAllFacultyAvatars(currentUser);
  }

  wireUserPhotoUpload({
    inputEl: document.getElementById('facPhotoInput'),
    triggerBtns: [
      document.getElementById('facCoverCameraBtn'),
    ],
    apiRequest,
    clearPhotoCache,
    showToast,
    onUploaded: async () => {
      if (currentUser) currentUser.hasPhoto = true;
      await loadFacultyPortrait();
    },
  });

  function hydrateFacultyIdentity(user) {
    currentUser = user;
    document.getElementById('headerUserName').textContent = getGreetingName(user.name);
    document.getElementById('menuUserName').textContent = user.name;
    document.getElementById('facultyHeroHeading').textContent = user.name;
    document.getElementById('facultyEmail').textContent = user.email;
    renderAllFacultyAvatars(user);

    const coverName = document.getElementById('facCoverName');
    if (coverName) {
      coverName.textContent = user.name;
      const statusStr = user.isActive ? 'Active' : 'Inactive';
      const covStatus = document.getElementById('facCoverStatusBadge');
      if (covStatus) {
        covStatus.textContent = statusStr;
        covStatus.className = `badge ${user.isActive ? 'badge-active' : 'badge-inactive'}`;
      }
      const covMail = document.getElementById('facCoverEmailText');
      if (covMail) covMail.textContent = user.email;
    }

    const profName = document.getElementById('facProfName');
    if (profName) {
      const statusStr = user.isActive ? 'Active' : 'Inactive';
      profName.textContent = user.name;
      document.getElementById('facProfEmail').textContent = user.email;
      document.getElementById('facProfJoined').textContent = formatDate(user.createdAt);
      document.getElementById('facProfNameInput').value = user.name || '';
      const statusBadge = document.getElementById('facProfStatusBadge');
      statusBadge.textContent = statusStr;
      statusBadge.className = `badge ${user.isActive ? 'badge-active' : 'badge-inactive'}`;

      document.getElementById('facIdCardName').textContent = user.name;
      document.getElementById('facIdCardEmail').textContent = user.email;
      document.getElementById('facIdCardIssued').textContent = `Issued: ${formatDate(user.createdAt)}`;
      const idTag = document.getElementById('facIdCardStatusTag');
      idTag.textContent = statusStr;
      idTag.className = `badge ${user.isActive ? 'badge-active' : 'badge-inactive'}`;

      const qrWrap = document.getElementById('facultyIdQrWrap');
      if (qrWrap && window.SIMSQr) {
        clearEl(qrWrap);
        const qrText = [
          'SIMS FACULTY ID',
          `Name: ${user.name || '-'}`,
          'Role: Faculty',
          `Email: ${user.email || '-'}`,
          'Access: Read-Only Directory',
          `Status: ${statusStr}`,
        ].join('\n');
        qrWrap.appendChild(window.SIMSQr.renderSvgElement(qrText, { label: `QR code for ${user.name}` }));
      }
    }
  }

  let facProfileActLoaded = false;
  async function loadFacultyActivity(force = false) {
    if (!force && facProfileActLoaded) return;
    const tbody = document.getElementById('facProfileActivityBody');
    if (!tbody) return;
    try {
      const res = await apiRequest('/api/auth/activity');
      facProfileActLoaded = true;
      renderActivityRows(tbody, res.data?.items || [], { emptyColspan: 3 });
    } catch (err) {
      showToast(err.message || 'Could not load activity.', 'error');
    }
  }

  function switchTab(tab, updateHash = true) {
    const allowed = new Set(['directory', 'mentorship', 'announcements', 'profile']);
    const target = allowed.has(tab) ? tab : 'directory';
    currentTab = target;

    const isDir = target === 'directory';
    const isMnt = target === 'mentorship';
    const isAnn = target === 'announcements';
    const isProf = target === 'profile';
    const dirHint = document.getElementById('facultyDirHint');

    tabDirBtn.className = `btn btn-sm ${isDir ? 'btn-primary' : 'btn-secondary'}`;
    if (tabMentorBtn) tabMentorBtn.className = `btn btn-sm ${isMnt ? 'btn-primary' : 'btn-secondary'}`;
    tabAnnBtn.className = `btn btn-sm ${isAnn ? 'btn-primary' : 'btn-secondary'}`;
    if (tabProfileBtn) tabProfileBtn.className = `btn btn-sm ${isProf ? 'btn-primary' : 'btn-secondary'}`;

    tabDirBtn.setAttribute('aria-selected', String(isDir));
    if (tabMentorBtn) tabMentorBtn.setAttribute('aria-selected', String(isMnt));
    tabAnnBtn.setAttribute('aria-selected', String(isAnn));
    if (tabProfileBtn) tabProfileBtn.setAttribute('aria-selected', String(isProf));

    directoryPanel.classList.toggle('hidden', !isDir);
    if (mentorshipPanel) mentorshipPanel.classList.toggle('hidden', !isMnt);
    announcementsPanel.classList.toggle('hidden', !isAnn);
    if (profilePanel) profilePanel.classList.toggle('hidden', !isProf);
    if (dirHint) dirHint.classList.toggle('hidden', !isDir);

    if (updateHash) {
      const hashTarget = `#${target}`;
      if (window.location.hash !== hashTarget) history.replaceState(null, '', hashTarget);
    }

    if (isMnt) {
      loadFacultyMentorship();
    } else if (isAnn) {
      markAnnouncementsSeen();
      renderBellList(cachedAnnouncements);
    } else if (isProf) {
      loadFacultyActivity(false);
    }
  }

  tabDirBtn.addEventListener('click', () => switchTab('directory'));
  if (tabMentorBtn) tabMentorBtn.addEventListener('click', () => switchTab('mentorship'));
  tabAnnBtn.addEventListener('click', () => switchTab('announcements'));
  if (tabProfileBtn) tabProfileBtn.addEventListener('click', () => switchTab('profile'));
  document.getElementById('heroMentorsBtn')?.addEventListener('click', () => switchTab('mentorship'));
  document.getElementById('menuFacProfileBtn')?.addEventListener('click', () => {
    userMenu.classList.add('hidden');
    switchTab('profile');
  });
  document.getElementById('heroProfileBtn')?.addEventListener('click', () => switchTab('profile'));
  document.getElementById('facProfCopyEmailBtn')?.addEventListener('click', () => {
    if (currentUser) copyToClipboard(currentUser.email, 'Faculty email copied');
  });
  document.getElementById('facCoverCopyEmailBtn')?.addEventListener('click', () => {
    if (currentUser) copyToClipboard(currentUser.email, 'Faculty email copied');
  });
  document.getElementById('facProfChangePwBtn')?.addEventListener('click', () => {
    pwModalBackdrop.classList.remove('hidden');
    pwTrap.activate();
  });
  document.getElementById('facultyIdPrintBtn')?.addEventListener('click', () => window.print());
  document.getElementById('facProfActRefreshBtn')?.addEventListener('click', () => loadFacultyActivity(true));

  const facProfileForm = document.getElementById('facProfileForm');
  const facProfSaveBtn = document.getElementById('facProfSaveBtn');
  if (facProfileForm) {
    facProfileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFieldErrors(facProfileForm);
      const nextName = facProfileForm.name.value.trim();
      if (nextName.length < 2 || nextName.length > 100) {
        showFieldErrors(facProfileForm, { name: 'Full name must be between 2 and 100 characters' });
        triggerShake(facProfileForm);
        return;
      }
      setButtonLoading(facProfSaveBtn, true, 'Saving...', 'Save Name');
      try {
        const res = await apiRequest('/api/auth/profile', { method: 'PUT', body: { name: nextName } });
        hydrateFacultyIdentity(res.data.user);
        showToast('Profile name updated.', 'success');
      } catch (err) {
        if (err.errors) showFieldErrors(facProfileForm, err.errors);
        showToast(err.message || 'Could not update profile.', 'error');
      } finally {
        setButtonLoading(facProfSaveBtn, false, 'Saving...', 'Save Name');
      }
    });
  }

  window.addEventListener('hashchange', () => {
    const clean = window.location.hash.replace(/^#/, '');
    if (clean === 'directory' || clean === 'mentorship' || clean === 'announcements' || clean === 'profile') {
      switchTab(clean, false);
    }
  });

  /* --- Faculty Mentor Profile & Inquiries Workspace --- */
  const facMentorProfileForm = document.getElementById('facMentorProfileForm');
  const facMntSaveBtn = document.getElementById('facMntSaveBtn');
  const facMntStatusFilter = document.getElementById('facMntStatusFilter');
  const facMentorInqList = document.getElementById('facMentorInqList');
  const heroMentorOpenMetric = document.getElementById('heroMentorOpenMetric');

  function updateMentorCounters(inquiries) {
    const openCount = (inquiries || []).filter((i) => i.status === 'open').length;
    if (heroMentorOpenMetric) heroMentorOpenMetric.textContent = `${openCount} open`;
    if (tabMentorBadge) {
      tabMentorBadge.textContent = String(openCount);
      tabMentorBadge.classList.toggle('hidden', openCount <= 0);
    }
  }

  function renderFacultyInquiries(items) {
    if (!facMentorInqList) return;
    clearEl(facMentorInqList);
    const st = facMntStatusFilter?.value || '';
    const filtered = st ? items.filter((i) => i.status === st) : items;

    if (filtered.length === 0) {
      facMentorInqList.appendChild(buildEmptyState({
        icon: 'message-circle',
        title: st ? 'No matching inquiries' : 'No student inquiries yet',
        message: 'When students reach out to you under Contact Mentors, their messages will appear here.',
      }));
      return;
    }

    filtered.forEach((inq) => {
      const sel = dom('select', { attrs: { 'aria-label': `Status for ${inq.subject}` } },
        dom('option', { value: 'open', text: 'Open' }),
        dom('option', { value: 'replied', text: 'Replied' }),
        dom('option', { value: 'resolved', text: 'Resolved' })
      );
      sel.value = inq.status;

      const replyInp = dom('input', {
        type: 'text',
        value: inq.reply || '',
        attrs: { placeholder: 'Write guidance, meeting time, or reply...', maxlength: '800' },
      });

      const sendBtn = dom('button', {
        type: 'button',
        className: 'btn btn-primary btn-sm',
        text: 'Send Reply',
        on: {
          click: async () => {
            setButtonLoading(sendBtn, true, 'Saving...', 'Send Reply');
            try {
              await apiRequest(`/api/campus/mentor-inquiries/${inq.id}`, {
                method: 'PATCH',
                body: { status: sel.value, reply: replyInp.value.trim() },
              });
              showToast('Mentor reply saved.', 'success');
              await loadFacultyMentorship();
            } catch (err) {
              showToast(err.message || 'Could not save reply.', 'error');
              setButtonLoading(sendBtn, false, 'Saving...', 'Send Reply');
            }
          },
        },
      });

      const stBadgeCls = inq.status === 'resolved' ? 'badge-active' : inq.status === 'replied' ? 'badge-info' : 'badge-warn';
      facMentorInqList.appendChild(
        dom('article', { className: 'campus-item-card' },
          dom('div', { className: 'campus-item-head' },
            dom('div', {},
              dom('span', { className: 'eyebrow', text: `${inq.studentName} (${inq.registrationNo}) · ${inq.department}` }),
              dom('h3', { className: 'campus-item-title', text: inq.subject })
            ),
            dom('span', { className: `badge ${stBadgeCls}`, text: inq.status })
          ),
          dom('p', { className: 'card-subtitle', text: inq.message }),
          dom('div', { className: 'action-group' }, sel, replyInp, sendBtn)
        )
      );
    });
  }

  let cachedFacultyInquiries = [];
  async function loadFacultyMentorship() {
    try {
      const [meRes, inqRes] = await Promise.all([
        apiRequest('/api/campus/mentors/me'),
        apiRequest('/api/campus/mentor-inquiries'),
      ]);
      const m = meRes.data || {};
      if (facMentorProfileForm) {
        facMentorProfileForm.department.value = m.department || '';
        facMentorProfileForm.designation.value = m.designation || '';
        facMentorProfileForm.officeRoom.value = m.officeRoom || '';
        facMentorProfileForm.officeHours.value = m.officeHours || '';
        facMentorProfileForm.specialization.value = m.specialization || '';
        if (facMentorProfileForm.isActive) facMentorProfileForm.isActive.checked = m.isActive !== false;
      }
      cachedFacultyInquiries = inqRes.data?.items || [];
      updateMentorCounters(cachedFacultyInquiries);
      renderFacultyInquiries(cachedFacultyInquiries);
    } catch (err) {
      showToast(err.message || 'Could not load mentorship workspace.', 'error');
    }
  }

  facMentorProfileForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(facMentorProfileForm);
    const payload = {
      department: facMentorProfileForm.department.value.trim(),
      designation: facMentorProfileForm.designation.value.trim(),
      officeRoom: facMentorProfileForm.officeRoom.value.trim(),
      officeHours: facMentorProfileForm.officeHours.value.trim(),
      specialization: facMentorProfileForm.specialization.value.trim(),
      isActive: Boolean(facMentorProfileForm.isActive?.checked),
    };
    if (payload.department.length < 2) {
      showFieldErrors(facMentorProfileForm, { department: 'Department must be at least 2 characters' });
      triggerShake(facMentorProfileForm);
      return;
    }

    setButtonLoading(facMntSaveBtn, true, 'Saving...', 'Save Mentor Profile');
    try {
      await apiRequest('/api/campus/mentors/me', { method: 'PUT', body: payload });
      showToast('Mentor card updated.', 'success');
    } catch (err) {
      if (err.errors) showFieldErrors(facMentorProfileForm, err.errors);
      showToast(err.message || 'Failed to update mentor profile.', 'error');
    } finally {
      setButtonLoading(facMntSaveBtn, false, 'Saving...', 'Save Mentor Profile');
    }
  });
  facMntStatusFilter?.addEventListener('change', () => renderFacultyInquiries(cachedFacultyInquiries));
  bindRefreshButton(document.getElementById('facMntRefreshBtn'), async () => {
    await loadFacultyMentorship();
    showToast('Mentorship inbox refreshed.', 'success');
  });
  if (heroPublishAnnBtn) {
    heroPublishAnnBtn.addEventListener('click', () => {
      switchTab('announcements');
      facultyAnnForm.title.focus();
    });
  }

  const drawerTrap = createFocusTrap(detailDrawer, closeDrawer);
  const photoLightboxTrap = createFocusTrap(facPhotoLightboxModal, closePhotoLightbox);

  function closePhotoLightbox() {
    facPhotoLightboxBackdrop.classList.add('hidden');
    photoLightboxTrap.deactivate();
    if (!detailDrawerBackdrop.classList.contains('hidden')) drawerTrap.activate();
  }

  if (facDrawerAvatarBtn) {
    facDrawerAvatarBtn.addEventListener('click', () => {
      if (!drawerBlobUrl) return;
      facPhotoLightboxTitle.textContent = activeDrawerStudent ? `${activeDrawerStudent.name} — Photo` : 'Student Photo';
      facPhotoLightboxImg.src = drawerBlobUrl;
      drawerTrap.deactivate();
      facPhotoLightboxBackdrop.classList.remove('hidden');
      photoLightboxTrap.activate();
    });
  }
  document.getElementById('closeFacPhotoLightboxBtn').addEventListener('click', closePhotoLightbox);
  facPhotoLightboxBackdrop.addEventListener('click', (e) => {
    if (e.target === facPhotoLightboxBackdrop) closePhotoLightbox();
  });

  function closeDrawer() {
    detailDrawerBackdrop.classList.add('hidden');
    activeDrawerStudent = null;
    drawerBlobUrl = null;
    if (facDrawerAvatarBtn) facDrawerAvatarBtn.disabled = true;
    drawerTrap.deactivate();
  }
  document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
  detailDrawerBackdrop.addEventListener('click', (e) => {
    if (e.target === detailDrawerBackdrop) closeDrawer();
  });

  [
    ['facCopyRegBtn', 'registrationNo', 'Registration no. copied'],
    ['facCopyEmailBtn', 'email', 'Email copied'],
    ['facCopyPhoneBtn', 'phone', 'Phone copied'],
  ].forEach(([id, key, label]) => {
    document.getElementById(id).addEventListener('click', () => {
      if (activeDrawerStudent?.[key]) copyToClipboard(activeDrawerStudent[key], label);
    });
  });

  const delTrap = createFocusTrap(confirmDelModal, () => {
    confirmDelBackdrop.classList.add('hidden');
    delTrap.deactivate();
  });
  document.getElementById('cancelDelAnnBtn').addEventListener('click', () => {
    deletingAnnId = null;
    confirmDelBackdrop.classList.add('hidden');
    delTrap.deactivate();
  });

  wirePasswordToggle(document.getElementById('curPwInput'), document.getElementById('toggleFacCurPwBtn'));
  wirePasswordToggle(newPwInput, document.getElementById('toggleFacNewPwBtn'));
  wirePasswordToggle(document.getElementById('confPwInput'), document.getElementById('toggleFacConfPwBtn'));
  const facPwMeter = wirePasswordMeter(newPwInput, 'facPwStrengthBox', 'facPwStrengthLabel', [
    'facPwRuleLength',
    'facPwRuleLetter',
    'facPwRuleNumber',
    'facPwRuleBonus',
  ]);

  const pwTrap = createFocusTrap(pwModal, closePwModal);
  function closePwModal() {
    pwModalBackdrop.classList.add('hidden');
    clearFieldErrors(changePwModalForm);
    changePwModalForm.reset();
    facPwMeter.reset();
    pwTrap.deactivate();
  }
  document.getElementById('menuChangePwBtn').addEventListener('click', () => {
    userMenu.classList.add('hidden');
    pwModalBackdrop.classList.remove('hidden');
    pwTrap.activate();
  });
  document.getElementById('closePwModalBtn').addEventListener('click', closePwModal);
  document.getElementById('cancelPwBtn').addEventListener('click', closePwModal);
  pwModalBackdrop.addEventListener('click', (e) => {
    if (e.target === pwModalBackdrop) closePwModal();
  });

  document.getElementById('logoutBtn').addEventListener('click', performLogout);
  document.getElementById('bellGoAnnBtn').addEventListener('click', () => {
    bellPopover.classList.add('hidden');
    switchTab('announcements');
  });

  initHeaderMenus({
    bellBtn,
    bellPopover,
    bellList,
    bellBadge,
    userBtn: userMenuBtn,
    userMenu,
    onBellOpen: () => {
      markAnnouncementsSeen();
      renderBellList(cachedAnnouncements);
    },
  });

  function updateDrawerNavButtons(studentId) {
    const idx = currentPageItems.findIndex((item) => (item.id || item._id) === studentId);
    if (idx === -1 || currentPageItems.length <= 1) {
      drawerPrevBtn.disabled = true;
      drawerNextBtn.disabled = true;
      drawerPosLabel.textContent = idx === -1 ? 'Profile' : '1 of 1';
      return;
    }
    drawerPrevBtn.disabled = idx <= 0;
    drawerNextBtn.disabled = idx >= currentPageItems.length - 1;
    drawerPosLabel.textContent = `${idx + 1} of ${currentPageItems.length}`;
  }

  function stepDrawer(delta) {
    if (!activeDrawerStudent) return;
    const currentId = activeDrawerStudent.id || activeDrawerStudent._id;
    const idx = currentPageItems.findIndex((item) => (item.id || item._id) === currentId);
    const target = idx !== -1 ? currentPageItems[idx + delta] : null;
    if (target) openStudentDrawer(target.id || target._id);
  }

  drawerPrevBtn.addEventListener('click', () => stepDrawer(-1));
  drawerNextBtn.addEventListener('click', () => stepDrawer(1));

  async function openStudentDrawer(studentId) {
    try {
      const res = await apiRequest(`/api/students/${studentId}`);
      const s = res.data;
      activeDrawerStudent = s;

      document.getElementById('detailName').textContent = s.name || '-';
      document.getElementById('detailRegNo').textContent = s.registrationNo || '-';
      const badge = document.getElementById('detailStatusBadge');
      if (badge) {
        badge.textContent = s.isActive ? 'Active' : 'Inactive';
        badge.className = `badge ${s.isActive ? 'badge-active' : 'badge-inactive'}`;
      }
      document.getElementById('detailEmail').textContent = s.email || '-';
      document.getElementById('detailDepartment').textContent = s.department || '-';
      document.getElementById('detailYear').textContent = s.year ? `Year ${s.year}` : '-';
      document.getElementById('detailPhone').textContent = s.phone || '-';
      document.getElementById('detailStatus').textContent = `${s.isActive ? 'Active' : 'Inactive'} · Joined ${formatDate(s.createdAt)}`;

      drawerBlobUrl = null;
      if (facDrawerAvatarBtn) facDrawerAvatarBtn.disabled = true;
      const avWrap = document.getElementById('drawerAvatarWrap');
      renderAvatar(avWrap, { name: s.name, photoUrl: null, sizeClass: 'avatar-lg', ring: true });

      updateDrawerNavButtons(s.id || studentId);
      detailDrawerBackdrop.classList.remove('hidden');
      drawerTrap.activate();

      if (s.hasPhoto) {
        try {
          const url = await fetchCachedPhoto(`/api/students/${s.id}/photo`);
          if (url && activeDrawerStudent && activeDrawerStudent.id === s.id) {
            drawerBlobUrl = url;
            if (facDrawerAvatarBtn) facDrawerAvatarBtn.disabled = false;
            renderAvatar(avWrap, { name: s.name, photoUrl: url, sizeClass: 'avatar-lg', ring: true });
          }
        } catch (photoErr) {
          console.warn('Student drawer photo unavailable:', s.id, photoErr);
        }
      }
    } catch (err) {
      showToast(err.message || 'Could not load student details.', 'error');
    }
  }

  function applyDepartmentFilter(dept) {
    state.department = dept;
    departmentInput.value = dept;
    state.page = 1;
    loadStudents();
  }

  function renderFilterChips() {
    clearEl(facActiveFilterChips);
    const chips = [
      { label: 'Search', val: state.search, clear: () => { state.search = ''; searchInput.value = ''; } },
      { label: 'Dept', val: state.department, clear: () => { state.department = ''; departmentInput.value = ''; } },
      { label: 'Year', val: state.year ? `Year ${state.year}` : '', clear: () => { state.year = ''; yearSelect.value = ''; syncQuickYearPills(); } },
      { label: 'Status', val: state.isActive === 'true' ? 'Active' : state.isActive === 'false' ? 'Inactive' : '', clear: () => { state.isActive = ''; statusSelect.value = ''; } },
    ].filter((c) => Boolean(c.val));

    chips.forEach((c) => {
      facActiveFilterChips.appendChild(
        dom('button', {
          type: 'button',
          className: 'copy-chip',
          text: `${c.label}: ${c.val} ×`,
          attrs: { 'aria-label': `Clear ${c.label} filter` },
          on: { click: () => { c.clear(); state.page = 1; loadStudents(); } },
        })
      );
    });
  }

  function resetAllFilters() {
    filterForm.reset();
    Object.assign(state, { search: '', department: '', year: '', isActive: '', sort: 'newest', page: 1 });
    syncQuickYearPills();
    syncSortHeaders();
    loadStudents();
  }

  function hydrateStudentAvatar(student, avWrap, sizeClass) {
    renderAvatar(avWrap, { name: student.name, photoUrl: null, sizeClass });
    if (student.hasPhoto) {
      const sid = student.id || student._id;
      fetchCachedPhoto(`/api/students/${sid}/photo`)
        .then((url) => { if (url) renderAvatar(avWrap, { name: student.name, photoUrl: url, sizeClass }); })
        .catch((photoErr) => console.warn('Student avatar unavailable:', sid, photoErr));
    }
  }

  function makeDeptBadgeButton(dept) {
    return dom('button', {
      type: 'button',
      className: 'cmd-inline-filter-btn',
      title: `Filter by ${dept}`,
      on: { click: (e) => { e.stopPropagation(); if (dept) applyDepartmentFilter(dept); } },
    }, dom('span', { className: 'badge badge-info', text: dept || '-' }));
  }

  function makeEmptyStudentsState() {
    const hasFilters = Boolean(state.search || state.department || state.year || state.isActive);
    return buildEmptyState({
      icon: 'users',
      title: 'No matching students',
      message: hasFilters ? 'Try clearing or adjusting your search filters.' : 'No enrolled student records are available yet.',
      actionLabel: hasFilters ? 'Reset filters' : '',
      onAction: hasFilters ? resetAllFilters : null,
    });
  }

  function renderStudentsTable(items) {
    clearEl(tableBody);
    if (!items || items.length === 0) {
      tableBody.appendChild(dom('tr', {}, dom('td', { colSpan: 7, className: 'empty-cell' }, makeEmptyStudentsState())));
      return;
    }

    const frag = document.createDocumentFragment();
    items.forEach((student) => {
      const sid = student.id || student._id;
      const avWrap = dom('span');
      hydrateStudentAvatar(student, avWrap, 'avatar-sm');

      const tr = dom('tr', {
        className: 'clickable-row',
        on: { click: (e) => { if (!e.target.closest('button')) openStudentDrawer(sid); } },
      },
        dom('td', { attrs: { 'data-label': 'Student' } },
          dom('div', { className: 'user-cell' }, avWrap,
            dom('div', { className: 'user-cell-meta' },
              dom('div', { className: 'user-cell-name', text: student.name }),
              dom('div', { className: 'user-cell-sub', text: student.email })
            )
          )
        ),
        dom('td', { className: 'mono', text: student.registrationNo || '-', attrs: { 'data-label': 'Reg. No.' } }),
        dom('td', { attrs: { 'data-label': 'Department' } }, makeDeptBadgeButton(student.department)),
        dom('td', { className: 'mono', text: student.year ? `Yr ${student.year}` : '-', attrs: { 'data-label': 'Year' } }),
        dom('td', { className: 'fac-col-phone mono', text: student.phone || '-', attrs: { 'data-label': 'Phone' } }),
        dom('td', { attrs: { 'data-label': 'Status' } },
          dom('span', { className: `badge ${student.isActive ? 'badge-active' : 'badge-inactive'}`, text: student.isActive ? 'Active' : 'Inactive' })
        ),
        dom('td', { attrs: { 'data-label': 'Action' } },
          dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: 'View', on: { click: () => openStudentDrawer(sid) } })
        )
      );
      frag.appendChild(tr);
    });
    tableBody.appendChild(frag);
  }

  function renderStudentsCards(items) {
    clearEl(studentsCardGrid);
    if (!items || items.length === 0) {
      studentsCardGrid.appendChild(dom('div', { className: 'module-card-featured' }, makeEmptyStudentsState()));
      return;
    }

    items.forEach((student) => {
      const sid = student.id || student._id;
      const avWrap = dom('span');
      hydrateStudentAvatar(student, avWrap, 'avatar-md');

      const card = dom('article', {
        className: 'fac-student-card',
        attrs: { tabindex: '0' },
        on: {
          click: (e) => { if (!e.target.closest('button')) openStudentDrawer(sid); },
          keydown: (e) => { if (e.key === 'Enter' && e.target === card) openStudentDrawer(sid); },
        },
      },
        dom('div', { className: 'fac-student-card-head' },
          dom('div', { className: 'user-cell' }, avWrap,
            dom('div', { className: 'user-cell-meta' },
              dom('div', { className: 'user-cell-name', text: student.name }),
              dom('div', { className: 'user-cell-sub', text: student.email })
            )
          ),
          dom('span', { className: `badge ${student.isActive ? 'badge-active' : 'badge-inactive'}`, text: student.isActive ? 'Active' : 'Inactive' })
        ),
        dom('div', { className: 'fac-student-card-meta' },
          dom('div', { className: 'fac-student-card-meta-row' },
            dom('span', { className: 'pill-chip mono', text: student.registrationNo || '-' }),
            dom('span', { className: 'eyebrow mono', text: student.year ? `Year ${student.year}` : '-' })
          ),
          dom('div', { className: 'fac-student-card-meta-row' },
            makeDeptBadgeButton(student.department),
            dom('span', { className: 'mono', text: student.phone || '-' })
          )
        ),
        dom('div', { className: 'fac-student-card-foot' },
          dom('span', { className: 'eyebrow', text: `Joined ${formatDate(student.createdAt)}` }),
          dom('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: 'View Profile', on: { click: () => openStudentDrawer(sid) } })
        )
      );
      studentsCardGrid.appendChild(card);
    });
    applyStagger(studentsCardGrid);
  }

  function renderStudentsView(items) {
    if (viewMode === 'cards') renderStudentsCards(items);
    else renderStudentsTable(items);
  }

  function syncDepartmentDatalist(items) {
    let added = false;
    (items || []).forEach((item) => {
      if (item.department && !knownDepartments.has(item.department)) {
        knownDepartments.add(item.department);
        added = true;
      }
    });
    if (!added || !facDeptDatalist) return;
    clearEl(facDeptDatalist);
    Array.from(knownDepartments).sort().forEach((dept) => {
      facDeptDatalist.appendChild(dom('option', { value: dept }));
    });
  }

  let studentsAbort = null;

  async function loadStudents() {
    if (studentsAbort) studentsAbort.abort();
    const controller = new AbortController();
    studentsAbort = controller;
    tableSkeleton.classList.remove('hidden');
    facTableWrap.classList.add('is-loading');
    renderFilterChips();

    const params = new URLSearchParams({ page: String(state.page), limit: String(state.limit), sort: state.sort });
    if (state.search) params.set('search', state.search);
    if (state.department) params.set('department', state.department);
    if (state.year) params.set('year', state.year);
    if (state.isActive) params.set('isActive', state.isActive);

    try {
      const res = await apiRequest(`/api/students?${params.toString()}`, { signal: controller.signal });
      const { items, page, limit, total } = res.data;
      Object.assign(state, { page, limit, total });
      currentPageItems = items || [];

      const hasFilters = Boolean(state.search || state.department || state.year || state.isActive);
      if (!hasFilters || baselineTotal === null) {
        baselineTotal = total;
        animateCountUp(totalStudentsCount, total);
      }
      if (heroVisibleMetric) heroVisibleMetric.textContent = String(total);

      const activeOnPage = currentPageItems.filter((s) => s.isActive).length;
      if (heroActiveMetric) {
        heroActiveMetric.textContent = currentPageItems.length === 0
          ? 'No rows'
          : `${activeOnPage} active · ${currentPageItems.length - activeOnPage} off`;
      }

      syncDepartmentDatalist(currentPageItems);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = total === 0 ? 0 : (page - 1) * limit + 1;
      const end = Math.min(total, page * limit);
      paginationInfo.textContent = `Showing ${start}–${end} of ${total} · Page ${page}/${totalPages}`;
      prevPageBtn.disabled = page <= 1;
      nextPageBtn.disabled = page >= totalPages;

      renderPaginationNums(facPageNumbers, page, totalPages, (p) => { state.page = p; loadStudents(); });
      renderStudentsView(currentPageItems);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast(err.message || 'Failed to load students.', 'error');
    } finally {
      if (studentsAbort === controller) {
        studentsAbort = null;
        tableSkeleton.classList.add('hidden');
        facTableWrap.classList.remove('is-loading');
      }
    }
  }

  function renderBellList(items) {
    const unread = renderBellPopoverList(bellList, bellBadge, items, {
      onSelect: () => {
        bellPopover.classList.add('hidden');
        switchTab('announcements');
      },
    });
    if (tabAnnBadge) {
      tabAnnBadge.textContent = String(unread);
      tabAnnBadge.classList.toggle('hidden', unread <= 0);
    }
    if (heroAnnMetric) {
      heroAnnMetric.textContent = unread > 0 ? `${unread} unread / ${(items || []).length}` : String((items || []).length);
    }
  }

  function renderAnnouncements(items) {
    cachedAnnouncements = items || [];
    renderBellList(cachedAnnouncements);

    const q = annFilter.search.toLowerCase();
    const filtered = cachedAnnouncements.filter((a) => {
      if (annFilter.audience && a.audience !== annFilter.audience) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.body.toLowerCase().includes(q)) return false;
      return true;
    });

    if (facAnnCountSub) {
      facAnnCountSub.textContent = `${filtered.length} notice${filtered.length === 1 ? '' : 's'}`;
    }

    clearEl(facultyAnnList);
    if (filtered.length === 0) {
      facultyAnnList.appendChild(buildEmptyState({
        icon: 'megaphone',
        title: cachedAnnouncements.length === 0 ? 'No announcements yet' : 'No matching notices',
        message: cachedAnnouncements.length === 0 ? 'Publish the first notice using the composer.' : 'Try adjusting your audience or search filter.',
      }));
      return;
    }

    filtered.forEach((a) => {
      const actions = [];
      if (currentUser && a.author && a.author.id === currentUser.id) {
        actions.push(
          dom('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: 'Edit',
            on: {
              click: () => {
                editingAnnId = a.id;
                facultyAnnForm.title.value = a.title;
                facultyAnnForm.body.value = a.body;
                facultyAnnForm.audience.value = a.audience === 'students' ? 'students' : 'all';
                facultyAnnForm.pinned.checked = Boolean(a.pinned);
                updateAnnCharCounter();
                if (facAnnEditBanner) {
                  facAnnEditBanner.textContent = `Editing "${a.title}" — save changes or cancel.`;
                  facAnnEditBanner.classList.remove('hidden');
                }
                facAnnCancelEditBtn.classList.remove('hidden');
                facAnnSubmitBtn.querySelector('.btn-label').textContent = 'Save Update';
                facultyAnnForm.title.focus();
              },
            },
          }),
          dom('button', {
            type: 'button',
            className: 'btn btn-danger btn-sm',
            text: 'Delete',
            on: {
              click: () => {
                deletingAnnId = a.id;
                confirmDelBackdrop.classList.remove('hidden');
                delTrap.activate();
              },
            },
          })
        );
      }
      facultyAnnList.appendChild(renderAnnouncementCard(a, { metaPrefix: 'By', actions }));
    });
    applyStagger(facultyAnnList);
  }

  async function loadAnnouncements() {
    try {
      const res = await apiRequest('/api/announcements?limit=25');
      renderAnnouncements(res.data?.items || []);
    } catch (err) {
      showToast(err.message || 'Failed to load announcements.', 'error');
    }
  }

  function updateAnnCharCounter() {
    if (!facAnnBody || !facAnnCharCount) return;
    const len = facAnnBody.value.length;
    facAnnCharCount.textContent = `${len} / 2000 characters`;
    if (facAnnCharBar) {
      facAnnCharBar.style.width = `${Math.min(100, Math.round((len / 2000) * 100))}%`;
      facAnnCharBar.classList.toggle('warn', len > 1600 && len <= 1900);
      facAnnCharBar.classList.toggle('danger', len > 1900);
    }
  }

  if (facAnnBody) {
    facAnnBody.addEventListener('input', updateAnnCharCounter);
    updateAnnCharCounter();
  }

  wireSegmented('#facAnnAudSegmented .seg-btn', 'fannAud', (val) => {
    annFilter.audience = val;
    renderAnnouncements(cachedAnnouncements);
  });

  if (facAnnSearchInput) {
    facAnnSearchInput.addEventListener('input', debounce(() => {
      annFilter.search = facAnnSearchInput.value.trim();
      renderAnnouncements(cachedAnnouncements);
    }, 180));
  }

  function resetAnnForm() {
    editingAnnId = null;
    facultyAnnForm.reset();
    clearFieldErrors(facultyAnnForm);
    if (facAnnEditBanner) facAnnEditBanner.classList.add('hidden');
    facAnnCancelEditBtn.classList.add('hidden');
    facAnnSubmitBtn.querySelector('.btn-label').textContent = 'Publish Announcement';
    updateAnnCharCounter();
  }
  facAnnCancelEditBtn.addEventListener('click', resetAnnForm);

  facultyAnnForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(facultyAnnForm);
    const payload = {
      title: facultyAnnForm.title.value.trim(),
      body: facultyAnnForm.body.value.trim(),
      audience: facultyAnnForm.audience.value,
      pinned: facultyAnnForm.pinned.checked,
    };

    const errors = {};
    if (payload.title.length < 3 || payload.title.length > 120) errors.title = 'Title must be between 3 and 120 characters';
    if (!payload.body || payload.body.length > 2000) errors.body = 'Body must be between 1 and 2000 characters';
    if (Object.keys(errors).length > 0) {
      showFieldErrors(facultyAnnForm, errors);
      triggerShake(facultyAnnForm);
      return;
    }

    const btnDefault = editingAnnId ? 'Save Update' : 'Publish Announcement';
    setButtonLoading(facAnnSubmitBtn, true, 'Saving...', btnDefault);
    try {
      await apiRequest(editingAnnId ? `/api/announcements/${editingAnnId}` : '/api/announcements', {
        method: editingAnnId ? 'PUT' : 'POST',
        body: payload,
      });
      showToast(editingAnnId ? 'Announcement updated.' : 'Announcement published.', 'success');
      resetAnnForm();
      await loadAnnouncements();
    } catch (err) {
      if (err.errors) showFieldErrors(facultyAnnForm, err.errors);
      triggerShake(facultyAnnForm);
      showToast(err.message || 'Could not save announcement.', 'error');
    } finally {
      setButtonLoading(facAnnSubmitBtn, false, 'Saving...', editingAnnId ? 'Save Update' : 'Publish Announcement');
    }
  });

  document.getElementById('confirmDelAnnBtn').addEventListener('click', async () => {
    if (!deletingAnnId) return;
    try {
      await apiRequest(`/api/announcements/${deletingAnnId}`, { method: 'DELETE' });
      deletingAnnId = null;
      confirmDelBackdrop.classList.add('hidden');
      delTrap.deactivate();
      showToast('Announcement deleted.', 'success');
      await loadAnnouncements();
    } catch (err) {
      showToast(err.message || 'Failed to delete announcement.', 'error');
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
      await apiRequest('/api/auth/change-password', {
        method: 'PUT',
        body: { currentPassword, newPassword, confirmPassword },
        skipAuthRedirect: true,
      });
      clearToken();
      window.location.href = '/login.html?passwordChanged=1';
    } catch (err) {
      if (err.errors) showFieldErrors(changePwModalForm, err.errors);
      triggerShake(changePwModalForm);
      showToast(err.message || 'Password update failed.', 'error');
    } finally {
      setButtonLoading(savePwBtn, false, 'Updating...', 'Update Password');
    }
  });

  filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    Object.assign(state, {
      search: searchInput.value.trim(),
      department: departmentInput.value.trim(),
      year: yearSelect.value,
      isActive: statusSelect.value,
      sort: sortSelect.value,
      page: 1,
    });
    syncQuickYearPills();
    syncSortHeaders();
    loadStudents();
  });

  const debouncedSearch = debounce(() => {
    state.search = searchInput.value.trim();
    state.department = departmentInput.value.trim();
    state.page = 1;
    loadStudents();
  }, 250);
  searchInput.addEventListener('input', debouncedSearch);
  departmentInput.addEventListener('input', debouncedSearch);

  yearSelect.addEventListener('change', () => {
    state.year = yearSelect.value;
    state.page = 1;
    syncQuickYearPills();
    loadStudents();
  });
  statusSelect.addEventListener('change', () => { state.isActive = statusSelect.value; state.page = 1; loadStudents(); });
  sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; state.page = 1; syncSortHeaders(); loadStudents(); });
  facLimitSelect.addEventListener('change', () => { state.limit = Number.parseInt(facLimitSelect.value, 10) || 10; state.page = 1; loadStudents(); });

  document.querySelectorAll('#facQuickYearBar .quick-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.year = btn.dataset.qyear || '';
      yearSelect.value = state.year;
      state.page = 1;
      syncQuickYearPills();
      loadStudents();
    });
  });

  resetFilterBtn.addEventListener('click', resetAllFilters);

  bindRefreshButton(heroRefreshBtn, async () => {
    clearPhotoCache();
    await Promise.all([loadStudents(), loadAnnouncements()]);
    showToast('Directory refreshed.', 'success');
  });

  prevPageBtn.addEventListener('click', () => { if (state.page > 1) { state.page -= 1; loadStudents(); } });
  nextPageBtn.addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    if (state.page < totalPages) { state.page += 1; loadStudents(); }
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (!detailDrawerBackdrop.classList.contains('hidden') && facPhotoLightboxBackdrop.classList.contains('hidden') && !typing) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepDrawer(-1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepDrawer(1); return; }
    }

    if (typing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.backdrop:not(.hidden)')) return;
    if (e.key === '/') {
      e.preventDefault();
      const target = currentTab === 'announcements' && facAnnSearchInput ? facAnnSearchInput : searchInput;
      if (target) {
        const blockSlash = (ev) => { if (ev.data === '/') ev.preventDefault(); };
        target.addEventListener('beforeinput', blockSlash, { once: true });
        setTimeout(() => target.removeEventListener('beforeinput', blockSlash), 40);
        target.focus();
      }
    }
  });

  initCommandPalette({
    role: 'faculty',
    staticActions: [
      { icon: 'users', label: 'Go to Student Directory', hint: 'Directory', run: () => switchTab('directory') },
      { icon: 'message-circle', label: 'Go to Mentorship & Inquiries', hint: 'Mentor', run: () => switchTab('mentorship') },
      { icon: 'layers', label: 'Toggle Table / Card View', hint: 'Layout', run: () => setViewMode(viewMode === 'table' ? 'cards' : 'table') },
      { icon: 'megaphone', label: 'Go to Announcements', hint: 'Compose', run: () => switchTab('announcements') },
      { icon: 'user', label: 'Go to My Profile', hint: 'Account', run: () => switchTab('profile') },
      { icon: 'refresh', label: 'Refresh Directory', hint: 'Sync', run: async () => { clearPhotoCache(); await Promise.all([loadStudents(), loadAnnouncements()]); } },
      { icon: 'key', label: 'Change password', hint: 'Security', run: () => { pwModalBackdrop.classList.remove('hidden'); pwTrap.activate(); } },
      { icon: 'sun', label: 'Toggle dark mode', hint: 'Theme', run: () => toggleTheme() },
      { icon: 'logout', label: 'Log out', hint: 'Session', run: () => performLogout() },
    ],
    onStudentSelect: (s) => openStudentDrawer(s.id || s._id),
  });

  try {
    const authData = await requireAuthAndRole('faculty');
    if (!authData) return;

    hydrateFacultyIdentity(authData.user);
    shuffleTiles('#facultyContent .tile', '#profilePanel .detail-icon');

    loadingSkeleton.classList.add('hidden');
    facultyContent.classList.remove('hidden');

    const initialTab = window.location.hash.replace(/^#/, '');
    if (initialTab === 'mentorship' || initialTab === 'announcements' || initialTab === 'profile') switchTab(initialTab, false);

    syncQuickYearPills();
    syncSortHeaders();
    await Promise.all([
      loadFacultyPortrait(),
      facCoverCtrl.applyCover(authData.user?.coverImageId || null),
      loadStudents(),
      loadAnnouncements(),
      loadFacultyMentorship(),
    ]);
  } catch (err) {
    loadingSkeleton.textContent = err.message || 'Failed to load faculty portal.';
  }
});
