import * as publisherKeys from '../database/publisherKeys.js';
import * as publishers from '../database/publishers.js';
import { fromMillis, timestamp } from './format.js';

export function publisherView(row) {
    return {
        id: row.id,
        displayName: row.display_name,
        email: row.email,
        state: row.state,
        created: timestamp(row.created),
        extensionCount: row.extension_count,
        releaseCount: row.release_count,
        pendingCount: row.pending_count
    };
}

export function keyView(row) {
    return {
        fingerprint: row.fingerprint,
        label: row.label,
        created: timestamp(row.created),
        revoked: fromMillis(row.revoked)
    };
}

export function listPublishers() {
    return publishers.listWithCounts().map(publisherView);
}

export function findPublisher(id) {
    const row = publishers.findWithCounts(id);
    return row ? publisherView(row) : null;
}

export function listKeys(publisherId) {
    return publisherKeys.listForPublisher(publisherId).map(keyView);
}
