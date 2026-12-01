const SQLITE_TIMESTAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

// SQLite CURRENT_TIMESTAMP values are UTC without a zone designator.
export function timestamp(value) {
    if (!value) return null;
    if (!SQLITE_TIMESTAMP.test(value)) return value;
    return `${value.replace(' ', 'T')}Z`;
}

export function fromMillis(value) {
    return value === null || value === undefined ? null : new Date(value).toISOString();
}

export function parseJSON(text) {
    return text ? JSON.parse(text) : null;
}
