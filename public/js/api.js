(function () {
  'use strict';

  // Helpers de escape para evitar inyección de HTML.
  window.esc = function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  window.API = {
    async request(method, path, body) {
      const opts = { method, headers: {} };
      if (body !== undefined) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
      const token = sessionStorage.getItem('dsh_token');
      if (token) opts.headers['Authorization'] = 'Bearer ' + token;
      const res = await fetch(path, opts);
      let data = {};
      try {
        data = await res.json();
      } catch (_e) {
        /* respuesta sin JSON */
      }
      if (!res.ok) {
        const err = new Error(data.error || 'Error de conexión con el servidor.');
        err.status = res.status;
        throw err;
      }
      return data;
    },
    get: (p) => window.API.request('GET', p),
    post: (p, b) => window.API.request('POST', p, b),
    put: (p, b) => window.API.request('PUT', p, b),
    patch: (p, b) => window.API.request('PATCH', p, b),
    del: (p) => window.API.request('DELETE', p),
  };

  window.ORDINAL = function (n) {
    return n + '°';
  };
})();
