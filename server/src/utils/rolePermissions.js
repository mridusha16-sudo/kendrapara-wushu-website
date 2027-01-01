const collectionPermissions = [
  'sponsors',
  'dojos',
  'events',
  'teachers',
  'news',
  'announcements',
  'updates',
  'medals',
  'testimonials',
  'albums',
  'subalbums',
  'photos',
  'videos',
  'faqs',
  'enquirytypes',
]

const singleSectionPermissions = [
  'hero',
  'about',
  'disciplines',
  'training',
  'contact',
  'footer',
  'privacy',
  'terms',
]

export const associationAdminPermissions = [
  'navbar.view',
  ...collectionPermissions.flatMap((section) =>
    ['view', 'create', 'edit', 'hide', 'delete'].map(
      (action) => `${section}.${action}`,
    ),
  ),
  ...singleSectionPermissions.flatMap((section) => [
    `${section}.view`,
    `${section}.edit`,
  ]),
  'messages.view',
  'messages.delete',
]

export const platformAdminPermissions = [
  ...associationAdminPermissions,
  'platform.settings',
  'users.manage',
  'roles.manage',
  'account.manage',
  'platform.admin.mfa',
  'audit.view',
]

export const delegatedRolePermissions = {
  'Media Volunteer': [
    ...['albums', 'subalbums', 'photos', 'videos'].flatMap((section) =>
      ['view', 'create', 'edit', 'hide'].map(
        (action) => `${section}.${action}`,
      ),
    ),
  ],
  Coach: [
    'events.view',
    'events.create',
    'events.edit',
    'medals.view',
    'medals.create',
    'medals.edit',
  ],
  'Office Helper': [
    'messages.view',
    'news.view',
    'news.create',
    'news.edit',
    'faqs.view',
    'faqs.create',
    'faqs.edit',
  ],
}
