import semver from 'semver';
import * as extensionVersions from '../database/extensionVersions.js';

// Maps each extension id to its highest released version by semver precedence.
export function latestReleases() {
    const latest = new Map();
    for (const row of extensionVersions.listVersionNumbers()) {
        const current = latest.get(row.extension_id);
        if (current && semver.gte(current.version, row.version)) continue;
        latest.set(row.extension_id, { version: row.version, state: row.state });
    }
    return latest;
}

export function bySemverDescending(a, b) {
    return semver.rcompare(a.version, b.version);
}
