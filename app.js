// POS Professional - Ultra Pro Edition
// Configuration: Utilise CONFIG depuis config.js si disponible

const dbUrl = (typeof CONFIG !== 'undefined') ? CONFIG.getDbUrl() : 'pos_pro_db';
const db = new PouchDB(dbUrl);

// Initialiser la synchronisation si en mode remote
if (typeof CONFIG !== 'undefined' && CONFIG.DATABASE_MODE === 'remote') {
  const remoteDb = new PouchDB(CONFIG.COUCHDB_URL + '/' + CONFIG.DB_NAME, {
    auth: CONFIG.DB_USER && CONFIG.DB_PASSWORD ? {
      username: CONFIG.DB_USER,
      password: CONFIG.DB_PASSWORD
    } : undefined
  });
  
  if (CONFIG.AUTO_SYNC) {
    db.sync(remoteDb, { live: true, retry: true })
      .on('complete', () => console.log('✅ Sync complete'))
      .on('error', (err) => console.error('❌ Sync error:', err.message));
  }
}

let currentUser = null;
let isProcessingSale = false;
let cashMultiplier = 1;

const SECURITY_POLICY = {
  adminInitialPassword: 'Admin@Mandroso2026!',
  legacyDemoPassword: 'admin',
  demoUsersToRemove: ['manager', 'cashier', 'stock']
};

// ==================== ROLES & PERMISSIONS ====================
const ROLES = {
  admin: { label: 'Administrateur', permissions: ['*'] },
  manager: { label: 'Gestionnaire', permissions: ['products', 'sales', 'stock', 'staff', 'reports', 'clients'] },
  cashier: { label: 'Caissier', permissions: ['sales', 'reports'] },
  stock: { label: 'Gestion Stock', permissions: ['products', 'stock', 'warehouse'] }
};

function hasPermission(permission) {
  if (!currentUser) return false;
  const role = ROLES[currentUser.role];
  return role?.permissions.includes('*') || role?.permissions.includes(permission);
}

function checkPermission(permission) {
  if (!hasPermission(permission)) {
    alert('❌ Accès refusé. Permissions insuffisantes.');
    return false;
  }
  return true;
}

// ==================== UTILITIES ====================
async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey('raw', enc.encode(password), {name: 'PBKDF2'}, false, ['deriveBits','deriveKey']);
  const key = await crypto.subtle.deriveKey({name:'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256'}, keyMaterial, {name:'AES-GCM', length:256}, true, ['encrypt','decrypt']);
  const raw = await crypto.subtle.exportKey('raw', key);
  return btoa(String.fromCharCode(...new Uint8Array(raw)));
}

// ==================== INITIALIZATION ====================
async function initializeDefaultUsers() {
  const adminId = 'user:admin';

  try {
    const admin = await db.get(adminId);
    admin.role = 'admin';
    admin.active = true;

    // Migrate only legacy demo password admin/admin to a stronger default.
    const legacyHash = await hashPassword(SECURITY_POLICY.legacyDemoPassword, admin.salt);
    if (admin.hashed === legacyHash) {
      admin.salt = crypto.getRandomValues(new Uint8Array(16)).join(',');
      admin.hashed = await hashPassword(SECURITY_POLICY.adminInitialPassword, admin.salt);
    }
    await db.put(admin);
  } catch (err) {
    if (err.status !== 404) throw err;

    const salt = crypto.getRandomValues(new Uint8Array(16)).join(',');
    const hashed = await hashPassword(SECURITY_POLICY.adminInitialPassword, salt);
    const adminDoc = {
      _id: adminId,
      type: 'user',
      username: 'admin',
      salt,
      hashed,
      role: 'admin',
      createdAt: new Date().toISOString(),
      createdBy: 'system',
      active: true
    };
    await db.put(adminDoc);
  }

  for (const username of SECURITY_POLICY.demoUsersToRemove) {
    try {
      const user = await db.get('user:' + username);
      await db.remove(user);
    } catch (err) {
      if (err.status !== 404) throw err;
    }
  }
}
async function createUser(username, password, role = 'cashier') {
  if (!currentUser || currentUser.role !== 'admin') {
    alert('❌ Seul un administrateur peut créer des utilisateurs');
    return null;
  }

  const id = 'user:' + username;
  try {
    await db.get(id);
    alert('⚠️ Utilisateur déjà existant');
    return null;
  } catch (err) {
    if (err.status !== 404) throw err;
  }

  const salt = crypto.getRandomValues(new Uint8Array(16)).join(',');
  const hashed = await hashPassword(password, salt);
  const doc = {
    _id: id, 
    type: 'user', 
    username, 
    salt, 
    hashed, 
    role,
    createdAt: new Date().toISOString(),
    createdBy: currentUser.username,
    active: true
  };
  await db.put(doc);
  await logAudit('USER_CREATED', `Utilisateur ${username} créé avec rôle ${role}`);
  return doc;
}

async function loginUser(username, password) {
  try {
    const doc = await db.get('user:' + username);
    
    if (!doc.active) {
      alert('⚠️ Cet utilisateur a été désactivé');
      return false;
    }

    const hashed = await hashPassword(password, doc.salt);
    if (hashed === doc.hashed) {
      currentUser = { username, role: doc.role };
      renderUserArea();
      updateNavigation();
      showTab('dashboard');
      await loadAll();
      await logAudit('LOGIN', `${username} connecté`);
      return true;
    }
    alert('❌ Identifiants incorrects');
    return false;
  } catch (err) {
    alert('❌ Utilisateur non trouvé');
    return false;
  }
}

function logout() {
  if (currentUser) {
    logAudit('LOGOUT', `${currentUser.username} déconnecté`);
  }
  currentUser = null;
  renderUserArea();
  updateNavigation();
  showTab('auth');
}

// ==================== UI RENDERING ====================
function renderUserArea() {
  const area = document.getElementById('user-area');
  if (currentUser) {
    const roleLabel = ROLES[currentUser.role]?.label || currentUser.role;
    area.innerHTML = `
      <div id="user-info">
        <span>${currentUser.username}</span>
        <span class="role-badge">${roleLabel}</span>
        <a href="#" id="logout-link">Déconnexion</a>
      </div>
    `;
    const l = document.getElementById('logout-link');
    if (l) l.addEventListener('click', (e) => { e.preventDefault(); logout(); });
  } else {
    area.innerHTML = '<em>Non connecté</em>';
  }
}

function updateNavigation() {
  const nav = document.querySelector('nav');
  document.querySelectorAll('nav button').forEach(btn => {
    const permission = btn.dataset.permission;
    if (permission && !hasPermission(permission)) {
      btn.style.display = 'none';
    } else {
      btn.style.display = 'block';
    }
  });
}

