import { html } from '../shared/html.js';
import { paths } from '../shared/paths.js';
import { bytes, date, relativeTime } from '../shared/format.js';
import { extensionTypes } from '../shared/states.js';
import { extensionLink, publisherLink } from './links.js';

const muted = text => html`<span class="muted">${text}</span>`;

function previousVersion(submission) {
    if (!submission.latestRelease) return html`<small>first release</small>`;
    if (submission.latestRelease === submission.version) return '';
    return html`<small>latest ${submission.latestRelease}</small>`;
}

const submissionExtension = {
    label: 'Extension',
    render: submission => html`<a href=${paths.submission(submission.id)}><strong>${submission.extensionId}</strong></a>
        <small>${submission.type}${submission.latestRelease ? '' : html` · <span class="tag">new</span>`}</small>`
};
const submissionVersion = {
    label: 'Version',
    render: submission => html`<code>${submission.version}</code>${previousVersion(submission)}`
};
const submissionPublisher = {
    label: 'Publisher',
    render: submission => publisherLink(submission.publisherId, submission.publisherName)
};
const submissionState = {
    label: 'State',
    render: submission => html`<reg-state state=${submission.state}></reg-state>`
};
const submissionHash = {
    label: 'SHA-256',
    render: submission => html`<reg-hash value=${submission.verifiedHash ?? submission.expectedHash}></reg-hash>`
};
const submissionSize = { label: 'Size', className: 'num', render: submission => bytes(submission.size) };
const submissionCreated = { label: 'Submitted', render: submission => relativeTime(submission.created) };
const submissionOpen = {
    label: '',
    className: 'row-actions',
    render: submission => html`<sl-button size="small" variant="text" href=${paths.submission(submission.id)}>
        ${submission.state === 'pending_review' ? 'Review' : 'Details'}<sl-icon slot="suffix" name="chevron-right"></sl-icon></sl-button>`
};

export function submissionColumns({ showPublisher = true } = {}) {
    return [
        submissionExtension,
        submissionVersion,
        ...(showPublisher ? [submissionPublisher] : []),
        submissionState,
        submissionHash,
        submissionSize,
        submissionCreated,
        submissionOpen
    ];
}

export const submissionRowData = submission => ({
    id: submission.id,
    state: submission.state,
    type: submission.type,
    publisher: submission.publisherId,
    search: [submission.id, submission.verifiedHash, submission.expectedHash, submission.notes].join(' ')
});

export const isApprovable = submission => submission.state === 'pending_review';
export const submissionLabel = submission => `${submission.extensionId} ${submission.version}`;

const extensionIcon = {
    label: '',
    render: extension => html`<sl-icon name=${extensionTypes[extension.type].icon} label=${extension.type}></sl-icon>`
};
const extensionName = {
    label: 'Extension',
    render: extension => html`${extensionLink(extension.id)}${extension.retired ? html` <reg-state state="retired"></reg-state>` : ''}${extension.name ? html`<small>${extension.name}</small>` : ''}`
};
const extensionType = { label: 'Type', render: extension => extension.type };
const extensionGame = { label: 'Game', render: extension => extension.gameId ?? muted('—') };
const extensionPublisher = {
    label: 'Publisher',
    render: extension => publisherLink(extension.publisherId, extension.publisherName)
};
const extensionLatest = {
    label: 'Latest',
    render: extension => extension.latestRelease
        ? html`<code>${extension.latestRelease.version}</code> <reg-state state=${extension.latestRelease.state}></reg-state>`
        : muted('—')
};
const extensionVersions = { label: 'Versions', className: 'num', render: extension => extension.versionCount };
const extensionPending = {
    label: 'Pending',
    className: 'num',
    render: extension => extension.pendingCount
        ? html`<sl-badge variant="warning" pill>${extension.pendingCount}</sl-badge>`
        : muted('—')
};
const extensionUpdated = { label: 'Updated', render: extension => relativeTime(extension.updated) };

export function extensionColumns({ showPublisher = true } = {}) {
    return [
        extensionIcon,
        extensionName,
        extensionType,
        extensionGame,
        ...(showPublisher ? [extensionPublisher] : []),
        extensionLatest,
        extensionVersions,
        extensionPending,
        extensionUpdated
    ];
}

export const extensionRowData = extension => ({
    type: extension.type,
    game: extension.gameId,
    publisher: extension.publisherId,
    search: extension.description
});

export const publisherColumns = [
    {
        label: 'Publisher',
        render: publisher => html`${publisherLink(publisher.id, publisher.displayName)}
            <small>${publisher.email ?? 'no email'}</small>`
    },
    { label: 'State', render: publisher => html`<reg-state state=${publisher.state}></reg-state>` },
    { label: 'Extensions', className: 'num', render: publisher => publisher.extensionCount },
    { label: 'Releases', className: 'num', render: publisher => publisher.releaseCount },
    {
        label: 'Pending',
        className: 'num',
        render: publisher => publisher.pendingCount
            ? html`<sl-badge variant="warning" pill>${publisher.pendingCount}</sl-badge>`
            : muted('—')
    },
    { label: 'Joined', render: publisher => date(publisher.created) }
];

export const publisherRowData = publisher => ({ state: publisher.state, search: publisher.id });
