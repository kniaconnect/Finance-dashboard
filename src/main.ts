// --- TIPE DATA ---
interface Transaction {
  id: number;
  type: 'income' | 'expense'; // Baru: tipe transaksi
  name: string;
  amount: number;
  category: string;
  date: string; // Baru: Format YYYY-MM-DD
}

declare const Chart: any;

// --- STATE MANAGEMENT ---
let currentUser: string | null = null;
let transactions: Transaction[] = [];
let chartInstance: any = null;

// --- DOM ELEMENTS ---
// Login Elements
const loginModal = document.getElementById('login-modal') as HTMLDivElement;
const appContainer = document.getElementById('app-container') as HTMLDivElement;
const usernameInput = document.getElementById('username-input') as HTMLInputElement;
const loginBtn = document.getElementById('login-btn') as HTMLButtonElement;
const displayUsername = document.getElementById('display-username') as HTMLSpanElement;
const logoutBtn = document.getElementById('logout-btn') as HTMLButtonElement;

// Form Elements
const form = document.getElementById('transaction-form') as HTMLFormElement;
const dateInput = document.getElementById('t-date') as HTMLInputElement;
const nameInput = document.getElementById('t-name') as HTMLInputElement;
const amountInput = document.getElementById('t-amount') as HTMLInputElement;
const categoryInput = document.getElementById('t-category') as HTMLSelectElement;

// Filter Elements
const filterStart = document.getElementById('filter-start') as HTMLInputElement;
const filterEnd = document.getElementById('filter-end') as HTMLInputElement;
const resetFilterBtn = document.getElementById('reset-filter-btn') as HTMLButtonElement;

// Display Elements
const tableBody = document.getElementById('table-body') as HTMLTableSectionElement;
const emptyState = document.getElementById('empty-state') as HTMLDivElement;
const totalIncomeEl = document.getElementById('total-income') as HTMLParagraphElement;
const totalExpenseEl = document.getElementById('total-expense') as HTMLParagraphElement;
const totalBalanceEl = document.getElementById('total-balance') as HTMLParagraphElement;
const chartCanvas = document.getElementById('expenseChart') as HTMLCanvasElement;

// --- UTILS ---
const formatRupiah = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

const getTodayDate = () => new Date().toISOString().split('T')[0];

// --- LOGIC: LOGIN SYSTEM (SIMULASI) ---
const login = () => {
  const username = usernameInput.value.trim().toLowerCase();
  if (!username) return alert('Masukkan nama pengguna!');
  
  currentUser = username;
  displayUsername.innerText = username;
  
  // Load data spesifik user ini
  const savedData = localStorage.getItem(`finance_app_${currentUser}`);
  transactions = savedData ? JSON.parse(savedData) : [];

  // Tampilkan UI
  loginModal.classList.add('hidden');
  appContainer.classList.remove('hidden');
  
  // Reset Filter ke hari ini (opsional) atau kosong
  filterStart.value = ''; 
  filterEnd.value = '';
  
  updateUI();
};

const logout = () => {
  currentUser = null;
  transactions = [];
  loginModal.classList.remove('hidden');
  appContainer.classList.add('hidden');
  usernameInput.value = '';
};

// --- LOGIC: DATA ---
const saveData = () => {
  if (currentUser) {
      localStorage.setItem(`finance_app_${currentUser}`, JSON.stringify(transactions));
  }
};

const addTransaction = (e: Event) => {
  e.preventDefault();
  
  // Ambil nilai radio button (income/expense)
  const typeRadio = document.querySelector('input[name="type"]:checked') as HTMLInputElement;

  const newTx: Transaction = {
      id: Date.now(),
      type: typeRadio.value as 'income' | 'expense',
      date: dateInput.value,
      name: nameInput.value,
      amount: parseFloat(amountInput.value),
      category: categoryInput.value
  };

  if (!newTx.name || newTx.amount <= 0 || !newTx.date) {
      alert("Mohon lengkapi data!");
      return;
  }

  transactions.push(newTx);
  saveData();
  form.reset();
  dateInput.value = getTodayDate(); // Set ulang tanggal ke hari ini
  updateUI();
};

(window as any).deleteTx = (id: number) => {
  if(confirm('Hapus data ini?')) {
      transactions = transactions.filter(t => t.id !== id);
      saveData();
      updateUI();
  }
};

// --- LOGIC: FILTER & UI ---
const getFilteredData = () => {
  // Jika filter kosong, tampilkan semua
  if (!filterStart.value && !filterEnd.value) return transactions;

  const start = filterStart.value ? new Date(filterStart.value) : new Date('1970-01-01');
  const end = filterEnd.value ? new Date(filterEnd.value) : new Date('2099-12-31');

  return transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate >= start && tDate <= end;
  });
};

const updateUI = () => {
  const data = getFilteredData();
  
  // 1. Urutkan berdasarkan tanggal (Terbaru di atas)
  data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // 2. Hitung Total
  let income = 0, expense = 0;
  data.forEach(t => {
      if(t.type === 'income') income += t.amount;
      else expense += t.amount;
  });

  totalIncomeEl.innerText = formatRupiah(income);
  totalExpenseEl.innerText = formatRupiah(expense);
  totalBalanceEl.innerText = formatRupiah(income - expense);

  // 3. Render Tabel
  tableBody.innerHTML = '';
  if (data.length === 0) {
      emptyState.classList.remove('hidden');
  } else {
      emptyState.classList.add('hidden');
      data.forEach(t => {
          const isExp = t.type === 'expense';
          const colorClass = isExp ? 'text-red-500' : 'text-green-500';
          const sign = isExp ? '-' : '+';
          
          const row = `
              <tr class="hover:bg-slate-50 transition-colors">
                  <td class="px-6 py-4 text-slate-500">${t.date}</td>
                  <td class="px-6 py-4 font-medium text-slate-700">${t.name}</td>
                  <td class="px-6 py-4"><span class="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">${t.category}</span></td>
                  <td class="px-6 py-4 text-right font-bold ${colorClass}">${sign} ${formatRupiah(t.amount)}</td>
                  <td class="px-6 py-4 text-center">
                      <button onclick="deleteTx(${t.id})" class="text-slate-300 hover:text-red-500 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                  </td>
              </tr>
          `;
          tableBody.innerHTML += row;
      });
  }

  // 4. Update Chart (Hanya untuk Pengeluaran agar visualisasi masuk akal)
  renderChart(data.filter(t => t.type === 'expense'));
};

const renderChart = (expenseData: Transaction[]) => {
  const categories: {[key:string]: number} = {};
  expenseData.forEach(t => categories[t.category] = (categories[t.category] || 0) + t.amount);

  if (chartInstance) chartInstance.destroy();
  
  const ctx = chartCanvas.getContext('2d');
  chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
          labels: Object.keys(categories),
          datasets: [{
              data: Object.values(categories),
              backgroundColor: ['#f87171', '#fb923c', '#fbbf24', '#60a5fa', '#a78bfa', '#e879f9'],
              borderWidth: 0
          }]
      },
      options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, font: { size: 10 } } } },
          cutout: '70%'
      }
  });
};

// --- EVENTS ---
loginBtn.addEventListener('click', login);
logoutBtn.addEventListener('click', logout);
form.addEventListener('submit', addTransaction);

// Event Filter: Update setiap user mengganti tanggal
filterStart.addEventListener('change', updateUI);
filterEnd.addEventListener('change', updateUI);

resetFilterBtn.addEventListener('click', () => {
  filterStart.value = '';
  filterEnd.value = '';
  updateUI();
});

// Set default input date hari ini
dateInput.value = getTodayDate();