const segment = encodeURIComponent;

function withQuery(path, query) {
    const search = new URLSearchParams(query ?? {}).toString();
    return search ? `${path}?${search}` : path;
}

export const paths = {
    overview: () => '/admin',
    submissions: query => withQuery('/admin/submissions', query),
    submission: id => `/admin/submissions/${segment(id)}`,
    publishers: query => withQuery('/admin/publishers', query),
    publisher: (id, query) => withQuery(`/admin/publishers/${segment(id)}`, query),
    extensions: query => withQuery('/admin/extensions', query),
    extension: id => `/admin/extensions/${segment(id)}`,
    accessRequests: () => '/admin/access-requests',
    audit: query => withQuery('/admin/audit', query),
    search: q => withQuery('/admin/search', { q }),
    package: submissionId => `/v1/packages/${segment(submissionId)}`
};
