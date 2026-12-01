import { readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONTENT_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml'
};

const CONTENT_SECURITY_POLICY = [
    `default-src 'none'`,
    `script-src 'self'`,
    // Shoelace positions popups and animations through inline styles.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data:`,
    // Shoelace fetches its built-in system icons from data: URLs.
    `connect-src 'self' data:`,
    `base-uri 'none'`,
    `frame-ancestors 'none'`,
    `form-action 'self'`
].join('; ');

const uiRoot = fileURLToPath(new URL('./admin-ui/', import.meta.url));
const shoelaceRoot = join(
    dirname(fileURLToPath(import.meta.resolve('@shoelace-style/shoelace'))),
    '..',
    'cdn'
);

// Lists servable files once, so requests only ever match known paths.
function indexFiles(root) {
    const files = new Map();
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
        const type = CONTENT_TYPES[extname(entry.name)];
        if (!entry.isFile() || !type) continue;
        const path = join(entry.parentPath, entry.name);
        files.set(relative(root, path).split(sep).join('/'), { path, type });
    }
    return files;
}

function assetHandler(prefix, files, cacheControl) {
    return context => {
        const name = new URL(context.req.url).pathname.slice(prefix.length);
        const file = files.get(name);
        if (!file) return context.notFound();
        context.header('Cache-Control', cacheControl);
        return context.body(readFileSync(file.path), 200, { 'Content-Type': file.type });
    };
}

function showApplication(context) {
    context.header('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    return context.html(readFileSync(join(uiRoot, 'index.html'), 'utf8'));
}

export function registerAdminAssetRoutes(app) {
    const uiFiles = indexFiles(uiRoot);
    const shoelaceFiles = indexFiles(shoelaceRoot);
    app.get('/admin/ui/*', assetHandler('/admin/ui/', uiFiles, 'no-cache'));
    app.get('/admin/vendor/shoelace/*',
        assetHandler('/admin/vendor/shoelace/', shoelaceFiles, 'private, max-age=86400'));
    // Client-side routes share one document.
    app.get('/admin', showApplication);
    app.get('/admin/*', showApplication);
}
