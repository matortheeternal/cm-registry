import { html } from '../shared/html.js';
import { paths } from '../shared/paths.js';
import { dateTime, relativeTime } from '../shared/format.js';
import { auditCategories } from '../shared/states.js';

// Where each audit target kind links to.
const targetLinks = {
    submission: target => paths.submission(target.id),
    publisher: target => paths.publisher(target.id),
    key: target => paths.publisher(target.id, { tab: 'keys' }),
    release: target => paths.extension(target.id),
    'access-request': () => paths.accessRequests()
};

export function auditTarget(target) {
    const link = targetLinks[target.kind];
    return link ? html`<a href=${link(target)}>${target.label}</a>` : html`<code>${target.label}</code>`;
}

export const auditIcon = event => auditCategories[event.category]?.icon ?? 'dot';

export const actorLabel = event => event.actorName ?? event.actor;

export function timelineItem(event) {
    return html`<li><sl-icon name=${auditIcon(event)}></sl-icon><span>
        <code>${event.action}</code> ${auditTarget(event.target)}
        <small>${actorLabel(event)} · ${relativeTime(event.created)}</small></span></li>`;
}

export function timeline(events, emptyMessage = 'No activity yet.') {
    if (!events.length) return html`<p class="muted">${emptyMessage}</p>`;
    return html`<ul class="timeline">${events.map(timelineItem)}</ul>`;
}

export const auditColumns = [
    { label: '', render: event => html`<sl-icon name=${auditIcon(event)}></sl-icon>` },
    { label: 'Action', render: event => html`<code>${event.action}</code>` },
    { label: 'Target', render: event => auditTarget(event.target) },
    { label: 'Actor', render: actorLabel },
    { label: 'When', render: event => dateTime(event.created) },
    {
        label: '',
        className: 'row-actions',
        render: event => html`<sl-icon-button name="braces" label="Show details"
            data-click-action="details" data-event-id=${event.id}></sl-icon-button>`
    }
];

export const auditRowData = event => ({
    category: event.category,
    search: [event.actor, event.target.id, JSON.stringify(event.details)].join(' ')
});
