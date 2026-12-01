import * as auditEvents from '../database/auditEvents.js';
import { parseJSON, timestamp } from './format.js';

// Release targets are `id@version`; extension targets are a bare id.
const RELEASE_ACTION = /^(release|extension)\./;

// Ordered by specificity; the first target kind that resolves owns the event.
const targetKinds = [
    {
        matches: row => row.submission_label !== null,
        view: row => ({ kind: 'submission', id: row.target, label: row.submission_label })
    },
    {
        matches: row => row.publisher_label !== null,
        view: row => ({ kind: 'publisher', id: row.target, label: row.publisher_label })
    },
    {
        matches: row => row.access_label !== null,
        view: row => ({ kind: 'access-request', id: row.target, label: row.access_label })
    },
    {
        matches: row => row.key_publisher_id !== null,
        view: row => ({ kind: 'key', id: row.key_publisher_id, label: row.target })
    },
    {
        matches: row => RELEASE_ACTION.test(row.action),
        view: row => ({ kind: 'release', id: row.target.split('@')[0], label: row.target })
    }
];

function targetView(row) {
    const kind = targetKinds.find(candidate => candidate.matches(row));
    return kind ? kind.view(row) : { kind: 'unknown', id: row.target, label: row.target };
}

export function auditView(row) {
    return {
        id: row.id,
        action: row.action,
        category: row.action.split('.')[0],
        actor: row.actor,
        actorName: row.actor_name,
        target: targetView(row),
        details: parseJSON(row.details),
        created: timestamp(row.created)
    };
}

export function listAudit(options) {
    return auditEvents.listLabeled(options).map(auditView);
}
