// --------------------------
// Config & State
// --------------------------
const XML_PATH = 'books.xml';
let BOOKS = [];
let CART = []; // {id, title, price, qty}

// --------------------------
// Utils
// --------------------------
const $ = (sel) => document.querySelector(sel);
const formatMoney = (n) => (Math.round(n * 100) / 100).toFixed(2);

// --------------------------
// Load XML (AJAX)
// --------------------------
async function loadBooks() {
  try {
    const res = await fetch(XML_PATH);
    if (!res.ok) throw new Error(`Failed to load XML: ${res.status}`);
    const xmlText = await res.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'application/xml');

    // Handle XML parsing errors
    const parserError = xmlDoc.querySelector('parsererror');
    if (parserError) {
      console.error('XML Parse Error:', parserError.textContent);
      alert('Error parsing books.xml. Validate your XML and try again.');
      return;
    }
BOOKS = [...xmlDoc.querySelectorAll('book')].map((b) => ({
      id: b.getAttribute('id'),
      title: b.querySelector('title')?.textContent?.trim() || 'Untitled',
      author: b.querySelector('author')?.textContent?.trim() || 'Unknown',
      category: b.querySelector('category')?.textContent?.trim() || '',
      price: parseFloat(b.querySelector('price')?.textContent || '0'),
      year: parseInt(b.querySelector('year')?.textContent || '0', 10),
      isbn: b.querySelector('isbn')?.textContent?.trim() || '',
      cover: b.querySelector('cover')?.textContent?.trim() || ''
    }));

    renderBooks(BOOKS);
  } catch (err) {
    console.error(err);
    alert('Could not load books.xml. Run using Live Server or check file path.');
  }
}

// --------------------------
// Rendering
// --------------------------
function renderBooks(list) {
  const container = $('#booksList');
  if (!list.length) {
    container.innerHTML = `<p>No books found. Try clearing filters or search.</p>`;
    return;
  }

  container.innerHTML = list.map(book => `
    <article class="book-card" data-id="${book.id}">
      <img class="book-cover" src="${book.cover}" alt="Cover of ${book.title}" onerror="this.src='https://via.placeholder.com/400x300?text=No+Cover'"/>
      <div class="book-body">
        <div class="book-title">${book.title}</div>
        <div class="book-author">by ${book.author}</div>
        <div class="book-meta">${book.category} • ${book.year}</div>
        <div class="book-price">$${formatMoney(book.price)}</div>
        <div class="card-actions">
          <button class="button primary" onclick="addToCart('${book.id}')">Add to Cart</button>
          <button class="button" onclick="viewDetails('${book.id}')">Details</button>
        </div>
      </div>
    </article>
  `).join('');
}

function viewDetails(id) {
const b = BOOKS.find(x => x.id === id);
  if (!b) return;
  alert(`${b.title}\nAuthor: ${b.author}\nCategory: ${b.category}\nYear: ${b.year}\nPrice: $${formatMoney(b.price)}\nISBN: ${b.isbn}`);
}

// --------------------------
// Search, Filter, Sort
// --------------------------
function applyFilters() {
  const q = $('#searchInput').value.trim().toLowerCase();
  const cat = $('#categoryFilter').value;
  const sort = $('#sortSelect').value;

  let list = BOOKS.filter(b =>
    (!cat || b.category === cat) &&
    (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
  );

  if (sort === 'priceAsc') list.sort((a, b) => a.price - b.price);
  if (sort === 'priceDesc') list.sort((a, b) => b.price - a.price);
  if (sort === 'yearDesc') list.sort((a, b) => b.year - a.year);
  if (sort === 'yearAsc') list.sort((a, b) => a.year - b.year);

  renderBooks(list);
}

['searchInput','categoryFilter','sortSelect'].forEach(id => {
  document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById(id);
    el && el.addEventListener('input', applyFilters);
    el && el.addEventListener('change', applyFilters);
  });
});

// --------------------------
// Cart + Local Storage
// --------------------------
const CART_KEY = 'bookstore_cart';

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(CART));
  updateCartBadge();
}

function loadCart() {
  const raw = localStorage.getItem(CART_KEY);
  CART = raw ? JSON.parse(raw) : [];
  updateCartBadge();
}

function updateCartBadge() {
  $('#cartCount').textContent = CART.reduce((sum, item) => sum + item.qty, 0);
}

function addToCart(id) {
  const b = BOOKS.find(x => x.id === id);
  if (!b) return;

  const existing = CART.find(x => x.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    CART.push({ id: b.id, title: b.title, price: b.price, qty: 1 });
  }
  saveCart();
}

function removeFromCart(id) {
CART = CART.filter(x => x.id !== id);
  saveCart();
  renderCart();
}

function changeQty(id, delta) {
  const item = CART.find(x => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  else saveCart(), renderCart();
}

function cartTotal() {
  return CART.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function renderCart() {
  const container = $('#cartItems');
  if (!CART.length) {
    container.innerHTML = `<p>Your cart is empty.</p>`;
  } else {
    container.innerHTML = CART.map(item => `
      <div class="cart-item">
        <div class="cart-item-title">${item.title}</div>
        <div>$${formatMoney(item.price)} × ${item.qty}</div>
        <div>$${formatMoney(item.price * item.qty)}</div>
        <div class="cart-item-actions">
          <button class="button" onclick="changeQty('${item.id}', 1)">+</button>
          <button class="button" onclick="changeQty('${item.id}', -1)">−</button>
          <button class="button danger" onclick="removeFromCart('${item.id}')">Remove</button>
        </div>
      </div>
`).join('');
  }
  $('#cartTotal').textContent = formatMoney(cartTotal());
}

// --------------------------
// Modal Controls
// --------------------------
function openCart() {
  const modal = $('#cartModal');
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  renderCart();
}
function closeCart() {
  const modal = $('#cartModal');
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
}

document.addEventListener('DOMContentLoaded', () => {
  $('#viewCartBtn').addEventListener('click', openCart);
  $('#closeCartBtn').addEventListener('click', closeCart);
  $('#clearCartBtn').addEventListener('click', () => {
    if (confirm('Clear cart?')) { CART = []; saveCart(); renderCart(); }
  });
  $('#checkoutBtn').addEventListener('click', () => {
    alert('Checkout not implemented. This is a demo.');
  });

  loadCart();
  loadBooks();
});
