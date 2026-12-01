import { session } from './session.js';

export class ApiError extends Error {
    constructor(status, { code = 'unknown', message = 'Request failed' } = {}) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

const segment = encodeURIComponent;

async function readError(response) {
    try {
        return (await response.json()).error;
    } catch {
        return { message: `Request failed with status ${response.status}` };
    }
}

async function request(path, { body, token = session.token, as = 'json' } = {}) {
    const options = {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Authorization: `Bearer ${token}` }
    };
    if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    const response = await fetch(`/v1/admin/${path}`, options);
    if (response.status === 401 && token === session.token) session.end();
    if (!response.ok) throw new ApiError(response.status, await readError(response));
    return response[as]();
}

export const api = {
    identify: token => request('session', { token }),
    summary: () => request('summary'),
    submissions: () => request('submissions'),
    submission: id => request(`submissions/${segment(id)}`),
    publishers: () => request('publishers'),
    publisher: id => request(`publishers/${segment(id)}`),
    extensions: () => request('extensions'),
    extension: id => request(`extensions/${segment(id)}`),
    accessRequests: () => request('access-requests'),
    audit: () => request('audit'),

    downloadArtifact: id => request(`submissions/${segment(id)}/artifact`, { as: 'blob' }),
    approveSubmission: (id, { reviewedHash, notes = '' }) =>
        request(`submissions/${segment(id)}/approve`, { body: { reviewedHash, notes } }),
    rejectSubmission: (id, { notes }) =>
        request(`submissions/${segment(id)}/reject`, { body: { notes } }),
    approveAccessRequest: (id, { notes = '' } = {}) =>
        request(`access-requests/${segment(id)}/approve`, { body: { notes } }),
    rejectAccessRequest: (id, { notes }) =>
        request(`access-requests/${segment(id)}/reject`, { body: { notes } }),
    setPublisherState: (id, state) =>
        request(`publishers/${segment(id)}`, { body: { state } }),
    registerRecoveryKey: (id, { publicKey, notes }) =>
        request(`publishers/${segment(id)}/keys`, { body: { publicKey, notes } }),
    revokeKey: fingerprint => request(`keys/${segment(fingerprint)}/revoke`, { body: {} }),
    retireExtension: (id, { replacedBy, notes }) =>
        request(`extensions/${segment(id)}/retire`, { body: { replacedBy, notes } }),
    restoreExtension: (id, { notes }) =>
        request(`extensions/${segment(id)}/restore`, { body: { notes } }),
    setVersionState: (extensionId, version, { state, notes }) =>
        request(`versions/${segment(extensionId)}/${segment(version)}`, {
            body: { state, notes }
        })
};
