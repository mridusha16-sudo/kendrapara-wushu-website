import { menuItemIcons } from './menuIcons.jsx'

export const menuGroups = [
  {
    label: 'Overview',
    items: ['dashboard'],
  },
  {
    label: 'Website Content',
    items: [
      'single:hero',
      'single:about',
      'single:disciplines',
      'single:training',
      'news',
      'announcements',
      'events',
      'updates',
    ],
  },
  {
    label: 'Association Management',
    items: ['dojos', 'teachers', 'medals', 'sponsors'],
  },
  {
    label: 'Media Library',
    items: ['albums', 'subalbums', 'photos', 'videos'],
  },
  {
    label: 'Engagement',
    items: [
      'testimonials',
      'faqs',
      'single:contact',
      'enquirytypes',
      'messages',
    ],
  },
  {
    label: 'Administration',
    items: [
      'users',
      'roles',
      'settings',
      'audit',
      'single:navbar',
      'single:footer',
      'single:privacy',
      'single:terms',
    ],
  },
]

export const menuItemConfig = {
  dashboard: { label: 'Dashboard', icon: 'grid', permission: null },
  'single:hero': { label: 'Homepage', icon: 'home', permission: 'hero.view' },
  'single:about': { label: 'About Us', icon: 'info', permission: 'about.view' },
  'single:disciplines': {
    label: 'Disciplines',
    icon: 'award',
    permission: 'disciplines.view',
  },
  'single:training': {
    label: 'Training',
    icon: 'activity',
    permission: 'training.view',
  },
  'single:contact': {
    label: 'Contact & Map',
    icon: 'mail',
    permission: 'contact.view',
  },
  'single:navbar': {
    label: 'Navbar Labels',
    icon: 'sliders',
    permission: 'navbar.view',
  },
  'single:footer': {
    label: 'Footer',
    icon: 'file-text',
    permission: 'footer.view',
  },
  enquirytypes: {
    label: 'Enquiry Types',
    icon: 'help-circle',
    permission: 'enquirytypes.view',
  },
  audit: {
    label: 'Audit Logs',
    icon: 'shield',
    permission: 'audit.view',
  },
  news: { label: 'News', icon: 'newspaper', permission: 'news.view' },
  announcements: {
    label: 'Announcements',
    icon: 'megaphone',
    permission: 'announcements.view',
  },
  events: { label: 'Events', icon: 'calendar', permission: 'events.view' },
  updates: {
    label: 'Live Updates',
    icon: 'activity',
    permission: 'updates.view',
  },
  dojos: { label: 'Dojos', icon: 'building', permission: 'dojos.view' },
  teachers: { label: 'Teachers', icon: 'user', permission: 'teachers.view' },
  medals: {
    label: 'Achievements & Medals',
    icon: 'award',
    permission: 'medals.view',
  },
  sponsors: {
    label: 'Sponsors & Partnerships',
    icon: 'handshake',
    permission: 'sponsors.view',
  },
  albums: { label: 'Albums', icon: 'folder', permission: 'albums.view' },
  subalbums: {
    label: 'Sub-albums',
    icon: 'layers',
    permission: 'subalbums.view',
  },
  photos: { label: 'Photographs', icon: 'image', permission: 'photos.view' },
  videos: { label: 'Videos', icon: 'video', permission: 'videos.view' },
  testimonials: {
    label: 'Testimonials',
    icon: 'quote',
    permission: 'testimonials.view',
  },
  faqs: { label: 'FAQs', icon: 'help-circle', permission: 'faqs.view' },
  messages: { label: 'Enquiries', icon: 'mail', permission: 'messages.view' },
  users: { label: 'Users & Roles', icon: 'users', permission: 'users.manage' },
  roles: { label: 'Roles', icon: 'user-cog', permission: 'roles.manage' },
  settings: {
    label: 'Website Settings',
    icon: 'sliders',
    permission: 'platform.settings',
  },
  'single:privacy': {
    label: 'Privacy Policy',
    icon: 'shield',
    permission: 'privacy.view',
  },
  'single:terms': {
    label: 'Terms & Conditions',
    icon: 'file-text',
    permission: 'terms.view',
  },
}

export function menuItemIcon(key) {
  const cfg = menuItemConfig[key]
  if (!cfg) return null
  return menuItemIcons[cfg.icon] || null
}
