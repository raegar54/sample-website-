// Everything a new client needs changed is in this file and menu.js.
window.HOTEL = {
  name: 'Zareen Mahal',
  // Public address of this page. QR codes and NFC tags open siteUrl + "#table-7".
  // Empty means the address the page is opened from, which is right on a normal website. The Claude preview uses the public one, so that anyone can scan it.
  siteUrl: typeof location !== 'undefined' && /claude/.test(location.hostname) ? 'https://raegar54.github.io/sample-website-/zareen-mahal/' : '',
  tables: 24,
  // false: guests choose to pay now or later. true: the kitchen gets an order only once it is paid.
  // A table address ending in "-prepay" shows the pay-first style on its own, for presentations.
  payFirst: false,
  taxRate: 0.05,
  wifi: { network: 'ZareenMahal-Guest', password: 'welcome-sample' },
  phone: '+91 00000 00000',
  // Replace with the client's real pages.
  links: [
    { icon: 'instagram', label: 'Instagram', text: '@zareenmahal', url: 'https://www.instagram.com/' },
    { icon: 'facebook', label: 'Facebook', text: 'Zareen Mahal', url: 'https://www.facebook.com/' },
    { icon: 'globe', label: 'Website', text: 'Rooms, dining, events', url: '#top' },
    { icon: 'star', label: 'Google review', text: 'Tell us how we did', url: 'https://www.google.com/maps' }
  ]
};
window.tableUrl = (n, first) => (HOTEL.siteUrl || location.href.split('#')[0].replace(/cards\.html.*$/, 'index.html')) + '#table-' + n + (first ? '-prepay' : '');
window.qrSvg = text => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
