import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    archive,
    finalize,
    fixture,
    keypair,
    submission
} from './helpers.js';
import { sha256 } from '../src/storage.js';

async function pendingSubmission(f, key, id, version) {
    const slot = await submission(f, key, archive(id, version, 'template'), id, version, 'template');
    assert.equal((await finalize(f, key, slot)).status, 200);
    return slot;
}

async function json(response) {
    const body = await response.json();
    assert.equal(response.status, 200, JSON.stringify(body));
    return body;
}

test('admin views describe the review queue, publishers, extensions and audit trail', async t => {
    const f = fixture(t);
    const key = await keypair();
    const { publisherId } = await f.approve(key);
    const released = await pendingSubmission(f, key, 'frame', '1.0.0');
    await json(await f.admin(`submissions/${released.details.id}/approve`, {
        reviewedHash: sha256(released.bytes)
    }));
    const pending = await pendingSubmission(f, key, 'frame', '1.1.0');

    const summary = await json(await f.admin('summary'));
    assert.equal(summary.pendingSubmissions, 1);
    assert.equal(summary.extensions, 1);
    assert.equal(summary.publishers, 1);
    assert.deepEqual(summary.reviewQueue, [{
        publisherId, publisherName: 'Example author', submissions: ['frame 1.1.0']
    }]);

    const { submissions } = await json(await f.admin('submissions'));
    const listed = submissions.find(row => row.id === pending.details.id);
    assert.equal(listed.state, 'pending_review');
    assert.equal(listed.verifiedHash, sha256(pending.bytes));
    assert.equal(listed.latestRelease, '1.0.0');
    assert.match(listed.created, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

    const detail = await json(await f.admin(`submissions/${pending.details.id}`));
    assert.equal(detail.submission.metadata.version, '1.1.0');
    assert.equal(detail.publisher.pendingCount, 1);
    assert.equal(detail.extension.latestRelease.version, '1.0.0');
    assert.ok(detail.activity.some(event => event.action === 'submission.finalize'));

    const publisher = await json(await f.admin(`publishers/${publisherId}`));
    assert.equal(publisher.publisher.releaseCount, 1);
    assert.equal(publisher.keys.length, 1);
    assert.equal(publisher.extensions[0].id, 'frame');
    assert.equal(publisher.submissions.length, 2);

    const extension = await json(await f.admin('extensions/frame'));
    assert.deepEqual(extension.versions.map(version => version.version), ['1.0.0']);
    assert.equal(extension.extension.pendingCount, 1);
    assert.equal(extension.extension.name, 'Example');

    const { events } = await json(await f.admin('audit'));
    const approval = events.find(event => event.action === 'submission.approve');
    assert.deepEqual(approval.target, {
        kind: 'submission', id: released.details.id, label: 'frame 1.0.0'
    });
    const access = events.find(event => event.action === 'access.approve');
    assert.equal(access.target.kind, 'access-request');

    const { accessRequests } = await json(await f.admin('access-requests'));
    assert.equal(accessRequests[0].state, 'approved');
    assert.equal(accessRequests[0].publicKey, undefined);

    assert.equal((await f.admin('submissions/missing')).status, 404);
    assert.equal((await f.admin('publishers/missing')).status, 404);
    assert.equal((await f.admin('extensions/missing')).status, 404);
});

test('several submissions can be approved against their verified hashes', async t => {
    const f = fixture(t);
    const key = await keypair();
    await f.approve(key);
    for (const id of ['first', 'second', 'third'])
        await pendingSubmission(f, key, id, '1.0.0');
    const { submissions } = await json(await f.admin('submissions'));
    for (const row of submissions)
        await json(await f.admin(`submissions/${row.id}/approve`, { reviewedHash: row.verifiedHash }));
    const { extensions } = await json(await f.admin('extensions'));
    assert.deepEqual(extensions.map(row => row.id), ['first', 'second', 'third']);
});

test('admin session reports the configured identity and requires the token', async t => {
    const f = fixture(t);
    assert.equal((await f.fetch('/v1/admin/session')).status, 401);
    assert.deepEqual(await json(await f.admin('session')), {
        adminId: 'local-admin', publisherId: null
    });
});

test('admin application shell, scripts and vendored Shoelace are served locally', async t => {
    const f = fixture(t);
    for (const path of ['/admin', '/admin/submissions/some-id', '/admin/extensions/a%2Fb']) {
        const page = await f.fetch(path);
        assert.equal(page.status, 200);
        assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
        assert.match(await page.text(), /<reg-app>/);
    }
    const script = await f.fetch('/admin/ui/main.js');
    assert.equal(script.status, 200);
    assert.match(script.headers.get('content-type'), /^text\/javascript/);
    const loader = await f.fetch('/admin/vendor/shoelace/shoelace-autoloader.js');
    assert.equal(loader.status, 200);
    const icon = await f.fetch('/admin/vendor/shoelace/assets/icons/inbox.svg');
    assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
    for (const path of [
        '/admin/ui/missing.js',
        '/admin/ui/..%2fadminAssets.js',
        '/admin/vendor/shoelace/package.json',
        '/admin/ui/index.html'
    ])
        assert.equal((await f.fetch(path)).status, 404, path);
    // URL normalization turns dot segments into a client route, never a source file.
    for (const path of ['/admin/ui/../adminAssets.js', '/admin/ui/%2e%2e/adminAssets.js'])
        assert.match(await (await f.fetch(path)).text(), /<reg-app>/, path);
});
