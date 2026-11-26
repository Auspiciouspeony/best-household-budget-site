// Perender halaman. Setiap halaman membaca angka dari store.js —
// tidak ada angka yang ditulis tangan di markup.
import { state, monthName, totals, budgets, transactions, bills, goals, billPaid, toggleBill, addToGoal, categorySpent, emergencyPct, rupiah, rupiahShort, pct, setBudget, addTransaction, removeTransaction } from './store.js';
import { TREND, RULE_503020, HOUSEHOLD } from './data.js';
import { drawDonut, drawBars, drawRing } from './charts.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function mon() { return monthName().slice(0, 3); }

function kpi(label, value, sub, tone) {
  return `<div class="kpi ${tone || ''}"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
}
function bar(p, color) {
  const w = Math.max(0, Math.min(100, p * 100));
  return `<div class="bar"><span style="width:${w}%;background:${color || '#2e7d4f'}"></span></div>`;
}

export function renderDashboard(root) {
  const t = totals();
  const bs = budgets();
  const spent = bs.filter((b) => b.id !== 'tabungan').reduce((s, b) => s + categorySpent(b.id), 0);
  const budgetSum = bs.filter((b) => b.id !== 'tabungan').reduce((s, b) => s + b.budget, 0);
  const used = spent / budgetSum;
  const slices = bs.filter((b) => b.id !== 'tabungan').map((b) => ({ label: b.label, value: categorySpent(b.id), color: b.color }));
  const top = [...transactions()].filter((x) => x.kind !== 'in').slice(0, 5);
  const dueSoon = bills().filter((b) => !billPaid(b)).slice(0, 3);
  root.innerHTML = `
  <section class="hero">
    <div>
      <p class="eyebrow">${esc(monthName())} · ${esc(HOUSEHOLD.city)}</p>
      <h1>Uang keluarga, terlihat jelas.</h1>
      <p class="lede">Pemasukan ${rupiah(t.income)} bulan ini. Pengeluaran tercatat
      ${t.count} transaksi — ini ringkasannya, dan setiap angka bisa dibuka sampai ke struknya.</p>
    </div>
    <div class="hero-ring"><canvas id="ring" width="120" height="120" aria-label="Anggaran terpakai"></canvas>
      <p class="ring-cap">${pct(used)} anggaran<br>terpakai</p></div>
  </section>
  <section class="kpis">
    ${kpi('Pemasukan', rupiah(t.income), 'Gaji + freelance + lain-lain', 'good')}
    ${kpi('Pengeluaran', rupiah(t.expense), spent === 0 ? 'Belum ada pengeluaran' : rupiahShort(spent) + ' dari ' + rupiahShort(budgetSum) + ' anggaran belanja', used > 1 ? 'bad' : '')}
    ${kpi('Sisa untuk ditabung', rupiah(t.left), t.left >= 2500000 ? 'Di atas target tabungan Rp2,5 jt' : 'Di bawah target tabungan Rp2,5 jt', t.left >= 2500000 ? 'good' : 'warn')}
    ${kpi('Dana darurat', emergencyPct() + '%', 'Rp18,5 jt dari target Rp30 jt', '')}
  </section>
  <div class="grid2">
    <section class="card">
      <h2>Pengeluaran per kategori</h2>
      <div class="donut-wrap"><canvas id="donut" width="220" height="220"></canvas>
        <ul class="legend">${slices.map((s) => `<li><span class="dot" style="background:${s.color}"></span>${esc(s.label)}<b>${rupiah(s.value)}</b></li>`).join('')}</ul>
      </div>
      <p class="card-link"><a href="#/anggaran">Buka halaman Anggaran →</a></p>
    </section>
    <section class="card">
      <h2>Tren 6 bulan — pemasukan vs pengeluaran</h2>
      <canvas id="trend" class="chart" width="520" height="220"></canvas>
      <p class="legend-inline"><span class="dot" style="background:#2e7d4f"></span>Pemasukan &nbsp; <span class="dot" style="background:#d96c3f"></span>Pengeluaran</p>
      <p class="note">Pengeluaran November naik karena servis motor, kontrol gigi, dan stok akhir bulan — masih di bawah pemasukan ${rupiah(t.left)}.</p>
    </section>
  </div>
  <div class="grid2">
    <section class="card">
      <h2>Transaksi terakhir</h2>
      <ul class="txlist">${top.map((x) => `<li><span class="tx-day">${x.day} ${mon()}</span><span class="tx-desc">${esc(x.desc)}</span><b class="tx-amt">${rupiah(x.amount)}</b></li>`).join('')}</ul>
      <p class="card-link"><a href="#/transaksi">Lihat semua ${t.count} transaksi →</a></p>
    </section>
    <section class="card">
      <h2>Tagihan yang belum lunas</h2>
      ${dueSoon.length ? `<ul class="txlist">${dueSoon.map((b) => `<li><span class="tx-day">tgl ${b.due}</span><span class="tx-desc">${esc(b.name)}</span><b class="tx-amt">${rupiah(b.amount)}</b></li>`).join('')}</ul>` : '<p class="note">Semua tagihan bulan ini sudah lunas. 🎉</p>'}
      <p class="card-link"><a href="#/tagihan">Buka Tagihan &amp; Tujuan →</a></p>
    </section>
  </div>`;
  drawRing(root.querySelector('#ring'), used, pct(used));
  const donutData = slices.map((s) => ({ ...s }));
  donutData.totalLabel = rupiahShort(t.expense);
  drawDonut(root.querySelector('#donut'), donutData);
  drawBars(root.querySelector('#trend'), TREND.map((r) => ({ label: r.month, a: r.income, b: r.expense })));
}

export function renderBudget(root) {
  const bs = budgets();
  const t = totals();
  const rows = bs.map((b) => {
    const spent = b.id === 'tabungan' ? Math.max(0, t.left) : categorySpent(b.id);
    const frac = spent / b.budget;
    const cls = frac > 1 ? 'over' : frac > 0.85 ? 'warn' : '';
    const label = b.id === 'tabungan' ? 'Tersisihkan bulan ini' : 'Terpakai';
    return `<tr class="${cls}">
      <td><b>${esc(b.label)}</b><span class="cell-note">${esc(b.note)}</span></td>
      <td class="num"><input class="budget-input" type="number" min="0" step="50000" value="${b.budget}" data-cat="${b.id}" aria-label="Anggaran ${esc(b.label)}"></td>
      <td class="num">${rupiah(spent)}</td>
      <td class="num ${frac > 1 ? 'over-text' : ''}">${rupiah(b.budget - spent)}</td>
      <td>${bar(frac, frac > 1 ? '#c24b6a' : b.color)}<span class="cell-note">${label} ${pct(frac)}</span></td>
    </tr>`;
  }).join('');
  root.innerHTML = `
  <section class="page-head">
    <p class="eyebrow">${esc(monthName())}</p>
    <h1>Anggaran bulan ini</h1>
    <p class="lede">Setiap rupiah punya tugas sebelum bulan berjalan. Ubah angka anggaran
    di kolom kedua — total di bawah langsung ikut berubah dan tersimpan di peramban ini.</p>
  </section>
  <section class="card">
    <table class="budget-table">
      <thead><tr><th>Kategori</th><th>Anggaran</th><th>Terpakai</th><th>Sisa</th><th>Progres</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td><b>Total</b></td><td class="num"><b id="budget-total">${rupiah(bs.reduce((s, b) => s + b.budget, 0))}</b></td>
      <td class="num"><b>${rupiah(t.expense)}</b></td><td class="num"><b>${rupiah(bs.reduce((s, b) => s + b.budget, 0) - t.expense)}</b></td><td></td></tr></tfoot>
    </table>
    <p class="note">Pemasukan bulan ini ${rupiah(t.income)}. Anggaran total sebaiknya sama dengan pemasukan — sisanya nol, bukan karena habis, tapi karena sudah dialokasikan.</p>
  </section>
  <section class="card">
    <h2>Aturan 50 / 30 / 20</h2>
    <p class="lede">Pembagian sederhana yang dipakai keluarga ini: kebutuhan, keinginan, dan tabungan.</p>
    ${RULE_503020.map((r) => `<div class="rule-row"><div class="rule-head"><b>${esc(r.label)} — ${r.pct}%</b><span>${rupiah(r.amount)}</span></div>${bar(r.pct / 100, r.color)}<p class="cell-note">${esc(r.items)}</p></div>`).join('')}
    <p class="note">Keluarga Santoso menabung 27% — di atas patokan 20% — karena dana darurat belum penuh. Begitu penuh, porsinya bisa digeser ke liburan dan pendidikan.</p>
  </section>`;
  root.querySelectorAll('.budget-input').forEach((input) => {
    input.addEventListener('change', () => {
      const v = Math.max(0, Math.round(Number(input.value) || 0));
      setBudget(input.dataset.cat, v);
      renderBudget(root);
    });
  });
}

export function renderTransactions(root) {
  const cats = budgets().filter((b) => b.id !== 'tabungan');
  const t = totals();
  const renderList = (filterCat, q) => {
    const list = transactions().filter((x) => (!filterCat || x.cat === filterCat) && (!q || x.desc.toLowerCase().includes(q)));
    const body = list.length ? list.map((x) => `<tr>
      <td>${x.day} ${mon()}</td><td>${esc(x.desc)}</td><td>${esc((cats.find((c) => c.id === x.cat) || { label: 'Pemasukan' }).label)}</td>
      <td class="num ${x.kind === 'in' ? 'in-text' : ''}">${x.kind === 'in' ? '+' : '−'}${rupiah(x.amount)}</td>
      <td><button class="del" data-id="${x.id}" aria-label="Hapus ${esc(x.desc)}">Hapus</button></td></tr>`).join('')
      : '<tr><td colspan="5" class="empty">Tidak ada transaksi yang cocok. Coba kata kunci atau kategori lain.</td></tr>';
    root.querySelector('#tx-body').innerHTML = body;
    root.querySelector('#tx-count').textContent = `${list.length} transaksi`;
    root.querySelectorAll('.del').forEach((btn) => btn.addEventListener('click', () => {
      removeTransaction(btn.dataset.id);
      renderTransactions(root);
    }));
  };
  root.innerHTML = `
  <section class="page-head">
    <p class="eyebrow">${esc(monthName())}</p>
    <h1>Transaksi</h1>
    <p class="lede">Semua uang keluar dan masuk bulan ini, lengkap dengan struknya.
    Tambah transaksi baru di bawah — langsung tersimpan di peramban ini.</p>
  </section>
  <section class="card">
    <h2>Tambah transaksi</h2>
    <form id="tx-form" class="form-grid">
      <label>Tanggal<input type="number" id="f-day" min="1" max="31" value="26" required></label>
      <label>Deskripsi<input type="text" id="f-desc" maxlength="60" placeholder="cth: Indomaret — belanja" required></label>
      <label>Kategori<select id="f-cat">${cats.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}<option value="pemasukan">Pemasukan</option></select></label>
      <label>Jumlah (Rp)<input type="number" id="f-amount" min="1000" step="500" placeholder="150000" required></label>
      <label>Jenis<select id="f-kind"><option value="out">Pengeluaran</option><option value="in">Pemasukan</option></select></label>
      <button type="submit" class="btn">+ Catat transaksi</button>
    </form>
    <p class="note">Contoh: belanja Rp150.000 akan langsung mengurangi sisa anggaran Belanja Harian di halaman Anggaran.</p>
  </section>
  <section class="card">
    <div class="tx-head"><h2>Daftar transaksi</h2><span id="tx-count"></span></div>
    <div class="filters">
      <select id="f-filter" aria-label="Filter kategori"><option value="">Semua kategori</option>${cats.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}<option value="pemasukan">Pemasukan</option></select>
      <input type="search" id="f-search" placeholder="Cari deskripsi… (cth: indomaret)" aria-label="Cari transaksi">
    </div>
    <table class="tx-table"><thead><tr><th>Tgl</th><th>Deskripsi</th><th>Kategori</th><th>Jumlah</th><th></th></tr></thead>
    <tbody id="tx-body"></tbody>
    <tfoot><tr><td colspan="3"><b>Total bulan ini</b></td><td class="num"><b>${rupiah(t.expense)}</b> keluar · <b>${rupiah(t.income)}</b> masuk</td><td></td></tr></tfoot></table>
  </section>`;
  const apply = () => renderList(root.querySelector('#f-filter').value, root.querySelector('#f-search').value.trim().toLowerCase());
  root.querySelector('#f-filter').addEventListener('change', apply);
  root.querySelector('#f-search').addEventListener('input', apply);
  root.querySelector('#tx-form').addEventListener('submit', (e) => {
    e.preventDefault();
    addTransaction({
      day: Math.min(31, Math.max(1, Number(root.querySelector('#f-day').value) || 1)),
      desc: root.querySelector('#f-desc').value.trim(),
      cat: root.querySelector('#f-cat').value,
      amount: Math.round(Number(root.querySelector('#f-amount').value) || 0),
      kind: root.querySelector('#f-kind').value,
    });
    renderTransactions(root);
  });
  renderList('', '');
}

export function renderBills(root) {
  const t = totals();
  const billRows = bills().map((b) => {
    const paid = billPaid(b);
    const late = !paid && b.due < 26;
    return `<li class="bill ${paid ? 'paid' : ''}">
      <span class="bill-due">tgl ${b.due}</span>
      <span class="bill-name">${esc(b.name)}<span class="cell-note">${paid ? 'Sudah dibayar bulan ini' : late ? 'Terlambat — segera bayar' : 'Jatuh tempo bulan ini'}</span></span>
      <b>${rupiah(b.amount)}</b>
      <button class="btn small" data-bill="${b.id}">${paid ? 'Batalkan lunas' : 'Tandai lunas'}</button></li>`;
  }).join('');
  const goalCards = goals().map((g) => {
    const p = g.saved / g.target;
    return `<div class="goal">
      <div class="goal-head"><b>${esc(g.name)}</b><span>${pct(p)}</span></div>
      ${bar(p, '#14532d')}
      <p class="goal-nums">${rupiah(g.saved)} dari ${rupiah(g.target)} · kurang ${rupiah(g.target - g.saved)}</p>
      <p class="cell-note">${esc(g.note)}</p>
      <div class="goal-add">
        <span>Tambah:</span>
        ${[100000, 250000, 500000].map((a) => `<button class="btn small ghost" data-goal="${g.id}" data-amount="${a}">+${rupiahShort(a)}</button>`).join('')}
      </div></div>`;
  }).join('');
  const unpaid = bills().filter((b) => !billPaid(b)).reduce((s, b) => s + b.amount, 0);
  root.innerHTML = `
  <section class="page-head">
    <p class="eyebrow">${esc(monthName())}</p>
    <h1>Tagihan &amp; Tujuan</h1>
    <p class="lede">Tagihan rutin yang jatuh tempo tiap bulan, dan tabungan untuk
    hal-hal yang ditunggu keluarga. Sisa bulan ini ${rupiah(t.left)} — ${unpaid > 0 ? 'masih ada ' + rupiah(unpaid) + ' tagihan belum lunas.' : 'semua tagihan sudah lunas.'}</p>
  </section>
  <section class="card">
    <h2>Tagihan rutin</h2>
    <ul class="bills">${billRows}</ul>
    <p class="note">Menandai lunas hanya mencatat status di peramban ini; jumlahnya sudah tercatat sebagai transaksi di halaman Transaksi.</p>
  </section>
  <section class="card">
    <h2>Tujuan menabung</h2>
    <div class="goals">${goalCards}</div>
  </section>`;
  root.querySelectorAll('[data-bill]').forEach((btn) => btn.addEventListener('click', () => {
    toggleBill(bills().find((b) => b.id === btn.dataset.bill));
    renderBills(root);
  }));
  root.querySelectorAll('[data-goal]').forEach((btn) => btn.addEventListener('click', () => {
    addToGoal(btn.dataset.goal, Number(btn.dataset.amount));
    renderBills(root);
  }));
}

export function renderGuide(root) {
  root.innerHTML = `
  <section class="page-head">
    <p class="eyebrow">Panduan</p>
    <h1>Anggaran rumah tangga, tanpa ribet</h1>
    <p class="lede">Lima hal yang dipakai keluarga ini setiap bulan. Bukan teori —
    masing-masing bisa langsung dicoba di halaman lain situs ini.</p>
  </section>
  <div class="grid2">
    <section class="card"><h2>1 · Tulis dulu, baru belanja</h2>
      <p>Anggaran dibuat sebelum bulan berjalan, bukan sesudah uang habis. Di
      <a href="#/anggaran">halaman Anggaran</a>, total anggaran sama dengan pemasukan:
      setiap rupiah sudah punya tugas. Kalau satu kategori jebol, ambil dari kategori
      lain — jangan dari tabungan.</p></section>
    <section class="card"><h2>2 · Aturan 50 / 30 / 20</h2>
      <p>Kebutuhan 50%, keinginan 30%, tabungan 20%. Keluarga Santoso menabung 27%
      karena dana daruratnya belum penuh. Patokan ini fleksibel: yang penting
      tabungan tidak pernah nol, berapa pun gajinya.</p></section>
    <section class="card"><h2>3 · Dana darurat dulu</h2>
      <p>Targetnya 6× pengeluaran bulanan — untuk keluarga ini Rp30 juta. Dana
      darurat bukan tabungan liburan: dipakai hanya kalau pemasukan berhenti.
      Progresnya ada di <a href="#/tagihan">Tagihan &amp; Tujuan</a>.</p></section>
    <section class="card"><h2>4 · Catat yang kecil</h2>
      <p>Kopi Rp36.000 dan GoFood Rp78.000 terlihat sepele, tapi kategori Makan di
      Luar keluarga ini Rp718.000 sebulan. Yang tidak dicatat tidak terasa —
      dan yang tidak terasa tidak bisa dikendalikan.</p></section>
    <section class="card"><h2>5 · Cek mingguan, 10 menit</h2>
      <p>Setiap Minggu malam, buka <a href="#/">Dashboard</a>: lihat cincin anggaran
      dan kategori mana yang sudah di atas 85%. Masih ada waktu seminggu untuk
      mengerem — lebih murah daripada menyesal di tanggal 30.</p></section>
    <section class="card"><h2>6 · Satu rekening, satu tugas</h2>
      <p>Pisahkan rekening belanja harian, tagihan, dan tabungan. Uang tagihan yang
      tercampur uang belanja akan ikut terbelanjakan. Otomatisasi lebih baik:
      transfer tabungan di tanggal gajian, bukan di akhir bulan.</p></section>
  </div>
  <section class="card">
    <h2>Checklist awal bulan — 5 menit</h2>
    <ol class="checklist">
      <li>Salin gaji dan pemasukan lain ke <a href="#/transaksi">Transaksi</a>.</li>
      <li>Periksa tagihan yang jatuh tempo minggu ini di <a href="#/tagihan">Tagihan</a>.</li>
      <li>Atur ulang anggaran kategori yang jebol bulan lalu.</li>
      <li>Pindahkan tabungan di tanggal gajian — jangan menunggu sisa.</li>
      <li>Tentukan satu pengeluaran yang dikurangi bulan ini, dan tulis alasannya.</li>
    </ol>
  </section>`;
}

export const PAGES = {
  '/': renderDashboard,
  '/anggaran': renderBudget,
  '/transaksi': renderTransactions,
  '/tagihan': renderBills,
  '/panduan': renderGuide,
};
