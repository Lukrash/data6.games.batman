//Helper
(function(){
  const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
  const COOKIE_CONSENT_KEY = 'batman-cookie-consent';

  function validateName(name){
    if(typeof name !== 'string' || name.trim() === '') throw new Error('El nombre de la cookie es obligatorio');
  }
  function getCookieConsent(){
    const consent = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    return consent === 'accepted' || consent === 'rejected' ? consent : null;
  }
  function setCookieConsent(allowed){
    if(typeof allowed !== 'boolean') throw new Error('El consentimiento de cookies debe ser booleano');
    window.localStorage.setItem(COOKIE_CONSENT_KEY, allowed ? 'accepted' : 'rejected');
  }
  function saveCookie(name, value){
    validateName(name);
    if(getCookieConsent() !== 'accepted') throw new Error('No se permite guardar cookies sin consentimiento');
    const serialized = JSON.stringify(value);
    if(serialized === undefined) throw new Error('No se puede guardar un valor no serializable en una cookie');
    document.cookie = encodeURIComponent(name) + '=' + encodeURIComponent(serialized)
      + '; Max-Age=' + COOKIE_MAX_AGE + '; Path=/; SameSite=Lax';
  }
  function getCookie(name){
    validateName(name);
    const prefix = encodeURIComponent(name) + '=';
    const cookie = document.cookie.split(';').map(function(part){ return part.trim(); })
      .find(function(part){ return part.indexOf(prefix) === 0; });
    if(!cookie) return null;
    try {
      return JSON.parse(decodeURIComponent(cookie.slice(prefix.length)));
    } catch(error){
      throw new Error('No se pudo recuperar la cookie "' + name + '"', { cause: error });
    }
  }
  function deleteCookie(name){
    validateName(name);
    document.cookie = encodeURIComponent(name) + '=; Max-Age=0; Path=/; SameSite=Lax';
  }

  window.Helper = {
    saveCookie: saveCookie,
    getCookie: getCookie,
    deleteCookie: deleteCookie,
    getCookieConsent: getCookieConsent,
    setCookieConsent: setCookieConsent
  };
})();
