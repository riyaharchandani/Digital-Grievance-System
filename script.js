/* script.js - Digital Grievance Submission System */
/* No external libs. Everything stored in localStorage under key 'dg_complaints' */

const LS_KEY = 'dg_complaints';

/* --------- UTIL: localStorage CRUD --------- */
function getComplaints() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  } catch (e) {
    console.error('Corrupted localStorage data', e);
    localStorage.removeItem(LS_KEY);
    return [];
  }
}
function saveComplaints(arr) {
  localStorage.setItem(LS_KEY, JSON.stringify(arr));
}
function addComplaint(obj) {
  const arr = getComplaints();
  arr.unshift(obj); // newest first
  saveComplaints(arr);
}
function updateComplaint(id, changes) {
  const arr = getComplaints().map(c => c.id === id ? {...c, ...changes} : c);
  saveComplaints(arr);
}
function removeComplaint(id) {
  const arr = getComplaints().filter(c => c.id !== id);
  saveComplaints(arr);
}

/* --------- UI: routing between sections --------- */
document.querySelectorAll('[data-nav]').forEach(btn => {
  btn.addEventListener('click', () => {
    const dest = btn.getAttribute('data-nav');
    showSection(dest);
  });
});
document.querySelectorAll('.nav-btn').forEach(b => {
  b.addEventListener('click', (e) => {
    document.querySelectorAll('.nav-btn').forEach(nb => nb.classList.remove('active'));
    e.currentTarget.classList.add('active');
  });
});

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active-section'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active-section');

  // update nav active states
  document.querySelectorAll('.nav-btn').forEach(nb => {
    if (nb.getAttribute('data-nav') === id) {
      nb.classList.add('active');
    } else {
      nb.classList.remove('active');
    }
  });
  // re-render list when showing list
  if (id === 'list') renderList();
}

/* --------- Form handling --------- */
const form = document.getElementById('complaintForm');
const imageInput = document.getElementById('imageInput');
const imagePreviewWrapper = document.getElementById('imagePreviewWrapper');
const imagePreview = document.getElementById('imagePreview');

let currentImageData = null;

imageInput.addEventListener('change', function () {
  const file = this.files[0];
  if (!file) { imagePreviewWrapper.classList.add('hidden'); currentImageData = null; return; }
  if (!file.type.startsWith('image/')) {
    alert('Please upload an image file.');
    imageInput.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    currentImageData = reader.result;
    imagePreview.src = currentImageData;
    imagePreviewWrapper.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
});

form.addEventListener('submit', function (e) {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const category = document.getElementById('category').value;
  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const location = document.getElementById('location').value.trim();

  // basic validation
  if (!name || !category || !title || !description) {
    alert('Please fill required fields: Name, Category, Title, Description.');
    return;
  }

  const newC = {
    id: 'c' + Date.now(),
    name, email, phone, category, title, description, location,
    image: currentImageData || null,
    status: 'Pending',
    date: new Date().toLocaleString()
  };

  addComplaint(newC);
  alert('Complaint submitted successfully!');
  form.reset();
  currentImageData = null;
  imagePreviewWrapper.classList.add('hidden');

  // go to list
  showSection('list');
});

/* --------- Render complaint cards --------- */
const cardsWrap = document.getElementById('cardsWrap');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const categoryFilter = document.getElementById('categoryFilter');
const clearFilters = document.getElementById('clearFilters');

searchInput.addEventListener('input', renderList);
statusFilter.addEventListener('change', renderList);
categoryFilter.addEventListener('change', renderList);
clearFilters.addEventListener('click', () => { searchInput.value=''; statusFilter.value=''; categoryFilter.value=''; renderList(); });

function renderList() {
  const list = getComplaints();
  let filtered = list;

  const q = searchInput.value.trim().toLowerCase();
  const st = statusFilter.value;
  const cat = categoryFilter.value;

  if (q) filtered = filtered.filter(c =>
    (c.title || '').toLowerCase().includes(q) ||
    (c.category || '').toLowerCase().includes(q) ||
    (c.location || '').toLowerCase().includes(q) ||
    (c.description || '').toLowerCase().includes(q)
  );
  if (st) filtered = filtered.filter(c => c.status === st);
  if (cat) filtered = filtered.filter(c => c.category === cat);

  cardsWrap.innerHTML = '';
  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  } else {
    emptyState.classList.add('hidden');
  }

  filtered.forEach(c => {
    const card = document.createElement('div');
    card.className = 'card-item card';
    const title = document.createElement('h4'); title.textContent = c.title;
    const meta = document.createElement('div'); meta.className = 'meta';
    const left = document.createElement('div'); left.innerHTML = `<span class="tag">${c.category}</span>`;
    const right = document.createElement('div');
    const statusClass = 'status-' + c.status.replace(/\s/g, '-');
    right.innerHTML = `<span class="status-pill ${statusClass}">${c.status}</span>`;
    meta.appendChild(left); meta.appendChild(right);

    const byline = document.createElement('div'); byline.className = 'meta';
    byline.innerHTML = `<div style="font-weight:600">${c.name || 'Anonymous'}</div><div style="font-size:12px;color:var(--muted)">${(c.date||'')}</div>`;

    const desc = document.createElement('p'); desc.textContent = c.description.slice(0,140) + (c.description.length>140?'...':'');

    const actions = document.createElement('div'); actions.style.display='flex'; actions.style.gap='8px';
    const viewBtn = document.createElement('button'); viewBtn.className='btn outline'; viewBtn.textContent='View';
    viewBtn.addEventListener('click', () => openDetail(c.id));
    actions.appendChild(viewBtn);

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(byline);
    card.appendChild(desc);
    if (c.image) {
      const thumb = document.createElement('img'); thumb.src = c.image; thumb.style.width='100%'; thumb.style.maxHeight='120px'; thumb.style.objectFit='cover'; thumb.style.borderRadius='8px'; thumb.style.marginTop='8px';
      card.appendChild(thumb);
    }
    card.appendChild(actions);
    cardsWrap.appendChild(card);
  });
}

