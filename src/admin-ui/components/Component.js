// Base for admin elements, mirroring Card Magician's ReactiveComponent conventions.
export default class Component extends HTMLElement {
    #listeners = [];

    disconnectedCallback() {
        for (const { target, name, callback } of this.#listeners)
            target.removeEventListener(name, callback);
        this.#listeners = [];
    }

    on(name, callback, target = this) {
        target.addEventListener(name, callback);
        this.#listeners.push({ target, name, callback });
    }

    emit(name, detail) {
        this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
    }

    // Routes events from descendants marked data-<event>-action="<key>" to handlers[key].
    handleEvents(eventName, handlers) {
        const attribute = `data-${eventName}-action`;
        this.on(eventName, event => {
            const target = event.target.closest?.(`[${attribute}]`);
            const handler = handlers[target?.getAttribute(attribute)];
            if (handler) handler.call(this, event, target);
        });
    }
}
