(function (global) {
  // Single source of truth for SIMS client storage keys
  global.SIMS_STORAGE_KEYS = Object.freeze({
    TOKEN: 'sims_token',
    THEME: 'sims_theme',
    LAST_SEEN_ANNOUNCEMENTS: 'sims_last_seen_announcements',
    ADMIN_SIDEBAR_COLLAPSED: 'sims_admin_sidebar_collapsed',
    ADMIN_DENSITY: 'sims_admin_density',
    FACULTY_VIEW_MODE: 'sims_faculty_view_mode',
  });
})(window);
