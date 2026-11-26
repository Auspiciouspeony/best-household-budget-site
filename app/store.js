// State + turunan angka. Satu-satunya tempat yang membaca data.js mentah
// dan satu-satunya tempat yang menyentuh localStorage.
import { BUDGETS, TRANSACTIONS, BILLS, GOALS, HOUSEHOLD } from './data.js';

const KEY = 'dompetkeluarga-v1';

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
function saveAll(saved) {
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* abaikan */ }
}

export const state = {
  month: '2026-11',
  saved: loadSaved(),
};

export function setMonth(m) {
  if (HOUSEHOLD.months.includes(m)) state.month = m;
}
export function monthIndex() { return HOUSEHOLD.months.indexOf(state.month); }
export function stepMonth(dir) {
  const i = monthIndex() + dir;
  if (i >= 0 && i < HOUSEHOLD.months.length) state.month = HOUSEHOLD.months[i];
}
export function monthName() { return HOUSEHOLD.monthNames[state.month]; }

// --- transaksi: data dasar + tambahan / hapusan pengguna ---
export function transactions() {
  const base = (TRANSACTIONS[state.month] || []).map((t, i) => ({
    id: `b${i}`, day: t[0], desc: t[1], cat: t[2], amount: t[3], kind: t[4] || 'out',
  }));
  const added = (state.saved.added || []).filter((t) => t.month === state.month);
  const removed = new Set(state.saved.removed || []);
  return [...added, ...base.filter((t) => !removed.has(t.id))].sort((a, b) => b.day - a.day || String(b.id).localeCompare(String(a.id)));
}
export function addTransaction(tx) {
  const saved = state.saved;
  saved.added = saved.added || [];
  saved.added.push({ ...tx, id: `u${Date.now()}`, month: state.month });
  state.saved = saved; saveAll(saved);
}
export function removeTransaction(id) {
  const saved = state.saved;
  if (String(id).startsWith('u')) {
    saved.added = (saved.added || []).filter((t) => t.id !== id);
  } else {
    saved.removed = saved.removed || [];
    if (!saved.removed.includes(id)) saved.removed.push(id);
  }
  state.saved = saved; saveAll(saved);
}

// --- anggaran: budget bisa diubah pengguna ---
export function budgets() {
  const over = state.saved.budgets || {};
  return BUDGETS.map((b) => ({ ...b, budget: over[b.id] ?? b.budget }));
}
export function setBudget(id, amount) {
  const saved = state.saved;
  saved.budgets = saved.budgets || {};
  saved.budgets[id] = amount;
  state.saved = saved; saveAll(saved);
}

// --- tagihan: status lunas bisa diubah pengguna ---
export function billPaid(bill) {
  const over = (state.saved.bills || {})[bill.id];
  if (over && over[state.month] !== undefined) return over[state.month];
  return bill.paidMonths.includes(state.month);
}
export function toggleBill(bill) {
  const saved = state.saved;
  saved.bills = saved.bills || {};
  saved.bills[bill.id] = saved.bills[bill.id] || {};
  saved.bills[bill.id][state.month] = !billPaid(bill);
  state.saved = saved; saveAll(saved);
}
export function bills() { return BILLS; }

// --- tujuan: saldo bisa ditambah pengguna ---
export function goals() {
  const extra = state.saved.goals || {};
  return GOALS.map((g) => ({ ...g, saved: g.saved + (extra[g.id] || 0) }));
}
export function addToGoal(id, amount) {
  const saved = state.saved;
  saved.goals = saved.goals || {};
  saved.goals[id] = (saved.goals[id] || 0) + amount;
  state.saved = saved; saveAll(saved);
}

// --- angka turunan untuk bulan berjalan ---
export function totals() {
  const tx = transactions();
  const income = tx.filter((t) => t.kind === 'in').reduce((s, t) => s + t.amount, 0);
  const expense = tx.filter((t) => t.kind !== 'in').reduce((s, t) => s + t.amount, 0);
  const byCat = {};
  tx.filter((t) => t.kind !== 'in').forEach((t) => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
  return { income, expense, left: income - expense, byCat, count: tx.length };
}
export function categorySpent(id) { return totals().byCat[id] || 0; }
export function budgetTotal() { return budgets().reduce((s, b) => s + b.budget, 0); }
export function emergencyPct() {
  const g = goals().find((x) => x.id === 'darurat');
  return Math.round((g.saved / g.target) * 100);
}

export function rupiah(n) {
  return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
export function rupiahShort(n) {
  if (n >= 1000000) return 'Rp' + (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace('.', ',') + ' jt';
  if (n >= 1000) return 'Rp' + Math.round(n / 1000) + ' rb';
  return rupiah(n);
}
export function pct(n) { return Math.round(n * 100) + '%'; }
