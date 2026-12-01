import { getDatabase } from './connection.js';

export function listRecent() {
    return getDatabase().all('SELECT * FROM publishers ORDER BY created DESC, rowid DESC LIMIT 500');
}

export function listWithCounts() {
    return getDatabase().all(
        `SELECT p.*, (
                SELECT count(*) FROM extensions e WHERE e.publisher_id = p.id
            ) extension_count, (
                SELECT count(*) FROM extension_versions v
                JOIN extensions e ON e.id = v.extension_id
                WHERE e.publisher_id = p.id
            ) release_count, (
                SELECT count(*) FROM submissions s
                WHERE s.publisher_id = p.id AND s.state = 'pending_review'
            ) pending_count
            FROM publishers p
            ORDER BY p.created DESC, p.rowid DESC
            LIMIT 1000`
    );
}

export function findWithCounts(id) {
    return listWithCounts().find(row => row.id === id);
}

export function count() {
    return getDatabase().get('SELECT count(*) count FROM publishers').count;
}

export function create({ id, displayName, email }) {
    return getDatabase().run(
        'INSERT INTO publishers(id,display_name,email) VALUES(?,?,?)',
        id,
        displayName,
        email
    );
}

export function setState({ state, id }) {
    return getDatabase().run('UPDATE publishers SET state=? WHERE id=?', state, id);
}

export function exists(id) {
    return Boolean(getDatabase().get('SELECT 1 FROM publishers WHERE id=?', id));
}

export function findState(id) {
    return getDatabase().get('SELECT state FROM publishers WHERE id=?', id);
}
