import * as accessRequests from '../database/accessRequests.js';
import { timestamp } from './format.js';

export function accessRequestView(row) {
    return {
        id: row.id,
        fingerprint: row.fingerprint,
        displayName: row.display_name,
        email: row.email,
        description: row.description,
        state: row.state,
        publisherId: row.publisher_id,
        notes: row.notes,
        created: timestamp(row.created)
    };
}

export function listAccessRequests() {
    return accessRequests.listForAdmin().map(accessRequestView);
}
