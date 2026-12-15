/* Bangees Services icon registry - custom SVG icons, zero emoji UI (UMD). */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.ServicesIcons = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  /* 24px grid, 1.8 stroke, rounded caps/joins, currentColor. Brand marks filled. */
  var F = ' fill="currentColor" stroke="none"';
  var ICONS = {
    logoMark: '<path d="M5 3.5h7.2a4.2 4.2 0 0 1 0 8.4H5Z"/><path d="M5 11.9h8.4a4.3 4.3 0 0 1 0 8.6H5Z"/><path d="M5 3.5v17"/>',
    rocket: '<path d="M12 15.5c4.8-1.8 7-6.4 7-12-5.6 0-10.2 2.2-12 7l-2.6 1L6 13.1l1.6 1.6-1.6 4.9 2.6-2.6Z"/><circle cx="14.6" cy="9.4" r="1.9"/><path d="M5.2 15.2c-1.2.4-2.2 2-2.4 4.2 2.2-.2 3.8-1.2 4.2-2.4"/>',
    bolt: '<path d="M13.2 2.8 5.4 13.4h5L9.2 21.2l7.8-10.6h-5Z"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5.5 12v7.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V12"/><path d="M12 8v13"/><path d="M12 8c-4 0-4.8-4.6-2.6-4.6C11.6 3.4 12 8 12 8Zm0 0c4 0 4.8-4.6 2.6-4.6C12.4 3.4 12 8 12 8Z"/>',
    phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M10.6 18.6h2.8"/>',
    link: '<path d="M10 14.5a4.2 4.2 0 0 0 6 0l3-3a4.24 4.24 0 1 0-6-6l-1.5 1.5"/><path d="M14 9.5a4.2 4.2 0 0 0-6 0l-3 3a4.24 4.24 0 1 0 6 6L12.5 17"/>',
    handshake: '<path d="m11.2 12.8 1.6 1.6a2 2 0 0 0 2.8 0l1-1"/><path d="m7.5 8.5 3-2.4a2 2 0 0 1 2.4 0l1.6 1.3 1.6-1.3a2 2 0 0 1 2.4 0l3 2.4"/><path d="M2.8 11.2 7.5 8.5l3.7 4.3-1.8 1.8a2.1 2.1 0 0 1-3 0l-3.6-3.4Z"/><path d="M21.2 11.2 16.5 8.5l-3.7 4.3 1.8 1.8a2.1 2.1 0 0 0 3 0l3.6-3.4Z"/><path d="m9.4 16.4 1.5 1.5a1.8 1.8 0 0 0 2.6 0l1.1-1.1"/>',
    check: '<path d="m4.5 12.5 5 5L19.5 6.5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12.4 2.6 2.6 5-5.4"/>',
    arrowRight: '<path d="M4 12h15"/><path d="m13.5 5.5 6.5 6.5-6.5 6.5"/>',
    arrowUpRight: '<path d="M6.5 17.5 17.5 6.5"/><path d="M8.5 6.5h9v9"/>',
    briefcase: '<rect x="3" y="7.5" width="18" height="12.5" rx="2.4"/><path d="M9 7.5V6a3 3 0 0 1 3-3 3 3 0 0 1 3 3v1.5"/><path d="M3 12.8h18"/><path d="M10.4 12.8v1.4a1.6 1.6 0 0 0 3.2 0v-1.4"/>',
    crown: '<path d="m3.5 7.5 4.5 3.5L12 5l4 6 4.5-3.5-1.8 10H5.3Z"/><path d="M5.3 20.5h13.4"/>',
    gem: '<path d="M7 3.5h10l3.5 5L12 20.5 3.5 8.5Z"/><path d="M3.5 8.5h17M12 20.5 8.5 8.5 12 3.5l3.5 5L12 20.5"/>',
    shieldHeart: '<path d="M12 3 5 5.4v5.4c0 4.6 2.9 8.2 7 10.2 4.1-2 7-5.6 7-10.2V5.4Z"/><path d="M12 16.2s-3.2-1.9-3.2-4A1.9 1.9 0 0 1 12 10.9a1.9 1.9 0 0 1 3.2 1.3c0 2.1-3.2 4-3.2 4Z"/>',
    shield: '<path d="M12 3 5 5.4v5.4c0 4.6 2.9 8.2 7 10.2 4.1-2 7-5.6 7-10.2V5.4Z"/><path d="m8.8 11.8 2.3 2.3 4.2-4.6"/>',
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" stroke-width="2.6"/>',
    clipboardCheck: '<rect x="5.5" y="4.5" width="13" height="17" rx="2"/><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0"/><rect x="9" y="2.8" width="6" height="3.4" rx="1.2"/><path d="m9 14 2.2 2.2L15.5 12"/>',
    wallet: '<path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h12.5v3"/><path d="M3.5 7v10.5A2.5 2.5 0 0 0 6 20h14.5a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H6.5a3 3 0 0 1-3-3Z"/><circle cx="16.8" cy="15" r="1.15"'+F+'/>',
    flag: '<path d="M5.5 21.5v-18"/><path d="M5.5 4c3.5-2 6.5 2 10 0l3-1.2v9L15.5 13c-3.5 2-6.5-2-10 0"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2 5.6-5.6 2 2-5.6Z"/><circle cx="12" cy="12" r="0.9"'+F+'/>',
    tv: '<rect x="3" y="5.5" width="18" height="12.5" rx="2.4"/><path d="M9 21h6"/><path d="m10.2 9.2 4.8 2.55-4.8 2.55Z"'+F+'/>',
    book: '<path d="M5 3.5h13.5A1.5 1.5 0 0 1 20 5v14.5a1.5 1.5 0 0 1-1.5 1.5H5Z"/><path d="M5 3.5v17"/><path d="m9.2 16.5 2.6-7 2.6 7M10.1 14h3.4"/>',
    swap: '<path d="M4.5 8.2h13.4"/><path d="m14.8 4.8 3.4 3.4-3.4 3.4"/><path d="M19.5 15.8H6.1"/><path d="m9.2 12.4-3.4 3.4 3.4 3.4"/>',
    chevronDown: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
    sparkles: '<path d="M11 3.5l1.7 5 5 1.7-5 1.7L11 17l-1.7-5.1-5-1.7 5-1.7Z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>',
    tag: '<path d="M3.5 3.5h8l9 9-8 8-9-9Z"/><circle cx="8" cy="8" r="1.4"'+F+'/>',
    mapPin: '<path d="M12 21.5S5 15.8 5 10a7 7 0 0 1 14 0c0 5.8-7 11.5-7 11.5Z"/><circle cx="12" cy="10" r="2.6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8Z"/>',
    layers: '<path d="m12 3 9 4.8-9 4.8-9-4.8Z"/><path d="m3.8 12.6 8.2 4.4 8.2-4.4M3.8 16.8l8.2 4.4 8.2-4.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3.5 20c.7-3.2 2.8-4.8 5.5-4.8s4.8 1.6 5.5 4.8"/><path d="M16 5.4a3.5 3.5 0 0 1 0 6.2M17.8 15.5c1.7.6 2.9 2 3.4 4.5"/>',
    heart: '<path d="M12 20.5S3.8 15.6 3.8 9.9A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.2 2.9c0 5.7-8.2 10.6-8.2 10.6Z"/>',
    search: '<circle cx="11" cy="11" r="6.8"/><path d="m20.6 20.6-4.7-4.7"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.4"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15.5 2 2 4-4"/>',
    xBrand: '<path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"'+F+'/>',
    telegram: '<path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"'+F+'/>'
  };
  function icon(name, size, cls) {
    var body = ICONS[name] || ICONS.sparkles;
    size = size || 20;
    return '<svg class="ic' + (cls ? " " + cls : "") + '" width="' + size +
      '" height="' + size + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      body + "</svg>";
  }
  function hydrate(scope) {
    (scope || document).querySelectorAll("[data-icon]").forEach(function (el) {
      el.innerHTML = icon(el.getAttribute("data-icon"), parseInt(el.getAttribute("data-size") || "20", 10));
      el.classList.add("icon-slot");
    });
  }
  return { ICONS: ICONS, icon: icon, hydrate: hydrate };
});
