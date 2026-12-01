// Route table: path pattern, custom element for the page, and highlighted nav item.
export const routes = [
    { path: '/admin', page: 'reg-overview-page', nav: 'overview' },
    { path: '/admin/submissions', page: 'reg-submissions-page', nav: 'submissions' },
    { path: '/admin/submissions/:id', page: 'reg-submission-page', nav: 'submissions' },
    { path: '/admin/publishers', page: 'reg-publishers-page', nav: 'publishers' },
    { path: '/admin/publishers/:id', page: 'reg-publisher-page', nav: 'publishers' },
    { path: '/admin/extensions', page: 'reg-extensions-page', nav: 'extensions' },
    { path: '/admin/extensions/:id', page: 'reg-extension-page', nav: 'extensions' },
    { path: '/admin/access-requests', page: 'reg-access-requests-page', nav: 'access-requests' },
    { path: '/admin/audit', page: 'reg-audit-page', nav: 'audit' },
    { path: '/admin/search', page: 'reg-search-page', nav: '' }
];

export const notFoundRoute = { path: '', page: 'reg-not-found-page', nav: '' };
