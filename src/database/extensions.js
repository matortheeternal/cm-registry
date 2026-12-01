import { getDatabase } from './connection.js';

export function findPublic(id) {
    return getDatabase().get(
        `SELECT e.* FROM extensions e
            WHERE id = ? AND EXISTS (
                SELECT 1 FROM extension_versions v
                WHERE v.extension_id = e.id
            )`,
        id
    );
}

export function searchPublished({ type, query, limit, offset }) {
    return getDatabase().all(
        `SELECT e.*, (
                SELECT MAX(v.published) FROM extension_versions v
                WHERE v.extension_id = e.id AND v.state = 'published'
            ) AS updated, (
                SELECT MIN(v.published) FROM extension_versions v
                WHERE v.extension_id = e.id
            ) AS first_published
            FROM extensions e
            WHERE (? = '' OR type = ?)
                AND e.retired IS NULL
                AND (instr(lower(e.id), lower(?)) > 0
                    OR instr(lower(e.metadata), lower(?)) > 0)
                AND EXISTS (
                    SELECT 1 FROM extension_versions v
                    WHERE v.extension_id = e.id AND v.state = 'published'
                )
            ORDER BY e.id
            LIMIT ? OFFSET ?`,
        type,
        type,
        query,
        query,
        limit,
        offset
    );
}

// Empty filters match every extension.
export function listForAdmin({ publisherId = '', id = '' } = {}) {
    return getDatabase().all(
        `SELECT e.*, p.display_name publisher_name, (
                SELECT count(*) FROM extension_versions v WHERE v.extension_id = e.id
            ) version_count, (
                SELECT MAX(v.published) FROM extension_versions v WHERE v.extension_id = e.id
            ) updated, (
                SELECT MIN(v.published) FROM extension_versions v WHERE v.extension_id = e.id
            ) first_published, (
                SELECT count(*) FROM submissions s
                WHERE s.extension_id = e.id AND s.state = 'pending_review'
            ) pending_count
            FROM extensions e
            JOIN publishers p ON p.id = e.publisher_id
            WHERE (? = '' OR e.publisher_id = ?) AND (? = '' OR e.id = ?)
            ORDER BY e.id
            LIMIT 1000`,
        publisherId,
        publisherId,
        id,
        id
    );
}

export function count() {
    return getDatabase().get('SELECT count(*) count FROM extensions').count;
}

export function createIfAbsent({ id, publisherId, type, metadata }) {
    return getDatabase().run(
        `INSERT INTO extensions (id, publisher_id, type, metadata)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (id) DO NOTHING`,
        id,
        publisherId,
        type,
        metadata
    );
}

export function updateMetadata({ metadata, id }) {
    return getDatabase().run('UPDATE extensions SET metadata=? WHERE id=?', metadata, id);
}

export function retire({ id, retired, replacedBy, notes }) {
    return getDatabase().run(
        `UPDATE extensions
            SET retired = ?, replaced_by = ?, retirement_notes = ?
            WHERE id = ?`,
        retired,
        replacedBy,
        notes,
        id
    );
}

export function restore(id) {
    return getDatabase().run(
        `UPDATE extensions
            SET retired = NULL, replaced_by = NULL, retirement_notes = NULL
            WHERE id = ?`,
        id
    );
}

export function findById(id) {
    return getDatabase().get('SELECT * FROM extensions WHERE id=?', id);
}
