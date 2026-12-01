function isPlainObject(value) { return value && typeof value === 'object' && !Array.isArray(value); }
function merge(base, override) {
    const result = Object.assign({}, base);
    for (const key of Object.keys(override)) {
        result[key] = isPlainObject(result[key]) && isPlainObject(override[key]) ? merge(result[key], override[key]) : override[key];
    }
    return result;
}
// Devuelve la configuración con las propiedades "mobile" fusionadas encima si el dispositivo es móvil.
// Se aplica a cualquier objeto de los JSON (menú, entidad o elemento del HUD) y se propaga a "entities" y "elements".
export function resolveDeviceConfig(config) {
    if (!isPlainObject(config))
        return config;
    const { mobile, ...rest } = config;
    let result = rest;
    if (window.IsMobileDevice && isPlainObject(mobile))
        result = merge(rest, mobile);
    for (const listName of ['entities', 'elements']) {
        if (Array.isArray(result[listName]))
            result[listName] = result[listName].map(resolveDeviceConfig);
    }
    return result;
}
