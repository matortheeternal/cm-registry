import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, keypair, archive, submission, finalize } from './helpers.js';
import { sha256 } from '../src/storage.js';

async function release(f, key, id, version = '1.0.0') {
    const slot = await submission(f, key, archive(id, version), id, version);
    assert.equal(slot.response.status, 201, JSON.stringify(slot.details));
    assert.equal((await finalize(f, key, slot)).status, 200);
    const r = await f.admin('submissions/' + slot.details.id + '/approve', {
        reviewedHash: sha256(slot.bytes)
    });
    assert.equal(r.status, 200, JSON.stringify(await r.clone().json()));
    return slot;
}

const json = async response => (await response).json();

test('retiring hides an extension from search, flags it for consumers and blocks new releases', async t => {
    const f = fixture(t);
    const key = await keypair();
    await f.approve(key);
    const slot = await release(f, key, 'old-name');
    await release(f, key, 'new-name');

    let r = await f.admin('extensions/old-name/retire', {
        replacedBy: 'new-name',
        notes: 'Renamed'
    });
    assert.equal(r.status, 200);
    const { retired } = await r.json();
    assert.equal(typeof retired, 'number');

    const search = await json(f.fetch('/v1/extensions'));
    assert.deepEqual(search.extensions.map(e => e.id), ['new-name']);

    const expected = { retired, replacedBy: 'new-name', notes: 'Renamed' };
    assert.deepEqual((await json(f.fetch('/v1/extensions/old-name'))).retirement, expected);
    assert.deepEqual(
        (await json(f.fetch('/v1/extensions/old-name/versions'))).retirement,
        expected
    );
    const version = await json(f.fetch('/v1/extensions/old-name/versions/1.0.0'));
    assert.deepEqual(version.retirement, expected);
    assert.equal(version.state, 'published');
    assert.equal((await json(f.fetch('/v1/extensions/new-name'))).retirement, null);

    // Existing releases stay downloadable; only new ones are refused.
    assert.equal((await f.fetch('/v1/packages/' + slot.details.id)).status, 200);
    const blocked = await submission(f, key, archive('old-name', '2.0.0'), 'old-name', '2.0.0');
    assert.equal(blocked.response.status, 409);
    assert.equal(blocked.details.error.code, 'extension_retired');

    // Re-retiring updates details but keeps the original retirement time.
    r = await f.admin('extensions/old-name/retire', { notes: 'Gone' });
    assert.deepEqual(await r.json(), { retired, replacedBy: null, notes: 'Gone' });

    const admin = await json(f.admin('extensions/old-name'));
    assert.equal(admin.extension.retirementNotes, 'Gone');
    const audit = await json(f.admin('audit'));
    const retirements = audit.events.filter(e => e.action === 'extension.retire');
    assert.equal(retirements.length, 2);
    assert.equal(retirements[0].target.kind, 'release');
    assert.equal(retirements[0].target.id, 'old-name');

    r = await f.admin('extensions/old-name/restore', { notes: 'Back' });
    assert.equal(r.status, 200);
    assert.equal((await json(f.fetch('/v1/extensions/old-name'))).retirement, null);
    assert.deepEqual(
        (await json(f.fetch('/v1/extensions'))).extensions.map(e => e.id),
        ['new-name', 'old-name']
    );
    await release(f, key, 'old-name', '2.0.0');
    assert.equal(f.errors.length, 0);
});

test('pending submissions cannot be finalized or approved once the extension retires', async t => {
    const f = fixture(t);
    const key = await keypair();
    await f.approve(key);
    await release(f, key, 'demo');
    const unfinished = await submission(f, key, archive('demo', '2.0.0'), 'demo', '2.0.0');
    const pending = await submission(f, key, archive('demo', '3.0.0'), 'demo', '3.0.0');
    assert.equal((await finalize(f, key, pending)).status, 200);
    assert.equal((await f.admin('extensions/demo/retire', {})).status, 200);

    const r = await finalize(f, key, unfinished);
    assert.equal(r.status, 409);
    assert.equal((await r.json()).error.code, 'extension_retired');
    const approval = await f.admin('submissions/' + pending.details.id + '/approve', {
        reviewedHash: sha256(pending.bytes)
    });
    assert.equal(approval.status, 409);
    assert.equal((await approval.json()).error.code, 'extension_retired');
});

test('retirement validates the extension and its replacement', async t => {
    const f = fixture(t);
    const key = await keypair();
    await f.approve(key);
    await release(f, key, 'a');
    await release(f, key, 'b');
    const code = async response => (await (await response).json()).error.code;

    assert.equal((await f.admin('extensions/missing/retire', {})).status, 404);
    assert.equal(await code(f.admin('extensions/a/restore', {})), 'extension_not_retired');
    assert.equal(
        await code(f.admin('extensions/a/retire', { replacedBy: 'a' })),
        'invalid_replacement'
    );
    assert.equal(
        await code(f.admin('extensions/a/retire', { replacedBy: 'missing' })),
        'invalid_replacement'
    );
    assert.equal((await f.admin('extensions/b/retire', {})).status, 200);
    assert.equal(
        await code(f.admin('extensions/a/retire', { replacedBy: 'b' })),
        'invalid_replacement'
    );
    assert.equal((await f.admin('extensions/a/retire', { extra: true })).status, 400);
    assert.equal(
        (await f.fetch('/v1/admin/extensions/a/retire', { method: 'POST', body: {} })).status,
        401
    );
});
