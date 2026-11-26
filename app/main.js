// Router hash + pengalih bulan. Satu-satunya berkas yang tahu soal URL.
import { PAGES } from './views.js';
import { state, setMonth, stepMonth, monthName, monthIndex } from './store.js';
import { HOUSEHOLD } from './data.js';

const root = document.getElementById('view');
const monthLabel = document.getElementById('month-label');

function currentPath() {
  const h = location.hash.replace(/^#/, '') || '/';
  return PAGES[h] ? h : '/';
}

function render() {
  const path = currentPath();
  document.querySelectorAll('nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + path);
    if (a.getAttribute('href') === '#' + path) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  monthLabel.textContent = monthName();
  document.getElementById('month-prev').disabled = monthIndex() === 0;
  document.getElementById('month-next').disabled = monthIndex() === HOUSEHOLD.months.length - 1;
  PAGES[path](root);
  window.scrollTo(0, 0);
}

document.getElementById('month-prev').addEventListener('click', () => { stepMonth(-1); render(); });
document.getElementById('month-next').addEventListener('click', () => { stepMonth(1); render(); });
window.addEventListener('hashchange', render);
render();