async function showTab(name) {
  if (name !== 'auth') {
    const targetBtn = document.querySelector(`nav button[data-tab="${name}"]`);
    const requiredPermission = targetBtn?.dataset?.permission;
    if (requiredPermission && !hasPermission(requiredPermission)) {
      alert('❌ Accès refusé. Permissions insuffisantes.');
      return;
    }
  }

  document.querySelectorAll('section.tab').forEach(s => s.classList.add('hidden'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  
  const section = document.getElementById(name);
  if (section) {
    section.classList.remove('hidden');
    const btn = document.querySelector(`nav button[data-tab="${name}"]`);
    if (btn) btn.classList.add('active');
    
    // Load data for the tab
    if (name !== 'auth') {
      await loadAll();
    }
  }
}

// ==================== AUDIT LOG ====================
async function logAudit(action, details) {
  const doc = {
    _id: 'audit:' + Date.now(),
    type: 'audit',
    action,
    details,
    user: currentUser?.username || 'system',
    timestamp: new Date().toISOString()
  };
  await db.put(doc);
}

// ==================== PRODUCTS ====================
async function addOrUpdateProduct(data) {
  if (!checkPermission('products')) return null;

  const id = data.sku ? 'product:' + data.sku : 'product:' + Date.now();
  try {
    const existing = await db.get(id);
    existing.name = data.name;
    existing.category = data.category;
    existing.price = Number(data.price);
    existing.cost = Number(data.cost);
    existing.stock = Number(data.stock);
    existing.barcode = data.barcode;
    existing.updatedAt = new Date().toISOString();
    await db.put(existing);
    await logAudit('PRODUCT_UPDATED', `Produit ${data.name} mis à jour`);
  } catch (err) {
    if (err.status === 404) {
      const doc = {
        _id: id, 
        type: 'product', 
        name: data.name, 
        category: data.category,
        sku: data.sku || id, 
        price: Number(data.price),
        cost: Number(data.cost),
        stock: Number(data.stock),
        barcode: data.barcode,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await db.put(doc);
      await logAudit('PRODUCT_CREATED', `Produit ${data.name} créé`);
      return doc;
    }
    throw err;
  }
}

async function listProducts(category = null) {
  const all = await db.allDocs({ include_docs: true });
  let products = all.rows.map(r => r.doc).filter(d => d.type === 'product');
  if (category) products = products.filter(p => p.category === category);
  return products;
}

async function renderProducts() {
  if (!hasPermission('products')) return;
  
  const products = await listProducts();
  const tbody = document.querySelector('#products-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const select = document.getElementById('sale-product');
  if (select) select.innerHTML = '';

  for (const p of products) {
    const profit = p.stock > 0 ? ((p.price - (p.cost || 0)) * p.stock).toFixed(0) : 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.name}</td>
      <td>${p.category || '-'}</td>
      <td>${p.sku || '-'}</td>
      <td>${p.price}</td>
      <td style="color: ${p.stock < 5 ? 'red' : 'green'}; font-weight: bold;">${p.stock}</td>
      <td>${profit}</td>
      <td>
        <button class="secondary" onclick="editProduct('${p._id}')">✏️</button>
        <button class="danger" onclick="deleteProduct('${p._id}')">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
    
    if (select) {
      const opt = document.createElement('option');
      opt.value = p._id;
      opt.textContent = `${p.name} (Stock: ${p.stock}) — ${p.price} Ar`;
      select.appendChild(opt);
    }
  }
}

async function editProduct(id) {
  if (!checkPermission('products')) return;

  const product = await db.get(id);
  const nameEl = document.getElementById('p-name');
  const categoryEl = document.getElementById('p-category');
  const skuEl = document.getElementById('p-sku');
  const costEl = document.getElementById('p-cost');
  const priceEl = document.getElementById('p-price');
  const stockEl = document.getElementById('p-stock');
  const barcodeEl = document.getElementById('p-barcode');

  if (!nameEl || !skuEl) return;

  nameEl.value = product.name || '';
  categoryEl.value = product.category || '';
  skuEl.value = product.sku || '';
  costEl.value = String(product.cost || 0);
  priceEl.value = String(product.price || 0);
  stockEl.value = String(product.stock || 0);
  barcodeEl.value = product.barcode || '';

  await showTab('products');
  nameEl.focus();
}

async function deleteProduct(id) {
  if (!checkPermission('products')) return;
  if (confirm('Supprimer ce produit ?')) {
    const d = await db.get(id);
    await db.remove(d);
    await logAudit('PRODUCT_DELETED', `Produit supprimé`);
    await renderProducts();
  }
}

// ==================== CLIENTS ====================
async function addClient(data) {
  if (!checkPermission('clients')) return null;
  const doc = {
    _id: 'client:' + Date.now(),
    type: 'client',
    name: data.name,
    phone: data.phone,
    email: data.email,
    address: data.address,
    totalPurchases: 0,
    createdAt: new Date().toISOString()
  };
  await db.put(doc);
  await logAudit('CLIENT_CREATED', `Client ${data.name} créé`);
  return doc;
}

async function listClients() {
  const all = await db.allDocs({ include_docs: true });
  return all.rows.map(r => r.doc).filter(d => d.type === 'client');
}

async function renderClients() {
  if (!hasPermission('clients')) return;
  const clients = await listClients();
  const tbody = document.querySelector('#clients-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  for (const c of clients) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.name}</td>
      <td>${c.phone || '-'}</td>
      <td>${c.email || '-'}</td>
      <td>${c.totalPurchases.toFixed(0)} Ar</td>
      <td>
        <button class="secondary">✏️</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

function editClient(id) {
  alert('Édition client à implémenter');
}

// ==================== SALES ====================
async function addSale(productId, qty, clientId = null, discount = 0, paymentMeta = {}) {
  if (!checkPermission('sales')) return null;
  
  const p = await db.get(productId);
  if (!p) throw new Error('Produit introuvable');
  if (p.stock < qty) {
    alert('❌ Stock insuffisant');
    return null;
  }

  p.stock = p.stock - qty;
  await db.put(p);

  const amount = (Number(p.price) * qty) - discount;
  const sale = {
    _id: 'sale:' + Date.now(),
    type: 'sale',
    ticketNumber: paymentMeta.ticketNumber || null,
    productId,
    productName: p.name,
    qty,
    unitPrice: p.price,
    discount,
    amount,
    clientId,
    paymentMethod: paymentMeta.method || 'cash',
    paymentReference: paymentMeta.reference || null,
    date: new Date().toISOString(),
    user: currentUser?.username || 'unknown'
  };
  await db.put(sale);

  if (clientId) {
    const client = await db.get(clientId);
    client.totalPurchases = (client.totalPurchases || 0) + amount;
    await db.put(client);
  }

  await logAudit('SALE', `Vente: ${p.name} x${qty} = ${amount} Ar`);
  return sale;
}

async function addReturn(saleId, returnQty, reason) {
  if (!checkPermission('sales')) return null;
  
  const sale = await db.get(saleId);
  const product = await db.get(sale.productId);
  
  product.stock = product.stock + returnQty;
  await db.put(product);

  const returnAmount = (sale.unitPrice * returnQty);
  const returnDoc = {
    _id: 'return:' + Date.now(),
    type: 'return',
    saleId,
    productName: sale.productName,
    qty: returnQty,
    amount: returnAmount,
    reason,
    date: new Date().toISOString(),
    user: currentUser?.username
  };
  await db.put(returnDoc);
  await logAudit('RETURN', `Retour: ${sale.productName} x${returnQty} (${reason})`);
  return returnDoc;
}

async function listSales(days = 30) {
  const all = await db.allDocs({ include_docs: true });
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  return all.rows.map(r => r.doc)
    .filter(d => d.type === 'sale' && d.date >= cutoff)
    .sort((a, b) => b.date.localeCompare(a.date));
}

async function renderSales() {
  if (!hasPermission('sales')) return;
  const sales = await listSales();
  const tbody = document.querySelector('#sales-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  for (const s of sales) {
    const tr = document.createElement('tr');
    const discountStr = s.discount > 0 ? ` -${s.discount}` : '';
    tr.innerHTML = `
      <td>${new Date(s.date).toLocaleString()}</td>
      <td>${s.productName}</td>
      <td>${s.qty}</td>
      <td>${s.unitPrice}</td>
      <td style="color: ${s.discount > 0 ? 'green' : 'black'}">${discountStr}</td>
      <td><strong>${s.amount}</strong></td>
      <td>
        <button class="secondary" onclick="showReturnForm('${s._id}')">↩️ Retour</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function renderSalesLog() {
  const tbody = document.querySelector('#sales-log-table tbody');
  if (!tbody) return;

  const sales = await listSales(3650);
  const latest = sales.slice(0, 50);
  tbody.innerHTML = '';

  if (latest.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="8" style="text-align:center; opacity:0.8;">Aucune vente enregistrée</td>';
    tbody.appendChild(tr);
    return;
  }

  for (const s of latest) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${new Date(s.date).toLocaleString('fr-FR')}</td>
      <td>${s.ticketNumber ? String(s.ticketNumber).padStart(9, '0') : '-'}</td>
      <td>${s.productName}</td>
      <td>${s.qty}</td>
      <td><strong>${Number(s.amount).toLocaleString('fr-FR')} Ar</strong></td>
      <td>${s.paymentMethod || 'cash'}</td>
      <td>${s.paymentReference || '-'}</td>
      <td>${s.user || '-'}</td>
    `;
    tbody.appendChild(tr);
  }
}

// ==================== SALES CART MANAGEMENT ====================
window.currentCart = [];
window.ticketNumber = 62962;

async function renderSalesProducts() {
  if (!hasPermission('sales')) return;
  
  const products = await listProducts();
  const tbody = document.querySelector('#sales-products-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  products.forEach((p, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${p.sku || '-'}</td>
      <td>${p.name}</td>
      <td style="color: ${p.stock < 5 ? '#ea4335' : '#34a853'}; font-weight: bold;">${p.stock}</td>
      <td>${Number(p.price).toLocaleString('fr-FR')} Ar</td>
      <td class="action-cell">
        <button onclick="addToCart('${p._id}', '${p.name}', ${p.price}, ${p.stock})" title="Ajouter au panier">➕</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function addToCart(productId, productName, price, stock) {
  if (stock <= 0) {
    alert('❌ Stock épuisé');
    return;
  }

  const existing = window.currentCart.find(item => item.productId === productId);
  if (existing) {
    if (existing.qty < stock) {
      existing.qty++;
      existing.total = existing.qty * existing.price;
    } else {
      alert('❌ Stock insuffisant');
    }
  } else {
    window.currentCart.push({
      productId,
      productName,
      price: Number(price),
      qty: 1,
      discount: 0,
      total: Number(price)
    });
  }
  updateTicketDisplay();
}

function removeFromCart(index) {
  window.currentCart.splice(index, 1);
  updateTicketDisplay();
}

function clearCart() {
  if (confirm('Vider le panier ?')) {
    window.currentCart = [];
    updateTicketDisplay();
  }
}

function updateTicketDisplay() {
  // Afficher les articles du panier
  const itemsTable = document.getElementById('ticket-items-table');
  if (itemsTable) {
    const tbody = itemsTable.querySelector('tbody');
    tbody.innerHTML = '';
    
    window.currentCart.forEach((item, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td>${item.productName}</td>
        <td>
          <input type="number" min="1" value="${item.qty}" onchange="updateQty(${idx}, this.value)" style="width: 50px;">
        </td>
        <td>${Number(item.price).toLocaleString('fr-FR')} Ar</td>
        <td>
          <input type="number" min="0" value="${item.discount}" onchange="updateDiscount(${idx}, this.value)" style="width: 60px;">
        </td>
        <td><strong>${Number(item.total).toLocaleString('fr-FR')} Ar</strong></td>
        <td>
          <button class="delete-btn" onclick="removeFromCart(${idx})">🗑️</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Calculer les totaux
  const totalBrut = window.currentCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalDiscount = window.currentCart.reduce((sum, item) => sum + item.discount, 0);
  const amountDue = totalBrut - totalDiscount;
  const cashReceivedInput = document.getElementById('cash-received');
  const amountPaid = Number(cashReceivedInput?.value || 0);
  const amountChange = amountPaid - amountDue;

  // Mettre à jour l'affichage
  document.getElementById('total-brut').textContent = Number(totalBrut).toLocaleString('fr-FR') + ' Ar';
  document.getElementById('total-discount').textContent = Number(totalDiscount).toLocaleString('fr-FR') + ' Ar';
  document.getElementById('amount-due').textContent = Number(amountDue).toLocaleString('fr-FR') + ' Ar';
  document.getElementById('amount-paid').textContent = Number(amountPaid).toLocaleString('fr-FR') + ' Ar';
  document.getElementById('amount-change').textContent = Number(Math.max(0, amountChange)).toLocaleString('fr-FR') + ' Ar';
  document.getElementById('ticket-number').textContent = String(window.ticketNumber).padStart(9, '0');

  syncPaymentInputsWithMethod();
}

function updateCashChange() {
  const cashInput = document.getElementById('cash-received');
  if (!cashInput) return;

  const dueText = document.getElementById('amount-due')?.textContent || '0';
  const amountDue = Number(String(dueText).replace(/[^\d.-]/g, '')) || 0;
  const amountPaid = Number(cashInput.value) || 0;
  const amountChange = amountPaid - amountDue;

  const amountPaidEl = document.getElementById('amount-paid');
  const amountChangeEl = document.getElementById('amount-change');
  if (amountPaidEl) {
    amountPaidEl.textContent = Number(amountPaid).toLocaleString('fr-FR') + ' Ar';
  }
  if (amountChangeEl) {
    amountChangeEl.textContent = Number(Math.max(0, amountChange)).toLocaleString('fr-FR') + ' Ar';
  }

  renderChangeBreakdown(Math.max(0, amountChange));
}

function renderChangeBreakdown(changeAmount) {
  const container = document.getElementById('change-breakdown');
  if (!container) return;

  const amount = Number(changeAmount) || 0;
  if (amount <= 0) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }

  const denominations = [20000, 10000, 5000, 2000, 1000, 500, 200, 100];
  let remaining = amount;
  const summaryParts = [];
  const lines = [];

  for (const den of denominations) {
    const count = Math.floor(remaining / den);
    if (count > 0) {
      summaryParts.push(`${count}x${den.toLocaleString('fr-FR')}`);
      lines.push(`<div class="line"><span>${den.toLocaleString('fr-FR')} Ar</span><strong>x${count}</strong></div>`);
      remaining -= count * den;
    }
  }

  if (remaining > 0) {
    summaryParts.push(`reste ${remaining.toLocaleString('fr-FR')}`);
    lines.push(`<div class="line"><span>Reste</span><strong>${remaining.toLocaleString('fr-FR')} Ar</strong></div>`);
  }

  const summary = summaryParts.length > 0 ? `Rendre: ${summaryParts.join(' + ')}` : '';
  container.innerHTML = `${summary ? `<div class="summary">${summary}</div>` : ''}${lines.join('')}`;
  container.classList.remove('hidden');
}

function normalizeCashInputToHundred(rawValue) {
  const value = Number(rawValue) || 0;
  if (value <= 0) return 0;
  return Math.floor(value / 100) * 100;
}

function getSelectedPaymentMethod() {
  const activeBtn = document.querySelector('.method-btn.active');
  return activeBtn?.dataset?.method || 'cash';
}

function syncPaymentInputsWithMethod() {
  const method = getSelectedPaymentMethod();
  const cashInput = document.getElementById('cash-received');
  const cashDenominations = document.getElementById('cash-denominations');
  const mobileRefGroup = document.getElementById('mobile-reference-group');
  const mobileRefInput = document.getElementById('mobile-reference');
  const dueText = document.getElementById('amount-due')?.textContent || '0';
  const amountDue = Number(String(dueText).replace(/[^\d.-]/g, '')) || 0;

  if (mobileRefGroup) {
    if (method === 'mobile') mobileRefGroup.classList.remove('hidden');
    else mobileRefGroup.classList.add('hidden');
  }

  if (cashInput) {
    if (method === 'cash') {
      cashInput.readOnly = false;
      if (cashDenominations) cashDenominations.classList.remove('hidden');
    } else {
      cashInput.readOnly = true;
      cashInput.value = String(amountDue);
      if (cashDenominations) cashDenominations.classList.add('hidden');
    }
  }

  if (method !== 'mobile' && mobileRefInput) {
    mobileRefInput.value = '';
  }

  updateCashChange();
}

function addCashDenomination(amount) {
  const cashInput = document.getElementById('cash-received');
  if (!cashInput || cashInput.readOnly) return;

  const current = Number(cashInput.value) || 0;
  cashInput.value = String(current + (amount * cashMultiplier));
  updateCashChange();
}

function setCashMultiplier(multiplier) {
  cashMultiplier = multiplier;
  const btn = document.getElementById('cash-multiplier');
  if (!btn) return;

  btn.dataset.multiplier = String(multiplier);
  btn.textContent = `Mode x${multiplier}`;
  if (multiplier > 1) btn.classList.add('active');
  else btn.classList.remove('active');
}

function completeSale() {
  const validateBtn = document.querySelector('.btn-validate');
  if (validateBtn) {
    validateBtn.click();
    return;
  }
  alert('⚠️ Action de validation indisponible pour cette interface');
}

function getQuickDiscountAmount() {
  const input = document.getElementById('quick-discount');
  if (!input) return 0;
  const value = Number(input.value) || 0;
  return Math.max(0, value);
}

function applyQuickDiscountToLastItem() {
  if (window.currentCart.length === 0) {
    alert('⚠️ Ajouter d\'abord des articles au panier');
    return;
  }

  const discountAmount = getQuickDiscountAmount();
  const lastIndex = window.currentCart.length - 1;
  const item = window.currentCart[lastIndex];
  const maxDiscount = Math.max(0, (item.price * item.qty));
  item.discount = Math.min(discountAmount, maxDiscount);
  updateTicketDisplay();
  alert('✅ Remise appliquée');
}

function updateQty(index, newQty) {
  const item = window.currentCart[index];
  const qty = Math.max(1, parseInt(newQty) || 1);
  item.qty = qty;
  item.total = qty * item.price - item.discount;
  updateTicketDisplay();
}

function updateDiscount(index, discount) {
  const item = window.currentCart[index];
  item.discount = Math.max(0, parseFloat(discount) || 0);
  item.total = item.qty * item.price - item.discount;
  updateTicketDisplay();
}

function applyDateNow() {
  const target = document.getElementById('date-now');
  if (!target) return;
  const now = new Date();
  target.textContent = now.toLocaleString('fr-FR', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// ==================== REPORTS ====================
async function generateDailyReport() {
  const today = new Date().toDateString();
  const sales = await listSales(1);
  const todaySales = sales.filter(s => new Date(s.date).toDateString() === today);
  
  const totalAmount = todaySales.reduce((s, i) => s + i.amount, 0);
  const totalQty = todaySales.reduce((s, i) => s + i.qty, 0);
  
  const products = await listProducts();
  const totalCost = todaySales.reduce((sum, sale) => {
    const product = products.find(p => p._id === sale.productId);
    return sum + (product?.cost || 0) * sale.qty;
  }, 0);
  
  const profit = totalAmount - totalCost;
  
  return {
    date: today,
    transactions: todaySales.length,
    totalQty,
    totalAmount,
    totalCost,
    profit,
    profitMargin: totalAmount > 0 ? ((profit / totalAmount) * 100).toFixed(1) : 0
  };
}

async function renderDashboard() {
  const report = await generateDailyReport();
  const products = await listProducts();
  const clients = await listClients();
  const users = await listUsers();
  const sales = await listSales(1);
  
  const lowStockCount = products.filter(p => p.stock < 5).length;
  const totalInventoryValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const topProducts = products.sort((a, b) => b.stock - a.stock).slice(0, 5);
  const criticalStock = products.filter(p => p.stock < 5);
  
  const stats = document.getElementById('dashboard-stats');
  if (!stats) return;
  
  stats.innerHTML = `
    <div class="dashboard-wrapper">
      <!-- TOP METRICS ROW -->
      <div class="metrics-row">
        <div class="metric-card primary">
          <div class="metric-header">
            <span class="metric-icon">💰</span>
            <span class="metric-label">Total du Jour</span>
          </div>
          <div class="metric-value">${Number(report.totalAmount).toLocaleString('fr-FR')} Ar</div>
          <div class="metric-subtitle">${report.transactions} transactions</div>
        </div>
        
        <div class="metric-card success">
          <div class="metric-header">
            <span class="metric-icon">📈</span>
            <span class="metric-label">Bénéfice</span>
          </div>
          <div class="metric-value">${Number(report.profit).toLocaleString('fr-FR')} Ar</div>
          <div class="metric-subtitle">Marge: ${report.profitMargin}%</div>
        </div>
        
        <div class="metric-card info">
          <div class="metric-header">
            <span class="metric-icon">📊</span>
            <span class="metric-label">Inventaire</span>
          </div>
          <div class="metric-value">${Number(totalInventoryValue).toLocaleString('fr-FR')} Ar</div>
          <div class="metric-subtitle">${products.length} produits</div>
        </div>
        
        <div class="metric-card warning">
          <div class="metric-header">
            <span class="metric-icon">⚠️</span>
            <span class="metric-label">Stock Critique</span>
          </div>
          <div class="metric-value" style="color: #ff6b6b;">${lowStockCount}</div>
          <div class="metric-subtitle">Besoin réapprovision</div>
        </div>
      </div>

      <!-- QUICK STATS -->
      <div class="quick-stats">
        <div class="quick-stat">
          <span class="stat-icon">👥</span>
          <div>
            <div class="stat-number">${clients.length}</div>
            <div class="stat-label">Clients</div>
          </div>
        </div>
        <div class="quick-stat">
          <span class="stat-icon">👨‍💼</span>
          <div>
            <div class="stat-number">${users.length}</div>
            <div class="stat-label">Utilisateurs</div>
          </div>
        </div>
        <div class="quick-stat">
          <span class="stat-icon">📦</span>
          <div>
            <div class="stat-number">${products.reduce((s, p) => s + p.stock, 0)}</div>
            <div class="stat-label">Unités en Stock</div>
          </div>
        </div>
        <div class="quick-stat">
          <span class="stat-icon">🎯</span>
          <div>
            <div class="stat-number">${report.totalQty}</div>
            <div class="stat-label">Vendues Aujourd'hui</div>
          </div>
        </div>
      </div>

      <!-- MAIN SECTIONS -->
      <div class="dashboard-main">
        <!-- CRITICAL STOCK -->
        <div class="dashboard-section">
          <h3>⚠️ Stock Critique</h3>
          ${criticalStock.length > 0 ? `
            <div class="critical-list">
              ${criticalStock.slice(0, 5).map(p => `
                <div class="critical-item">
                  <div class="critical-name">${p.name}</div>
                  <div class="critical-stock">
                    <span class="stock-value">${p.stock}</span>
                    <span class="stock-sku">(${p.sku || 'N/A'})</span>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<p style="color: #34a853;">✅ Aucun produit en stock critique</p>'}
        </div>

        <!-- TOP PRODUCTS -->
        <div class="dashboard-section">
          <h3>📦 Top Produits</h3>
          <div class="top-products">
            ${topProducts.map((p, idx) => `
              <div class="top-product">
                <div class="rank">#${idx + 1}</div>
                <div class="product-info">
                  <div class="product-name">${p.name}</div>
                  <div class="product-meta">${p.category || 'N/A'}</div>
                </div>
                <div class="product-stock">
                  <strong>${p.stock}</strong> unités
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- QUICK ACTIONS -->
        <div class="dashboard-section actions-section">
          <h3>⚡ Actions Rapides</h3>
          <div class="actions-grid">
            <button class="action-btn" onclick="showTab('sales')">
              <span>💳</span> Nouvelle Vente
            </button>
            <button class="action-btn" onclick="showTab('products')">
              <span>📦</span> Ajouter Produit
            </button>
            <button class="action-btn" onclick="showTab('clients')">
              <span>👥</span> Nouveau Client
            </button>
            <button class="action-btn" onclick="showTab('reports')">
              <span>📋</span> Rapports
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ==================== USERS MANAGEMENT ====================
async function listUsers() {
  const all = await db.allDocs({ include_docs: true });
  return all.rows.map(r => r.doc).filter(d => d.type === 'user');
}

async function renderUserManagement() {
  if (currentUser.role !== 'admin') {
    const container = document.getElementById('users-section');
    if (container) container.innerHTML = '<div class="permission-denied">❌ Seul un administrateur peut gérer les utilisateurs</div>';
    return;
  }

  const users = await listUsers();
  const tbody = document.querySelector('#users-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  for (const u of users) {
    const roleLabel = ROLES[u.role]?.label || u.role;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${u.username}</td>
      <td>${roleLabel}</td>
      <td><span style="background: ${u.active ? '#34a853' : '#ea4335'}; color: white; padding: 4px 8px; border-radius: 4px;">${u.active ? 'Actif' : 'Inactif'}</span></td>
      <td>${new Date(u.createdAt).toLocaleDateString()}</td>
      <td>
        <button class="secondary" onclick="toggleUserStatus('${u._id}', ${!u.active})">
          ${u.active ? '❌ Désactiver' : '✅ Activer'}
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function toggleUserStatus(userId, activate) {
  if (currentUser.role !== 'admin') {
    alert('❌ Seul un administrateur peut modifier les utilisateurs');
    return;
  }

  const user = await db.get(userId);
  user.active = activate;
  await db.put(user);
  await logAudit('USER_' + (activate ? 'ACTIVATED' : 'DEACTIVATED'), `Utilisateur ${user.username}`);
  await renderUserManagement();
}

// ==================== STOCK ====================
async function renderStock() {
  if (!hasPermission('stock')) return;
  
  const products = await listProducts();
  const tbody = document.querySelector('#stock-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const critical = [];
  const alert = [];
  const normal = [];

  for (const p of products) {
    const item = {
      product: p,
      status: p.stock > 20 ? 'normal' : p.stock > 5 ? 'alert' : 'critical'
    };
    
    if (item.status === 'critical') critical.push(item);
    else if (item.status === 'alert') alert.push(item);
    else normal.push(item);
  }

  // Display critical first, then alert, then normal
  const all = [...critical, ...alert, ...normal];
  
  for (const item of all) {
    const p = item.product;
    const tr = document.createElement('tr');
    const statusClass = `stock-${item.status}`;
    const statusIcon = item.status === 'normal' ? '✅' : item.status === 'alert' ? '⚠️' : '❌';
    const statusText = item.status === 'normal' ? 'Normal' : item.status === 'alert' ? 'Alerte' : 'Critique';
    
    tr.innerHTML = `
      <td><strong>${p.name}</strong></td>
      <td>${p.sku || '-'}</td>
      <td class="${statusClass}"><strong>${p.stock}</strong></td>
      <td><span class="stock-status ${statusClass}">${statusIcon} ${statusText}</span></td>
      <td>
        <button class="secondary" onclick="editProduct('${p._id}')">📝 Ajuster</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function promptUpdateStock(productId, productName, currentStock) {
  await editProduct(productId);
  alert('ℹ️ Modifiez le stock dans le formulaire produit puis cliquez sur Ajouter / Mettre à jour');
}

async function showReturnForm(saleId) {
  try {
    const sale = await db.get(saleId);
    const confirmed = confirm(`Enregistrer un retour de 1 unité pour ${sale.productName} ?`);
    if (!confirmed) return;

    await addReturn(saleId, 1, 'Retour manuel');
    alert('✅ Retour enregistré');
    await renderSales();
    await renderProducts();
    await renderStock();
  } catch (err) {
    alert('❌ Erreur lors du retour: ' + err.message);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
    applyDateNow();

  // Initialize default users on first launch
  await initializeDefaultUsers();
  
  // Auth
  const btnLogin = document.getElementById('btn-login');
  if (btnLogin) {
    btnLogin.addEventListener('click', async () => {
      const u = document.getElementById('login-username').value.trim();
      const p = document.getElementById('login-password').value;
      if (!u || !p) return alert('⚠️ Remplir identifiant et mot de passe');
      await loginUser(u, p);
    });
  }

  // Admin: Create User
  const btnAdminCreateUser = document.getElementById('btn-admin-create-user');
  if (btnAdminCreateUser) {
    btnAdminCreateUser.addEventListener('click', () => {
      if (currentUser.role !== 'admin') {
        alert('❌ Accès refusé');
        return;
      }
      document.getElementById('new-username')?.focus();
    });
  }

  const userCreateForm = document.getElementById('user-create-form');
  if (userCreateForm) {
    userCreateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (currentUser.role !== 'admin') return alert('❌ Accès refusé');

      const username = document.getElementById('new-username')?.value.trim();
      const password = document.getElementById('new-password')?.value || '';
      const role = document.getElementById('new-role')?.value || 'cashier';

      if (!username || !password) {
        alert('⚠️ Nom utilisateur et mot de passe sont obligatoires');
        return;
      }
      if (!ROLES[role]) {
        alert('⚠️ Rôle invalide');
        return;
      }

      const user = await createUser(username, password, role);
      if (!user) return;

      userCreateForm.reset();
      alert('✅ Utilisateur créé');
      await renderUserManagement();
    });
  }

  // Tabs
  document.querySelectorAll('nav button').forEach(b => {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  });

  // ==================== SALES EVENTS ====================
  
  // Search products
  const productSearch = document.getElementById('product-search');
  if (productSearch) {
    productSearch.addEventListener('input', async (e) => {
      const query = e.target.value.toLowerCase();
      const products = await listProducts();
      const tbody = document.querySelector('#sales-products-table tbody');
      if (!tbody) return;
      tbody.innerHTML = '';
      
      products.filter(p => 
        p.name.toLowerCase().includes(query) || 
        (p.sku && p.sku.toLowerCase().includes(query)) ||
        (p.barcode && p.barcode.includes(query))
      ).forEach((p, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${idx + 1}</td>
          <td>${p.sku || '-'}</td>
          <td>${p.name}</td>
          <td style="color: ${p.stock < 5 ? '#ea4335' : '#34a853'}; font-weight: bold;">${p.stock}</td>
          <td>${Number(p.price).toLocaleString('fr-FR')} Ar</td>
          <td class="action-cell">
            <button onclick="addToCart('${p._id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, ${p.stock})" title="Ajouter au panier">➕</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    });
  }

  // Payment methods
  document.querySelectorAll('.method-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.method-btn').forEach(el => el.classList.remove('active'));
      btn.classList.add('active');
      syncPaymentInputsWithMethod();
    });
  });

  // Action buttons
  const btnValidate = document.querySelector('.btn-validate');
  if (btnValidate) {
    btnValidate.addEventListener('click', async () => {
      if (isProcessingSale) return;

      if (window.currentCart.length === 0) {
        alert('⚠️ Le panier est vide');
        return;
      }

      const paymentMethod = getSelectedPaymentMethod();
      const mobileRefInput = document.getElementById('mobile-reference');
      const mobileReference = mobileRefInput?.value.trim() || '';
      const clientId = document.getElementById('sale-client')?.value || null;
      const amountDueText = document.getElementById('amount-due')?.textContent || '0';
      const amountDue = Number(String(amountDueText).replace(/[^\d.-]/g, '')) || 0;
      const amountPaid = Number(document.getElementById('cash-received')?.value || 0);

      if (paymentMethod === 'mobile' && !mobileReference) {
        alert('⚠️ La référence Mobile Money est obligatoire');
        mobileRefInput?.focus();
        return;
      }

      if (paymentMethod === 'cash' && amountPaid < amountDue) {
        alert('⚠️ Montant payé insuffisant');
        return;
      }
      
      // Save each item in cart as a sale
      try {
        isProcessingSale = true;
        btnValidate.disabled = true;

        for (const item of window.currentCart) {
          await addSale(item.productId, item.qty, clientId, item.discount, {
            method: paymentMethod,
            reference: paymentMethod === 'mobile' ? mobileReference : null,
            ticketNumber: window.ticketNumber
          });
        }
        
        alert('✅ Paiement validé');
        window.currentCart = [];
        window.ticketNumber++;
        const cashInput = document.getElementById('cash-received');
        if (cashInput) cashInput.value = '0';
        if (mobileRefInput) mobileRefInput.value = '';
        document.querySelectorAll('.method-btn').forEach(el => el.classList.remove('active'));
        const cashBtn = document.querySelector('.method-btn[data-method="cash"]');
        if (cashBtn) cashBtn.classList.add('active');
        updateTicketDisplay();
        await renderSalesProducts();
      } catch (err) {
        console.error('Erreur lors de la validation:', err);
        alert('❌ Erreur lors de la validation');
      } finally {
        isProcessingSale = false;
        btnValidate.disabled = false;
        syncPaymentInputsWithMethod();
      }
    });
  }

  const btnDelete = document.querySelector('.btn-delete');
  if (btnDelete) {
    btnDelete.addEventListener('click', () => {
      if (window.currentCart.length > 0) {
        window.currentCart.pop();
        updateTicketDisplay();
        alert('✅ Ligne supprimée');
      } else {
        alert('⚠️ Le panier est vide');
      }
    });
  }

  const btnClear = document.querySelector('.btn-clear');
  if (btnClear) {
    btnClear.addEventListener('click', () => {
      if (confirm('Êtes-vous sûr de vouloir vider le panier ?')) {
        clearCart();
      }
    });
  }

  const btnClose = document.querySelector('.btn-close');
  if (btnClose) {
    btnClose.addEventListener('click', () => {
      alert('🔒 Caisse fermée');
    });
  }

  // Cash received
  const cashReceived = document.getElementById('cash-received');
  if (cashReceived) {
    cashReceived.addEventListener('input', () => {
      const normalized = normalizeCashInputToHundred(cashReceived.value);
      cashReceived.value = String(normalized);
      updateCashChange();
    });
  }

  document.querySelectorAll('.cash-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const amount = Number(chip.dataset.amount || 0);
      if (amount > 0) addCashDenomination(amount);
    });
  });

  const multiplierBtn = document.getElementById('cash-multiplier');
  if (multiplierBtn) {
    multiplierBtn.addEventListener('click', () => {
      const sequence = [1, 5, 10];
      const currentIndex = sequence.indexOf(cashMultiplier);
      const nextMultiplier = sequence[(currentIndex + 1) % sequence.length];
      setCashMultiplier(nextMultiplier);
    });
    setCashMultiplier(1);
  }

  const cashClearBtn = document.getElementById('cash-clear');
  if (cashClearBtn) {
    cashClearBtn.addEventListener('click', () => {
      const cashInput = document.getElementById('cash-received');
      if (!cashInput || cashInput.readOnly) return;
      cashInput.value = '0';
      updateCashChange();
    });
  }

  const importInput = document.getElementById('import-file');
  if (importInput) {
    importInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await importDB(file);
      importInput.value = '';
    });
  }

  // ==================== RETURNS EVENTS ====================
  
  const returnForm = document.getElementById('return-form');
  if (returnForm) {
    returnForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const productName = document.getElementById('return-product').value;
      const quantity = Number(document.getElementById('return-qty').value);
      const reason = document.getElementById('return-reason').value;
      const notes = document.getElementById('return-notes').value;
      
      if (!productName || !quantity || !reason) {
        return alert('⚠️ Remplir les champs requis');
      }

      await addReturn(productName, quantity, reason, notes);
      alert('✅ Retour enregistré');
      returnForm.reset();
      await renderReturns();
    });
  }

  // ==================== CREDITS EVENTS ====================
  
  const creditForm = document.getElementById('credit-form');
  if (creditForm) {
    creditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const clientId = document.getElementById('credit-client-select').value;
      const amount = Number(document.getElementById('credit-amount').value);
      const motif = document.getElementById('credit-motif').value;
      
      if (!clientId || !amount) {
        return alert('⚠️ Remplir les champs requis');
      }

      await addCredit(clientId, amount, motif);
      alert('✅ Crédit ajouté');
      creditForm.reset();
      await renderCredits();
    });
  }

  const useCreditForm = document.getElementById('use-credit-form');
  if (useCreditForm) {
    useCreditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const clientId = document.getElementById('use-credit-client').value;
      const amount = -Number(document.getElementById('credit-use-amount').value);
      
      if (!clientId || amount >= 0) {
        return alert('⚠️ Données invalides');
      }

      await addCredit(clientId, amount, 'Utilisation crédit');
      alert('✅ Crédit utilisé');
      useCreditForm.reset();
      await renderCredits();
    });
  }

  // ==================== ORDERS EVENTS ====================
  
  const orderForm = document.getElementById('order-form');
  if (orderForm) {
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const clientId = document.getElementById('order-client').value;
      const productId = document.getElementById('order-product').value;
      const quantity = Number(document.getElementById('order-qty').value);
      const deliveryDate = document.getElementById('order-date').value;
      const notes = document.getElementById('order-notes').value;
      
      if (!clientId || !productId || !quantity || !deliveryDate) {
        return alert('⚠️ Remplir les champs requis');
      }

      await createOrder(clientId, productId, quantity, deliveryDate, notes);
      alert('✅ Commande créée');
      orderForm.reset();
      await renderOrders();
    });
  }

  // Order status filter
  document.querySelectorAll('input[name="order-status"]').forEach(radio => {
    radio.addEventListener('change', renderOrders);
  });

  // ==================== PRODUCTS FORM ====================
  const productForm = document.getElementById('product-form');
  if (productForm) {
    productForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        name: document.getElementById('p-name').value.trim(),
        category: document.getElementById('p-category').value.trim(),
        sku: document.getElementById('p-sku').value.trim() || null,
        price: Number(document.getElementById('p-price').value),
        cost: Number(document.getElementById('p-cost').value),
        stock: Number(document.getElementById('p-stock').value),
        barcode: document.getElementById('p-barcode').value.trim()
      };
      await addOrUpdateProduct(data);
      productForm.reset();
      await renderProducts();
      alert('✅ Produit ajouté');
    });
  }

  // ==================== CLIENTS FORM ====================
  const clientForm = document.getElementById('client-form');
  if (clientForm) {
    clientForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        name: document.getElementById('c-name').value.trim(),
        phone: document.getElementById('c-phone').value.trim(),
        email: document.getElementById('c-email').value.trim(),
        address: document.getElementById('c-address').value.trim()
      };
      await addClient(data);
      clientForm.reset();
      await renderClients();
      alert('✅ Client créé');
    });
  }

  // ==================== SALES ACTION BUTTONS ====================
  
  // Nouveau (New sale)
  document.querySelector('.btn-new')?.addEventListener('click', () => {
    if (confirm('Démarrer une nouvelle vente ? Les articles actuels seront perdus.')) {
      window.currentCart = [];
      window.ticketNumber++;
      const cashInput = document.getElementById('cash-received');
      if (cashInput) cashInput.value = '0';
      updateTicketDisplay();
      alert('✅ Nouveau ticket créé');
    }
  });

  // Remise (Discount)
  document.querySelector('.btn-discount')?.addEventListener('click', () => {
    const input = document.getElementById('quick-discount');
    if (!input) return;
    input.focus();
    input.select();
  });

  const applyDiscountBtn = document.getElementById('apply-discount');
  if (applyDiscountBtn) {
    applyDiscountBtn.addEventListener('click', applyQuickDiscountToLastItem);
  }

  const quickDiscountInput = document.getElementById('quick-discount');
  if (quickDiscountInput) {
    quickDiscountInput.addEventListener('input', () => {
      const normalized = normalizeCashInputToHundred(quickDiscountInput.value);
      quickDiscountInput.value = String(normalized);
    });
    quickDiscountInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyQuickDiscountToLastItem();
      }
    });
  }

  // Client
  document.querySelector('.btn-client')?.addEventListener('click', async () => {
    const clients = await listClients();
    if (clients.length === 0) {
      alert('⚠️ Aucun client créé');
      return;
    }
    const selectEl = document.getElementById('sale-client');
    if (!selectEl) return;

    if (clients.length === 1) {
      selectEl.value = clients[0]._id;
      alert(`✅ Client sélectionné: ${clients[0].name}`);
      return;
    }

    selectEl.focus();
    selectEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    alert('ℹ️ Choisissez le client dans la liste à droite du ticket');
  });

  // Imprimer (Print)
  document.querySelector('.btn-print')?.addEventListener('click', () => {
    if (window.currentCart.length === 0) {
      alert('⚠️ Le panier est vide');
      return;
    }
    // Delegate printing to the operating system print dialog.
    window.print();
  });

  renderUserArea();
  updateNavigation();
  syncPaymentInputsWithMethod();
  showTab('auth');
});

// ==================== ADDITIONAL FUNCTIONS ====================
async function showDailyReport() {
  const report = await generateDailyReport();
  
  const reportHTML = `
    <div class="report-container">
      <div class="report-header">
        <h2>📅 Rapport Quotidien</h2>
        <p>${report.date}</p>
      </div>
      
      <div class="report-stats">
        <div class="report-stat">
          <span class="report-label">Transactions</span>
          <span class="report-value">${report.transactions}</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Quantités vendues</span>
          <span class="report-value">${report.totalQty} unités</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Montant total</span>
          <span class="report-value success">${Number(report.totalAmount).toLocaleString('fr-FR')} Ar</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Coût total</span>
          <span class="report-value">${Number(report.totalCost).toLocaleString('fr-FR')} Ar</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Profit</span>
          <span class="report-value success" style="color: #34a853;">${Number(report.profit).toLocaleString('fr-FR')} Ar</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Marge</span>
          <span class="report-value">${report.profitMargin}%</span>
        </div>
      </div>
      
      <div class="report-actions">
        <button class="primary" onclick="exportReport('daily')">📥 Exporter PDF</button>
        <button class="secondary" onclick="printReport('daily')">🖨️ Imprimer</button>
      </div>
    </div>
  `;
  
  const modal = document.createElement('div');
  modal.className = 'modal show';
  modal.innerHTML = `
    <div class="modal-content">
      ${reportHTML}
      <button class="secondary" onclick="this.closest('.modal').remove()" style="margin-top: 16px; width: 100%;">Fermer</button>
    </div>
  `;
  document.body.appendChild(modal);
}

async function showMonthlyReport() {
  const sales = await listSales(30);
  const totalAmount = sales.reduce((s, i) => s + i.amount, 0);
  const products = await listProducts();
  const totalCost = sales.reduce((sum, sale) => {
    const product = products.find(p => p._id === sale.productId);
    return sum + (product?.cost || 0) * sale.qty;
  }, 0);
  
  const profit = totalAmount - totalCost;
  const margin = totalAmount > 0 ? (((totalAmount - totalCost) / totalAmount) * 100).toFixed(1) : 0;
  const avgPerDay = sales.length > 0 ? (totalAmount / 30).toFixed(0) : 0;
  
  const reportHTML = `
    <div class="report-container">
      <div class="report-header">
        <h2>📅 Rapport Mensuel</h2>
        <p>Derniers 30 jours</p>
      </div>
      
      <div class="report-stats">
        <div class="report-stat">
          <span class="report-label">Transactions</span>
          <span class="report-value">${sales.length}</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Montant total</span>
          <span class="report-value success">${Number(totalAmount).toLocaleString('fr-FR')} Ar</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Coût total</span>
          <span class="report-value">${Number(totalCost).toLocaleString('fr-FR')} Ar</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Profit</span>
          <span class="report-value success" style="color: #34a853;">${Number(profit).toLocaleString('fr-FR')} Ar</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Marge moyenne</span>
          <span class="report-value">${margin}%</span>
        </div>
        <div class="report-stat">
          <span class="report-label">Moyenne par jour</span>
          <span class="report-value">${Number(avgPerDay).toLocaleString('fr-FR')} Ar</span>
        </div>
      </div>
      
      <div class="report-actions">
        <button class="primary" onclick="exportReport('monthly')">📥 Exporter PDF</button>
        <button class="secondary" onclick="printReport('monthly')">🖨️ Imprimer</button>
      </div>
    </div>
  `;
  
  const modal = document.createElement('div');
  modal.className = 'modal show';
  modal.innerHTML = `
    <div class="modal-content">
      ${reportHTML}
      <button class="secondary" onclick="this.closest('.modal').remove()" style="margin-top: 16px; width: 100%;">Fermer</button>
    </div>
  `;
  document.body.appendChild(modal);
}

function exportReport(type) {
  alert('📥 Export PDF - Fonctionnalité en cours de développement');
}

function printReport(type) {
  // Delegate printing to the operating system print dialog.
  window.print();
}

async function exportDB() {
  const all = await db.allDocs({ include_docs: true });
  const json = JSON.stringify(all.rows.map(r => r.doc), null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pos_pro_export_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  alert('✅ Base de données exportée');
}

async function importDB(file) {
  const text = await file.text();
  const docs = JSON.parse(text);
  await db.bulkDocs(docs.map(d => { delete d._rev; return d; }));
  alert('✅ Import terminé');
  await loadAll();
}

function syncDatabase() {
  const remoteUrl = document.getElementById('sync-url').value.trim();
  if (!remoteUrl) return alert('⚠️ Veuillez entrer une URL CouchDB');
  
  const remote = new PouchDB(remoteUrl);
  db.sync(remote, { live: true, retry: true })
    .on('complete', () => alert('✅ Synchronisation complétée'))
    .on('error', e => alert('❌ Erreur de synchronisation: ' + e.message));
  alert('🔄 Synchronisation lancée (mode live)');
}

// ==================== (Obsolete code removed - using modern cart system above) ====================

// ==================== RETURNS SYSTEM ====================
async function addReturn(productName, quantity, reason, notes) {
  if (!checkPermission('sales')) return null;

  const products = await listProducts();
  const product = products.find(p => p.name === productName);
  
  if (!product) return null;

  // Restaurer le stock
  product.stock += quantity;
  await db.put(product);

  const returnDoc = {
    _id: 'return:' + Date.now(),
    type: 'return',
    productName,
    quantity,
    amount: product.price * quantity,
    reason,
    notes,
    date: new Date().toISOString(),
    user: currentUser?.username
  };

  await db.put(returnDoc);
  await logAudit('RETURN', `Retour: ${productName} x${quantity} (${reason})`);
  return returnDoc;
}

async function renderReturns() {
  const all = await db.allDocs({ include_docs: true });
  const returns = all.rows.map(r => r.doc).filter(d => d.type === 'return');
  
  const tbody = document.querySelector('#returns-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  for (const ret of returns.slice(-20)) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${new Date(ret.date).toLocaleDateString()}</td>
      <td>-</td>
      <td>${ret.productName}</td>
      <td>${ret.quantity}</td>
      <td>${ret.amount}</td>
      <td>${ret.reason}</td>
      <td><span style="background: #e3f2fd; padding: 4px 8px; border-radius: 4px;">Complété</span></td>
    `;
    tbody.appendChild(tr);
  }
}

// ==================== CREDIT SYSTEM ====================
async function addCredit(clientId, amount, motif) {
  if (!checkPermission('sales')) return null;

  const creditDoc = {
    _id: 'credit:' + Date.now(),
    type: 'credit',
    clientId,
    amount,
    motif,
    date: new Date().toISOString(),
    user: currentUser?.username
  };

  await db.put(creditDoc);
  await logAudit('CREDIT_ADDED', `Crédit +${amount} Ar`);
  return creditDoc;
}

async function getClientCredit(clientId) {
  const all = await db.allDocs({ include_docs: true });
  const credits = all.rows.map(r => r.doc).filter(d => d.type === 'credit' && d.clientId === clientId);
  
  let balance = 0;
  for (const c of credits) {
    if (c.amount > 0) balance += c.amount; // Ajouter crédit
    else balance += c.amount; // Retirer crédit
  }

  return balance;
}

async function renderCredits() {
  const all = await db.allDocs({ include_docs: true });
  const credits = all.rows.map(r => r.doc).filter(d => d.type === 'credit');
  
  const tbody = document.querySelector('#credits-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  for (const c of credits.slice(-20)) {
    const client = await db.get(c.clientId).catch(() => ({ username: 'Unknown' }));
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${new Date(c.date).toLocaleDateString()}</td>
      <td>${client.name || 'N/A'}</td>
      <td>${c.amount > 0 ? 'Crédit' : 'Utilisation'}</td>
      <td>${Math.abs(c.amount)}</td>
      <td>-</td>
      <td>${c.motif || '-'}</td>
    `;
    tbody.appendChild(tr);
  }
}

// ==================== ORDERS SYSTEM ====================
async function createOrder(clientId, productId, quantity, deliveryDate, notes) {
  if (!checkPermission('sales')) return null;

  const product = await db.get(productId);
  const total = product.price * quantity;

  const orderDoc = {
    _id: 'order:' + Date.now(),
    type: 'order',
    clientId,
    productId,
    productName: product.name,
    quantity,
    unitPrice: product.price,
    total,
    deliveryDate,
    notes,
    status: 'pending',
    createdAt: new Date().toISOString(),
    user: currentUser?.username
  };

  await db.put(orderDoc);
  await logAudit('ORDER_CREATED', `Commande: ${product.name} x${quantity}`);
  return orderDoc;
}

async function updateOrderStatus(orderId, newStatus) {
  const order = await db.get(orderId);
  order.status = newStatus;
  await db.put(order);
  await logAudit('ORDER_STATUS', `Statut changé: ${newStatus}`);
}

async function renderOrders() {
  const all = await db.allDocs({ include_docs: true });
  let orders = all.rows.map(r => r.doc).filter(d => d.type === 'order');
  
  const statusFilter = document.querySelector('input[name="order-status"]:checked')?.value;
  if (statusFilter && statusFilter !== 'all') {
    orders = orders.filter(o => o.status === statusFilter);
  }

  const tbody = document.querySelector('#orders-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  for (const o of orders) {
    const client = await db.get(o.clientId).catch(() => ({ name: 'Unknown' }));
    const statusBadge = {
      pending: '⏳ En attente',
      confirmed: '✅ Confirmée',
      delivered: '📦 Livrée',
      cancelled: '❌ Annulée'
    }[o.status];

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${o._id.slice(6, 14)}</td>
      <td>${client.name}</td>
      <td>${o.productName}</td>
      <td>${o.quantity}</td>
      <td>${o.total}</td>
      <td>${new Date(o.deliveryDate).toLocaleDateString()}</td>
      <td>${statusBadge}</td>
      <td>
        <select onchange="updateOrderStatus('${o._id}', this.value)" style="padding: 4px;">
          <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Attente</option>
          <option value="confirmed" ${o.status === 'confirmed' ? 'selected' : ''}>Confirmée</option>
          <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Livrée</option>
          <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Annulée</option>
        </select>
      </td>
    `;
    tbody.appendChild(tr);
  }
}
async function loadAll() {
  if (!currentUser) return;
  
  await renderDashboard();
  await renderProducts();
  await renderSales();
  await renderSalesProducts();
  await renderStock();
  await renderClients();
  await renderReturns();
  await renderCredits();
  await renderOrders();
  await renderSalesLog();
  await populateSelects();
  
  if (currentUser.role === 'admin') {
    await renderUserManagement();
  }
}

async function populateSelects() {
  const clients = await listClients();
  const products = await listProducts();

  // Credit client select
  const creditClientSelect = document.getElementById('credit-client-select');
  if (creditClientSelect) {
    creditClientSelect.innerHTML = '<option value="">— Sélectionner client —</option>';
    clients.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c._id;
      opt.textContent = c.name;
      creditClientSelect.appendChild(opt);
    });
  }

  // Use credit client select
  const useCreditClient = document.getElementById('use-credit-client');
  if (useCreditClient) {
    useCreditClient.innerHTML = '<option value="">— Sélectionner client —</option>';
    for (const c of clients) {
      const balance = await getClientCredit(c._id);
      const opt = document.createElement('option');
      opt.value = c._id;
      opt.textContent = `${c.name} (Crédit: ${balance} Ar)`;
      useCreditClient.appendChild(opt);
    }
  }

  // Order client select
  const orderClient = document.getElementById('order-client');
  if (orderClient) {
    orderClient.innerHTML = '<option value="">— Sélectionner client —</option>';
    clients.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c._id;
      opt.textContent = c.name;
      orderClient.appendChild(opt);
    });
  }

  // Order product select
  const orderProduct = document.getElementById('order-product');
  if (orderProduct) {
    orderProduct.innerHTML = '<option value="">— Sélectionner produit —</option>';
    products.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p._id;
      opt.textContent = `${p.name} (${p.price} Ar)`;
      orderProduct.appendChild(opt);
    });
  }

  // Credit client (sale)
  const creditClient = document.getElementById('credit-client');
  if (creditClient) {
    creditClient.innerHTML = '<option value="">— Aucun —</option>';
    clients.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c._id;
      opt.textContent = c.name;
      creditClient.appendChild(opt);
    });
  }
}
