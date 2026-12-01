import Component from './Component.js';
import { html, render } from '../shared/html.js';
import { api } from '../shared/api.js';
import { appearance } from '../shared/appearance.js';
import { paths } from '../shared/paths.js';
import { session } from '../shared/session.js';

function navigation(counts) {
    const items = [
        { section: 'Review' },
        { id: 'overview', href: paths.overview(), icon: 'speedometer2', label: 'Overview' },
        { id: 'submissions', href: paths.submissions(), icon: 'inbox', label: 'Submissions',
            badge: counts?.pendingSubmissions },
        { id: 'access-requests', href: paths.accessRequests(), icon: 'person-plus',
            label: 'Access requests', badge: counts?.pendingAccessRequests },
        { section: 'Registry' },
        { id: 'extensions', href: paths.extensions(), icon: 'puzzle', label: 'Extensions' },
        { id: 'publishers', href: paths.publishers(), icon: 'people', label: 'Publishers' },
        { section: 'System' },
        { id: 'audit', href: paths.audit(), icon: 'journal-text', label: 'Audit log' }
    ];
    if (session.publisherId)
        items.splice(4, 0, { id: 'own-publisher', href: paths.publisher(session.publisherId),
            icon: 'person-badge', label: 'My extensions' });
    return items;
}

// <reg-sidebar active="submissions"> renders app navigation with review counts.
export default class Sidebar extends Component {
    static observedAttributes = ['active'];
    counts = null;

    connectedCallback() {
        this.render();
        this.handleEvents('click', { theme: () => appearance.toggle(), 'sign-out': () => session.end() });
        this.on('keydown', event => this.search(event));
        this.on('records-changed', () => this.refreshCounts(), document);
        this.refreshCounts();
    }

    attributeChangedCallback() {
        if (this.isConnected) this.renderNavigation();
    }

    get nav() {
        return this.querySelector('nav');
    }

    get searchInput() {
        return this.querySelector('sl-input');
    }

    async refreshCounts() {
        try {
            this.counts = await api.summary();
            this.renderNavigation();
        } catch {
            // Counts are a convenience; navigation works without them.
        }
    }

    search(event) {
        if (event.key !== 'Enter' || !event.target.closest('sl-input')) return;
        const q = this.searchInput.value.trim();
        if (!q) return;
        this.emit('navigate', { path: paths.search(q) });
    }

    renderItem(item) {
        if (item.section) return html`<h3>${item.section}</h3>`;
        const current = item.id === this.getAttribute('active') ? html` aria-current="page"` : '';
        const badge = item.badge
            ? html`<sl-badge variant="warning" pill>${item.badge}</sl-badge>`
            : '';
        return html`<a href=${item.href}${current}><sl-icon name=${item.icon}></sl-icon>${item.label}${badge}</a>`;
    }

    renderNavigation() {
        render(this.nav, html`${navigation(this.counts).map(item => this.renderItem(item))}`);
    }

    render() {
        render(this, html`
            <header>
                <sl-icon name="box-seam"></sl-icon>
                <strong>CM Registry</strong>
                <span class="tag">admin</span>
            </header>
            <sl-input type="search" size="small" placeholder="Search everything" clearable>
                <sl-icon name="search" slot="prefix"></sl-icon>
            </sl-input>
            <nav></nav>
            <footer>
                <sl-icon name="person-circle"></sl-icon>
                <small>Signed in as <strong>${session.identity?.adminId}</strong></small>
                <sl-tooltip content="Toggle light and dark">
                    <sl-icon-button name="circle-half" label="Toggle theme" data-click-action="theme"></sl-icon-button>
                </sl-tooltip>
                <sl-tooltip content="Sign out">
                    <sl-icon-button name="box-arrow-right" label="Sign out" data-click-action="sign-out"></sl-icon-button>
                </sl-tooltip>
            </footer>`);
        this.renderNavigation();
    }
}
