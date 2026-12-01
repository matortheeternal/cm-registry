import { getDatabase } from './connection.js';

export function listRecent() {
    return getDatabase().all('SELECT * FROM audit_events ORDER BY id DESC LIMIT 200');
}

// Targets are submission ids, publisher ids, access request ids, key fingerprints
// or extension@version release names; joins resolve whichever applies.
export function listLabeled({ subject = '', limit = 500 } = {}) {
    return getDatabase().all(
        `SELECT a.*,
                s.extension_id || ' ' || s.version submission_label,
                tp.display_name publisher_label,
                r.display_name access_label,
                k.publisher_id key_publisher_id,
                COALESCE(ap.display_name, ar.display_name) actor_name
            FROM audit_events a
            LEFT JOIN submissions s ON s.id = a.target
            LEFT JOIN publishers tp ON tp.id = a.target
            LEFT JOIN access_requests r ON r.id = a.target
            LEFT JOIN publisher_keys k ON k.fingerprint = a.target
            LEFT JOIN publishers ap ON ap.id = a.actor
            LEFT JOIN access_requests ar ON ar.fingerprint = a.actor
            WHERE ? = '' OR a.actor = ? OR a.target = ? OR s.publisher_id = ?
                OR k.publisher_id = ?
            ORDER BY a.id DESC
            LIMIT ?`,
        subject,
        subject,
        subject,
        subject,
        subject,
        limit
    );
}

export function record(actor, action, target, details = {}) {
    return getDatabase().run(
        `INSERT INTO audit_events (actor, action, target, details)
            VALUES (?, ?, ?, ?)`,
        actor,
        action,
        target,
        JSON.stringify(details)
    );
}

export function createAuditor(actor) {
    return (action, target, details = {}) => record(actor, action, target, details);
}
