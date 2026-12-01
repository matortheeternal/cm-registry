import { appearance } from './shared/appearance.js';
import App from './components/App.js';
import ArtifactReview from './components/ArtifactReview.js';
import BulkActions from './components/BulkActions.js';
import BulkReview from './components/BulkReview.js';
import Hash from './components/Hash.js';
import Login from './components/Login.js';
import Sidebar from './components/Sidebar.js';
import State from './components/State.js';
import TableFilter from './components/TableFilter.js';
import AccessRequestsPage from './pages/AccessRequestsPage.js';
import AuditPage from './pages/AuditPage.js';
import ExtensionPage from './pages/ExtensionPage.js';
import ExtensionsPage from './pages/ExtensionsPage.js';
import NotFoundPage from './pages/NotFoundPage.js';
import OverviewPage from './pages/OverviewPage.js';
import PublisherPage from './pages/PublisherPage.js';
import PublishersPage from './pages/PublishersPage.js';
import SearchPage from './pages/SearchPage.js';
import SubmissionPage from './pages/SubmissionPage.js';
import SubmissionsPage from './pages/SubmissionsPage.js';

const elements = {
    'reg-artifact-review': ArtifactReview,
    'reg-bulk-actions': BulkActions,
    'reg-bulk-review': BulkReview,
    'reg-hash': Hash,
    'reg-login': Login,
    'reg-sidebar': Sidebar,
    'reg-state': State,
    'reg-table-filter': TableFilter,
    'reg-access-requests-page': AccessRequestsPage,
    'reg-audit-page': AuditPage,
    'reg-extension-page': ExtensionPage,
    'reg-extensions-page': ExtensionsPage,
    'reg-not-found-page': NotFoundPage,
    'reg-overview-page': OverviewPage,
    'reg-publisher-page': PublisherPage,
    'reg-publishers-page': PublishersPage,
    'reg-search-page': SearchPage,
    'reg-submission-page': SubmissionPage,
    'reg-submissions-page': SubmissionsPage,
    // The application shell is defined last, once everything it renders exists.
    'reg-app': App
};

appearance.initialize();
for (const [name, element] of Object.entries(elements)) customElements.define(name, element);
