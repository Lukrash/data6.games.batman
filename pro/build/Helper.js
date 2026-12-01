(function () {
    const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
    function validateName(name) {
        if (typeof name !== 'string' || name.trim() === '')
            throw new Error('El nombre de la cookie es obligatorio');
    }
    function saveCookie(name, value) {
        validateName(name);
        const serialized = JSON.stringify(value);
        if (serialized === undefined)
            throw new Error('No se puede guardar un valor no serializable en una cookie');
        document.cookie = encodeURIComponent(name) + '=' + encodeURIComponent(serialized)
            + '; Max-Age=' + COOKIE_MAX_AGE + '; Path=/; SameSite=Lax';
    }
    function getCookie(name) {
        validateName(name);
        const prefix = encodeURIComponent(name) + '=';
        const cookie = document.cookie.split(';').map(function (part) { return part.trim(); })
            .find(function (part) { return part.indexOf(prefix) === 0; });
        if (!cookie)
            return null;
        try {
            return JSON.parse(decodeURIComponent(cookie.slice(prefix.length)));
        }
        catch (error) {
            throw new Error('No se pudo recuperar la cookie "' + name + '"', { cause: error });
        }
    }
    function deleteCookie(name) {
        validateName(name);
        document.cookie = encodeURIComponent(name) + '=; Max-Age=0; Path=/; SameSite=Lax';
    }
    window.Helper = { saveCookie: saveCookie, getCookie: getCookie, deleteCookie: deleteCookie };
})();
