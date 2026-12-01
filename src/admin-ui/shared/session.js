const TOKEN_KEY = 'cm-registry-admin-token';

function storages() {
    try {
        return [sessionStorage, localStorage];
    } catch {
        return [];
    }
}

function readToken() {
    for (const storage of storages()) {
        const token = storage.getItem(TOKEN_KEY);
        if (token) return token;
    }
    return '';
}

// Holds the administrator token and identity for the lifetime of the page.
class Session extends EventTarget {
    token = readToken();
    identity = null;

    get isSignedIn() {
        return Boolean(this.token && this.identity);
    }

    get publisherId() {
        return this.identity?.publisherId ?? null;
    }

    isOwnPublisher(publisherId) {
        return Boolean(publisherId) && publisherId === this.publisherId;
    }

    start(token, identity, { remember }) {
        this.token = token;
        this.identity = identity;
        this.persist(remember ? localStorage : sessionStorage);
        this.dispatchEvent(new Event('change'));
    }

    restore(identity) {
        this.identity = identity;
        this.dispatchEvent(new Event('change'));
    }

    persist(storage) {
        this.forget();
        try {
            storage.setItem(TOKEN_KEY, this.token);
        } catch {
            // The token then lasts only until the page reloads.
        }
    }

    forget() {
        for (const storage of storages()) storage.removeItem(TOKEN_KEY);
    }

    end() {
        this.token = '';
        this.identity = null;
        this.forget();
        this.dispatchEvent(new Event('change'));
    }
}

export const session = new Session();
