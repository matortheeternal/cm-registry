const ESCAPED_CHARACTERS = /[&<>"']/g;
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };

class SafeHTML {
    constructor(value) {
        this.value = value;
    }

    toString() {
        return this.value;
    }
}

export function escapeHTML(value) {
    return String(value).replace(ESCAPED_CHARACTERS, character => ENTITIES[character]);
}

function serialize(value) {
    if (value === null || value === undefined || value === false) return '';
    if (value instanceof SafeHTML) return value.value;
    if (Array.isArray(value)) return value.map(serialize).join('');
    return escapeHTML(value);
}

// Interpolated values are escaped unless they are themselves html`` results, so
// publisher-supplied metadata can never inject markup. A value written directly
// after `=` is an attribute value and is quoted, as in name=${value}.
export function html(strings, ...values) {
    let result = strings[0];
    for (let index = 0; index < values.length; index++) {
        const value = serialize(values[index]);
        result += result.endsWith('=') ? `"${value}"` : value;
        result += strings[index + 1];
    }
    return new SafeHTML(result);
}

export function render(element, template) {
    element.innerHTML = String(template);
}
