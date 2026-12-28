// Everything a new client needs changed is in this file and menu.js.
window.HOTEL = {
  name: 'Zareen Mahal',
  // Public address of this page. QR codes and NFC tags open siteUrl + "#table-7".
  // Leave empty to use whatever address the page is opened from.
  siteUrl: 'https://claude.ai/artifact/FtnYBZi4YwgoU2HUGL8agr',
  tables: 24,
  taxRate: 0.05,
  // Orders are sent here as JSON (POST). Empty = demo mode, nothing is sent.
  orderEndpoint: '',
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
window.tableUrl = n => (HOTEL.siteUrl || location.href.split('#')[0].replace(/cards\.html.*$/, 'index.html')) + '#table-' + n;
window.qrSvg = text => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
