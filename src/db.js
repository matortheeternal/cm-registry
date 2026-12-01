import {
    setDefaultDatabase,
    clearDefaultDatabase,
    withDatabase
} from './database/connection.js';
import * as auditEvents from './database/auditEvents.js';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, chmodSync } from 'node:fs';

const migrations = new URL('../migrations/', import.meta.url);

export class Database {
    constructor(filename = ':memory:') {
        this.raw = new DatabaseSync(filename);
        if (filename !== ':memory:') chmodSync(filename, 0o600);
        this.raw.exec(
            'PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;'
        );
        this.migrate();
    }

    // 001 is idempotent and always runs; later files apply once, tracked by user_version.
    migrate() {
        this.raw.exec(readFileSync(new URL('001-initial.sql', migrations), 'utf8'));
        const applied = this.get('PRAGMA user_version').user_version;
        const pending = readdirSync(migrations)
            .map(name => ({ name, number: Number.parseInt(name, 10) }))
            .filter(file => /^\d{3}-.+\.sql$/.test(file.name) && file.number > 1)
            .filter(file => file.number > applied)
            .sort((a, b) => a.number - b.number);
        for (const file of pending) {
            this.raw.exec('BEGIN IMMEDIATE');
            try {
                this.raw.exec(readFileSync(new URL(file.name, migrations), 'utf8'));
                this.raw.exec(`PRAGMA user_version = ${file.number}`);
                this.raw.exec('COMMIT');
            } catch (error) {
                this.raw.exec('ROLLBACK');
                throw error;
            }
        }
    }

    get(sql, ...params) {
        return this.raw.prepare(sql).get(...params);
    }

    all(sql, ...params) {
        return this.raw.prepare(sql).all(...params);
    }

    run(sql, ...params) {
        return this.raw.prepare(sql).run(...params);
    }

    transaction(fn) {
        this.raw.exec('BEGIN IMMEDIATE');
        try {
            const result = withDatabase(this, fn);
            this.raw.exec('COMMIT');
            return result;
        } catch (error) {
            this.raw.exec('ROLLBACK');
            throw error;
        }
    }

    audit(actor, action, target, details = {}) {
        return withDatabase(this, () =>
            auditEvents.record(actor, action, target, details)
        );
    }

    backup(filename) {
        return this.run('VACUUM INTO ?', filename);
    }

    close() {
        this.raw.close();
        clearDefaultDatabase(this);
    }
}

export function initializeDatabase(filename) {
    const database = new Database(filename);
    try {
        setDefaultDatabase(database);
        return database;
    } catch (error) {
        database.close();
        throw error;
    }
}
