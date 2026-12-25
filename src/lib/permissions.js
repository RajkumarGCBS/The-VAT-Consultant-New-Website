// Sections of /superadmin. Admins open all of them; a staff user opens the
// sections in users.permissions, or DEFAULT_STAFF when that is empty.
const SECTIONS = {
  dashboard: 'Dashboard',
  leads: 'Customer data',
  whatsapp: 'WhatsApp',
  blog: 'Blog',
  products: 'Products & prices',
  settings: 'Site settings',
  website: 'Website settings',
  analytics: 'Visitors',
  calendar: 'Calendar',
  users: 'Users & permissions',
};
const KEYS = Object.keys(SECTIONS);
const ADMIN_ONLY = ['users'];
const DEFAULT_STAFF = KEYS.filter((k) => !ADMIN_ONLY.includes(k) && k !== 'settings' && k !== 'website');

function permissionsOf(user) {
  if (!user) return [];
  if (user.role === 'admin') return KEYS;
  if (user.role !== 'staff') return [];
  const own = Array.isArray(user.permissions) && user.permissions.length ? user.permissions : DEFAULT_STAFF;
  return own.filter((k) => KEYS.includes(k) && !ADMIN_ONLY.includes(k));
}

// Express middleware: the signed-in user must be allowed to open `section`.
function requireSection(section) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
    if (!permissionsOf(req.user).includes(section)) return res.status(403).json({ error: 'You do not have access to this section.' });
    next();
  };
}

module.exports = { SECTIONS, KEYS, ADMIN_ONLY, DEFAULT_STAFF, permissionsOf, requireSection };
