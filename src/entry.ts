import '../tokens.css';

// The original tour is available only via its explicit bookmark.
const destination = new URLSearchParams(location.search).get('room');
if (destination === 'tour') {
  const fonts = document.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href = '/fonts/fonts.css';
  document.head.appendChild(fonts);
  void import('./main');
} else {
  void import('./island/Island');
}