/* --------- Modal: detail view and admin actions --------- */
const detailModal = document.getElementById('detailModal');
const modalContent = document.getElementById('modalContent');
const modalClose = document.getElementById('modalClose');
const modalStatus = document.getElementById('modalStatus');
const saveStatus = document.getElementById('saveStatus');
const deleteComplaintBtn = document.getElementById('deleteComplaint');

let currentDetailId = null;

function openDetail(id) {
  const c = getComplaints().find(x => x.id === id);
  if (!c) return alert('Complaint not found.');
  currentDetailId = id;
  modalContent.innerHTML = `
    <h3 style="margin-top:0">${escapeHtml(c.title)}</h3>
    <div style="font-size:13px;color:var(--muted);margin-bottom:10px">${escapeHtml(c.category)} • ${escapeHtml(c.location||'N/A')}</div>
    <div style="display:flex;gap:12px;align-items:flex-start">
      <div style="flex:1">
        <p style="white-space:pre-wrap">${escapeHtml(c.description)}</p>
        <div style="margin-top:10px;font-size:13px;color:var(--muted)">
          <div><strong>Submitted By:</strong> ${escapeHtml(c.name||'Anonymous')}</div>
          <div><strong>Contact:</strong> ${escapeHtml(c.email||'-')} ${c.phone?(' | ' + escapeHtml(c.phone)) : ''}</div>
          <div><strong>Date:</strong> ${escapeHtml(c.date||'')}</div>
        </div>
      </div>
      ${c.image ? `<div style="width:220px"><img src="${c.image}" style="width:100%;border-radius:10px;object-fit:cover"/></div>` : ''}
    </div>
  `;
  modalStatus.value = c.status;
  detailModal.classList.remove('hidden');
  detailModal.setAttribute('aria-hidden','false');
}
modalClose.addEventListener('click', closeModal);
detailModal.addEventListener('click', (e) => { if (e.target === detailModal) closeModal(); });
function closeModal() {
  detailModal.classList.add('hidden');
  detailModal.setAttribute('aria-hidden','true');
  currentDetailId = null;
}

saveStatus.addEventListener('click', () => {
  if (!currentDetailId) return;
  const newStatus = modalStatus.value;
  updateComplaint(currentDetailId, {status:newStatus});
  renderList();
  alert('Status updated.');
  closeModal();
});

deleteComplaintBtn.addEventListener('click', () => {
  if (!currentDetailId) return;
  if (!confirm('Are you sure you want to delete this complaint?')) return;
  removeComplaint(currentDetailId);
  renderList();
  alert('Complaint deleted.');
  closeModal();
});

/* --------- Admin toggle (mock secure) --------- */
const adminToggle = document.getElementById('adminToggle');
let isAdmin = false;
adminToggle.addEventListener('click', () => {
  if (!isAdmin) {
    const pwd = prompt('Enter admin password to switch to Admin mode (demo):');
    if (pwd === 'admin') {
      isAdmin = true;
      adminToggle.textContent = 'Admin (ON)';
      adminToggle.classList.add('active');
      alert('Admin mode enabled. You can update statuses and delete complaints in detail view.');
    } else {
      alert('Wrong password. Hint: use "admin" (demo mode).');
    }
  } else {
    isAdmin = false;
    adminToggle.textContent = 'Admin';
    adminToggle.classList.remove('active');
    alert('Admin mode disabled.');
  }
});

/* --------- helpers & init --------- */
function escapeHtml(str='') {
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}
document.getElementById('year').textContent = new Date().getFullYear();

/* initial render */
renderList();
showSection('home');
