/* ============================================================
   LUMI DRESS - 全端前端 PWA 主應用邏輯（示範原型・CSP 安全強化版）
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    products: 'lumi_dress_products_v1-photo-v4',
    cart: 'lumi_dress_cart_v1',
    wishlist: 'lumi_dress_wishlist_v1',
    orders: 'lumi_dress_orders_v1',
    member: 'lumi_dress_member_v1',
    coupon: 'lumi_dress_coupon_v1'
  };

  const FREE_SHIPPING_THRESHOLD = 2000;
  const BASE_SHIPPING_FEE = 80;

  const ALLOWED_IMAGES = new Set([
    './assets/hero-lookbook.svg',
    './assets/prod-satin-bow.jpg',
    './assets/prod-lace-puff.jpg',
    './assets/prod-floral-tea.jpg',
    './assets/prod-knit-dress.jpg',
    './assets/prod-cardigan.svg',
    './assets/prod-pleated-skirt.svg',
    './assets/prod-blouse.svg',
    './assets/prod-accessory.svg',
    './icon-192.png',
    './icon-512.png'
  ]);

  const ORDER_STATUS_META = {
    pending: { label: '示範待出貨', cls: 'status-pending' },
    shipping: { label: '示範配送中', cls: 'status-shipping' },
    done: { label: '示範已完成', cls: 'status-done' },
    cancelled: { label: '示範已取消', cls: 'status-cancelled' }
  };

  const state = {
    route: 'home',
    lastAnimatedRouteKey: '',
    productId: null,
    selectedCategory: 'all',
    searchQuery: '',
    sortBy: 'featured',
    orderFilter: 'all',
    adminSearchQuery: '',
    detailColorIdx: 0,
    detailSizeIdx: 0,
    showSizeGuide: false,
    deferredInstallPrompt: null,
    swReady: false,
    cachedAssetCount: 0,
    products: [],
    cart: [],
    wishlist: [],
    orders: [],
    member: null,
    appliedCouponCode: ''
  };

  /* -------------------- Security & Sanitizers -------------------- */
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return clone(fallback);
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : clone(fallback);
    } catch (e) {
      return clone(fallback);
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Ignore storage quota errors in restricted modes
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeHexColor(hex) {
    const clean = String(hex || '').trim();
    return /^#[0-9a-fA-F]{3,6}$/.test(clean) ? clean : '#E8BFC2';
  }

  function sanitizeAssetImage(path) {
    const clean = String(path || '').trim();
    return (ALLOWED_IMAGES.has(clean) || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(clean)) ? clean : './assets/prod-satin-bow.jpg';
  }

  function sanitizeCssFilter(filter) {
    const clean = String(filter || 'none').trim();
    if (clean === 'none') return 'none';
    return /^[a-zA-Z0-9\s().,%-]+$/.test(clean) ? clean : 'none';
  }

  function formatNT(amount) {
    return 'NT$' + Number(amount || 0).toLocaleString('zh-TW');
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = '0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 2400);
  }

  window.addEventListener('storage', (e)=>{if(Object.values(STORAGE_KEYS).includes(e.key)){initState();render(true);}});
  /* -------------------- State Initialization -------------------- */
  function initState() {
    const loadedProducts = loadJSON(STORAGE_KEYS.products, window.LUMI_DEFAULT_PRODUCTS);
    state.products = Array.isArray(loadedProducts) ? loadedProducts : clone(window.LUMI_DEFAULT_PRODUCTS);
    const loadedCart = loadJSON(STORAGE_KEYS.cart, []);
    state.cart = Array.isArray(loadedCart) ? loadedCart : [];
    const loadedWishlist = loadJSON(STORAGE_KEYS.wishlist, ['ld-001', 'ld-002']);
    state.wishlist = Array.isArray(loadedWishlist) ? loadedWishlist : ['ld-001', 'ld-002'];
    const loadedOrders = loadJSON(STORAGE_KEYS.orders, window.LUMI_DEFAULT_ORDERS);
    state.orders = Array.isArray(loadedOrders) ? loadedOrders : clone(window.LUMI_DEFAULT_ORDERS);
    state.member = loadJSON(STORAGE_KEYS.member, window.LUMI_DEFAULT_MEMBER);
    state.appliedCouponCode = localStorage.getItem(STORAGE_KEYS.coupon) || '';
  }

  function persistAll() {
    saveJSON(STORAGE_KEYS.products, state.products);
    saveJSON(STORAGE_KEYS.cart, state.cart);
    saveJSON(STORAGE_KEYS.wishlist, state.wishlist);
    saveJSON(STORAGE_KEYS.orders, state.orders);
    saveJSON(STORAGE_KEYS.member, state.member);
    try {
      localStorage.setItem(STORAGE_KEYS.coupon, state.appliedCouponCode || '');
    } catch (e) {
      // Ignore storage error
    }
  }

  /* -------------------- Pricing & Coupons -------------------- */
  function calculateCartSummary() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const baseShipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : BASE_SHIPPING_FEE;
    let shipping = baseShipping;
    let discount = 0;
    let couponNote = '';
    let activeCoupon = null;

    if (state.appliedCouponCode && subtotal > 0) {
      const found = window.LUMI_DEMO_COUPONS.find(
        (c) => c.code.toUpperCase() === state.appliedCouponCode.toUpperCase()
      );
      if (found) {
        if (subtotal < found.minSpend) {
          couponNote = `需消費滿 ${formatNT(found.minSpend)} 方可折抵（目前差 ${formatNT(found.minSpend - subtotal)}）`;
        } else {
          activeCoupon = found;
          if (found.type === 'fixed') {
            discount = Math.min(found.value, subtotal);
            couponNote = `已套用示範優惠碼 ${found.code}：折抵 ${formatNT(discount)}`;
          } else if (found.type === 'percent') {
            discount = Math.min(Math.round(subtotal * found.value), found.maxDiscount || subtotal);
            couponNote = `已套用示範優惠碼 ${found.code}：85 折現省 ${formatNT(discount)}`;
          } else if (found.type === 'freeship') {
            if (baseShipping === 0) {
              discount = 0;
              couponNote = `目前已達 NT$2,000 示範免運，${found.code} 不重複折抵`;
            } else {
              discount = baseShipping;
              shipping = 0;
              couponNote = `已套用示範免運券 ${found.code}：折抵運費 ${formatNT(discount)}`;
            }
          }
        }
      }
    }

    const total = Math.max(0, subtotal + shipping - (activeCoupon && activeCoupon.type === 'freeship' ? 0 : discount));
    return {
      subtotal,
      totalCount,
      shipping,
      discount,
      total,
      activeCoupon,
      couponNote,
      freeShippingRemaining: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
    };
  }

  /* -------------------- Routing -------------------- */
  function parseHash() {
    const raw = (window.location.hash || '#home').replace(/^#/, '');
    if (raw.startsWith('product/')) {
      const id = raw.slice('product/'.length);
      const exists = state.products.some((p) => p.id === id);
      if (exists) {
        state.route = 'product';
        if (state.productId !== id) {
          state.productId = id;
          state.detailColorIdx = 0;
          state.detailSizeIdx = 0;
          state.showSizeGuide = false;
        }
        return;
      }
    }
    const valid = ['home', 'catalog', 'wishlist', 'orders', 'member', 'admin'];
    state.route = valid.includes(raw) ? raw : 'home';
    state.productId = null;
  }

  function navigate(route, extra) {
    if (route === 'catalog' && extra && extra.category) {
      state.selectedCategory = extra.category;
    }
    const targetHash = route === 'product' && extra && extra.id ? `#product/${extra.id}` : `#${route}`;
    if (window.location.hash === targetHash) {
      parseHash();
      render();
    } else {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* -------------------- Badges & Navigation Highlight -------------------- */
  function updateHeaderBadges() {
    const cartCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const wishCount = state.wishlist.filter((id) => state.products.some((p) => p.id === id && p.active)).length;

    const cartBadge = document.getElementById('cartBadge');
    const wishBadge = document.getElementById('wishlistBadge');

    if (cartBadge) {
      cartBadge.textContent = String(cartCount);
      cartBadge.classList.toggle('hidden', cartCount === 0);
    }
    if (wishBadge) {
      wishBadge.textContent = String(wishCount);
      wishBadge.classList.toggle('hidden', wishCount === 0);
    }

    document.querySelectorAll('[data-action="navigate"][data-route]').forEach((el) => {
      if (el.classList.contains('nav-link') || el.classList.contains('bottom-nav-item')) {
        const r = el.getAttribute('data-route');
        const isCurrent = state.route === r || (state.route === 'product' && r === 'catalog');
        el.classList.toggle('active', isCurrent);
      }
    });
  }

  /* -------------------- Product Card Renderer -------------------- */
  function renderProductCard(product) {
    const isFav = state.wishlist.includes(product.id);
    const catLabel = window.LUMI_CATEGORY_NAMES[product.category] || '精選服飾';
    const swatches = (product.colors || [])
      .slice(0, 4)
      .map((c) => `<span class="swatch-dot-sm" style="background:${sanitizeHexColor(c.hex)}" title="${escapeHtml(c.name)}"></span>`)
      .join('');

    const outOfStock = Number(product.stock) <= 0;
    const safeId = escapeHtml(product.id);

    return `
      <article class="product-card" data-product-id="${safeId}">
        <div class="product-thumb-wrap" data-action="view-product" data-id="${safeId}">
          <img src="${sanitizeAssetImage(product.image)}" alt="${escapeHtml(product.name)}" class="product-thumb" loading="lazy">
          ${product.tag ? `<span class="product-tag">${escapeHtml(product.tag)}</span>` : ''}
          <button
            type="button"
            class="fav-float-btn ${isFav ? 'active' : ''}"
            data-action="toggle-wishlist"
            data-id="${safeId}"
            aria-label="${isFav ? '取消收藏' : '加入收藏'}"
            title="${isFav ? '已收藏' : '加入收藏'}"
          >${isFav ? '♥' : '♡'}</button>
        </div>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(catLabel)} · 預購測試</div>
          <h3 class="product-title" data-action="view-product" data-id="${safeId}">${escapeHtml(product.name)}</h3>
          <div class="swatch-preview-row">${swatches}</div>
          <div class="product-price-row">
            <span class="price-now">${formatNT(product.price)}</span>
            ${product.originalPrice > product.price ? `<span class="price-orig">${formatNT(product.originalPrice)}</span>` : ''}
          </div>
          <div class="card-quick-actions">
            <button type="button" class="btn btn-secondary" data-action="view-product" data-id="${safeId}">選色/尺寸</button>
            <button type="button" class="btn btn-primary" ${outOfStock ? 'disabled' : ''} data-action="quick-add" data-id="${safeId}">
              ${outOfStock ? '已售完' : '加入購物袋'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* -------------------- Page Views -------------------- */
  function renderHomeView() {
    const activeProducts = state.products.filter((p) => p.active);
    const featured = activeProducts.filter((p) => p.featured).slice(0, 4);
    const newArrivals = activeProducts.slice(0, 8);

    const catTiles = window.LUMI_CATEGORIES.map((cat) => {
      const count = cat.id === 'all'
        ? activeProducts.length
        : activeProducts.filter((p) => p.category === cat.id).length;
      return `
        <button type="button" class="cat-tile" data-action="navigate" data-route="catalog" data-category="${escapeHtml(cat.id)}">
          <span class="cat-emoji">${cat.emoji}</span>
          <span class="cat-label">${escapeHtml(cat.label)}</span>
          <span class="cat-count">${count} 款示範</span>
        </button>
      `;
    }).join('');

    return `
      <section class="hero-section">
        <div class="hero-content">
          <span class="hero-eyebrow">✿ KOREAN SWEET ATELIER · 2026 LOOKBOOK</span>
          <h1 class="hero-title">LUMI DRESS</h1>
          <p class="hero-slogan">讓每一天，都穿出自己的甜美。</p>
          <p class="hero-desc">以柔和霧粉、溫潤奶油白與玫瑰棕調性，打造專屬於韓系溫柔系女孩的洋裝與日常穿搭。支援一鍵手機安裝與離線瀏覽（全站為示範原型資料）。</p>
          <div class="hero-cta-group">
            <button type="button" class="btn btn-primary" data-action="navigate" data-route="catalog">探索最新洋裝</button>
            <button type="button" class="btn btn-secondary" data-action="open-install">手機安裝 PWA</button>
            <button type="button" class="btn btn-outline" data-action="navigate" data-route="member">會員與優惠券</button>
          </div>
        </div>
        <div class="hero-media">
          <img src="./assets/hero-lookbook.svg" alt="LUMI DRESS 韓系甜美洋裝展示視覺">
          <div class="hero-media-badge">
            <img src="./icon-192.png" alt="LUMI DRESS 品牌徽章">
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--rose-dark);">早春甜美示範系列</div>
              <div style="font-size:11px;color:var(--rose-muted);">滿 NT$2,000 示範免運｜輸入 LUMI100 再折百</div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="快速商品分類">
        <div class="section-header">
          <div>
            <div class="section-eyebrow">CATEGORIES</div>
            <h2 class="section-title">精選穿搭分類</h2>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="navigate" data-route="catalog">瀏覽全部 →</button>
        </div>
        <div class="category-strip">${catTiles}</div>
      </section>

      <section aria-label="主打推薦">
        <div class="section-header">
          <div>
            <div class="section-eyebrow">SIGNATURE PICKS</div>
            <h2 class="section-title">本季人氣示範款</h2>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="navigate" data-route="catalog">搜尋與篩選 →</button>
        </div>
        <div class="product-grid">
          ${(featured.length ? featured : newArrivals.slice(0, 4)).map(renderProductCard).join('')}
        </div>
      </section>

      <section aria-label="全館商品預覽" style="margin-top:36px;">
        <div class="section-header">
          <div>
            <div class="section-eyebrow">NEW ARRIVALS</div>
            <h2 class="section-title">韓系溫柔新品一覽</h2>
          </div>
          <span class="prototype-tag">示範目錄・NT$ 標價</span>
        </div>
        <div class="product-grid">
          ${newArrivals.map(renderProductCard).join('')}
        </div>
      </section>

      <section class="brand-story-card" aria-label="品牌故事與系統說明">
        <img src="./icon-512.png" alt="LUMI DRESS 經典緞帶櫻花標誌" class="brand-story-emblem">
        <div>
          <div class="section-eyebrow">ABOUT LUMI DRESS</div>
          <h2 class="section-title" style="margin-bottom:8px;">溫柔但不失態度的韓系日常美學</h2>
          <p style="margin:0;font-size:14px;color:var(--rose-muted);">LUMI DRESS 誕生於對「日常儀式感」的喜愛——不需要等到特別節日，一件剪裁恰到好處的霧粉洋裝或奶油針織，就能讓平凡的一天閃閃發亮。</p>
          <div class="brand-pillars">
            <div class="pillar-card">
              <strong>📱 PWA 離線可逛</strong>
              <div style="color:var(--rose-muted);margin-top:4px;">支援加入手機主畫面與 Service Worker 離線快取。</div>
            </div>
            <div class="pillar-card">
              <strong>🎟️ 示範優惠券</strong>
              <div style="color:var(--rose-muted);margin-top:4px;">購物車支援 <code>LUMI100</code>、<code>SWEET15</code>、<code>FREESHIP</code> 折扣模擬。</div>
            </div>
            <div class="pillar-card">
              <strong>🔒 零個資零金流</strong>
              <div style="color:var(--rose-muted);margin-top:4px;">會員、訂單與商品後台皆為純本機原型，絕無付費 API。</div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function getFilteredProducts() {
    const query = state.searchQuery.trim().toLowerCase();
    let list = state.products.filter((p) => p.active);

    if (state.selectedCategory !== 'all') {
      list = list.filter((p) => p.category === state.selectedCategory);
    }

    if (query) {
      list = list.filter((p) => {
        const colorsText = (p.colors || []).map((c) => c.name).join(' ');
        const catText = window.LUMI_CATEGORY_NAMES[p.category] || '';
        const haystack = [p.name, p.subtitle, p.tag, p.description, p.material, colorsText, catText, p.sku]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      });
    }

    if (state.sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sortBy === 'newest') {
      list = [...list].reverse();
    } else {
      list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return list;
  }

  function renderCatalogView() {
    const list = getFilteredProducts();
    const categoryPills = window.LUMI_CATEGORIES.map((cat) => `
      <button
        type="button"
        class="pill-btn ${state.selectedCategory === cat.id ? 'active' : ''}"
        data-action="set-category"
        data-category="${escapeHtml(cat.id)}"
      >${cat.emoji} ${escapeHtml(cat.label)}</button>
    `).join('');

    return `
      <div class="section-header">
        <div>
          <div class="section-eyebrow">COLLECTION</div>
          <h1 class="section-title">商品分類與搜尋</h1>
        </div>
        <span class="prototype-tag">共 ${list.length} 件示範商品</span>
      </div>

      <div class="catalog-toolbar">
        <div class="search-row">
          <div class="search-input-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35" stroke-linecap="round"/></svg>
            <input
              type="search"
              id="catalogSearchInput"
              class="input-control"
              placeholder="搜尋洋裝、蝴蝶結、碎花、霧粉色、針織..."
              value="${escapeHtml(state.searchQuery)}"
              data-input-action="catalog-search"
            >
            ${state.searchQuery ? `<button type="button" class="clear-search-btn" data-action="clear-search" aria-label="清除搜尋">✕</button>` : ''}
          </div>
          <div style="min-width:170px;">
            <select class="select-control" aria-label="商品排序方式" data-change-action="catalog-sort">
              <option value="featured" ${state.sortBy === 'featured' ? 'selected' : ''}>推薦精選排序</option>
              <option value="price-asc" ${state.sortBy === 'price-asc' ? 'selected' : ''}>價格：低到高</option>
              <option value="price-desc" ${state.sortBy === 'price-desc' ? 'selected' : ''}>價格：高到低</option>
              <option value="newest" ${state.sortBy === 'newest' ? 'selected' : ''}>最新上架優先</option>
            </select>
          </div>
        </div>
        <div class="filter-pills" role="tablist" aria-label="商品分類篩選">${categoryPills}</div>
      </div>

      ${list.length ? `
        <div class="product-grid">${list.map(renderProductCard).join('')}</div>
      ` : `
        <div class="empty-state">
          <div style="font-size:38px;margin-bottom:8px;">🎀</div>
          <h3 style="margin:0 0 6px;">找不到符合條件的示範商品</h3>
          <p style="margin:0 0 18px;font-size:14px;color:var(--rose-muted);">試試看其他關鍵字，或重設分類與搜尋條件。</p>
          <button type="button" class="btn btn-primary" data-action="reset-catalog">查看全館商品</button>
        </div>
      `}
    `;
  }

  function renderProductDetailView() {
    const product = state.products.find((p) => p.id === state.productId);
    if (!product) {
      return `
        <div class="empty-state">
          <h3>找不到此示範商品</h3>
          <button type="button" class="btn btn-primary" data-action="navigate" data-route="catalog">返回商品列表</button>
        </div>
      `;
    }

    const colors = product.colors && product.colors.length ? product.colors : [{ name: '經典粉', hex: '#E8BFC2', filter: 'none' }];
    const sizes = product.sizes && product.sizes.length ? product.sizes : ['F'];
    const safeColorIdx = Math.min(state.detailColorIdx, colors.length - 1);
    const safeSizeIdx = Math.min(state.detailSizeIdx, sizes.length - 1);
    const currentColor = colors[safeColorIdx];
    const currentSize = sizes[safeSizeIdx];
    const isFav = state.wishlist.includes(product.id);
    const outOfStock = Number(product.stock) <= 0;
    const catLabel = window.LUMI_CATEGORY_NAMES[product.category] || '精選服飾';
    const safeId = escapeHtml(product.id);

    return `
      <div class="detail-back-bar">
        <button type="button" class="btn btn-outline btn-sm" data-action="navigate" data-route="catalog">← 返回商品清單</button>
        <span class="prototype-tag">預購測試 · 商品編號 ${escapeHtml(product.sku || product.id)} · 示範資料</span>
      </div>

      <div class="detail-layout">
        <div class="detail-gallery">
          <img
            src="${sanitizeAssetImage(product.image)}"
            alt="${escapeHtml(product.name)} - ${escapeHtml(currentColor.name)}"
            style="filter:${sanitizeCssFilter(currentColor.filter)}"
          >
          <span class="color-tint-badge">
            <span class="swatch-dot-sm" style="background:${sanitizeHexColor(currentColor.hex)}"></span>
            <span>目前預覽色系：<strong>${escapeHtml(currentColor.name)}</strong></span>
          </span>
        </div>

        <div class="detail-info">
          <div class="prototype-notice">預購流程：下單 → 確認供應商庫存與交期 → 採購 → 出貨。圖片、尺寸及交期尚待確認，不接受真實付款。</div>
          <div class="detail-meta-row">
            <span class="prototype-tag">${escapeHtml(catLabel)}</span>
            ${product.tag ? `<span class="status-badge status-pending">${escapeHtml(product.tag)}</span>` : ''}
            <span style="font-size:12px;color:var(--rose-muted);">預購｜供應商庫存待確認（測試上限 ${Number(product.stock)} 件）</span>
          </div>

          <div>
            <h1 class="detail-title">${escapeHtml(product.name)}</h1>
            <p style="margin:6px 0 0;color:var(--rose-muted);font-size:14px;">${escapeHtml(product.subtitle || '')}</p>
          </div>

          <div class="detail-price-box">
            <span class="detail-price">${formatNT(product.price)}</span>
            ${product.originalPrice > product.price ? `<span class="price-orig" style="font-size:16px;">${formatNT(product.originalPrice)}</span>` : ''}
          </div>

          <div class="option-group">
            <div class="option-label">
              <span>顏色選擇：<strong style="color:var(--rose-dark);">${escapeHtml(currentColor.name)}</strong></span>
            </div>
            <div class="color-options">
              ${colors.map((c, idx) => `
                <button
                  type="button"
                  class="color-chip ${idx === safeColorIdx ? 'active' : ''}"
                  data-action="select-color"
                  data-index="${idx}"
                >
                  <span class="color-swatch" style="background:${sanitizeHexColor(c.hex)}"></span>
                  <span>${escapeHtml(c.name)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="option-group">
            <div class="option-label">
              <span>尺寸選擇：<strong style="color:var(--rose-dark);">${escapeHtml(currentSize)}</strong></span>
              <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-size-guide">
                ${state.showSizeGuide ? '收起尺寸表 ▲' : '查看示範尺寸表 ▾'}
              </button>
            </div>
            <div class="size-options">
              ${sizes.map((s, idx) => `
                <button
                  type="button"
                  class="size-chip ${idx === safeSizeIdx ? 'active' : ''}"
                  data-action="select-size"
                  data-index="${idx}"
                >${escapeHtml(s)}</button>
              `).join('')}
            </div>
          </div>

          ${state.showSizeGuide && product.sizeChart ? `
            <div class="spec-box">
              <strong>示範平量參考尺寸表（單位：公分，僅供原型參考）</strong>
              <table class="size-table">
                <thead><tr><th>尺碼</th><th>胸圍 / 寬</th><th>腰圍 / 長</th><th>衣長 / 細節</th></tr></thead>
                <tbody>
                  ${product.sizeChart.map((row) => `
                    <tr>
                      <td><strong>${escapeHtml(row.size)}</strong></td>
                      <td>${escapeHtml(row.bust)}</td>
                      <td>${escapeHtml(row.waist)}</td>
                      <td>${escapeHtml(row.length)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}

          <div class="detail-actions">
            <button type="button" class="btn btn-primary" ${outOfStock ? 'disabled' : ''} data-action="detail-add-cart" data-checkout="0">
              ${outOfStock ? '示範庫存已售完' : `預購加入購物袋（${escapeHtml(currentColor.name)} / ${escapeHtml(currentSize)}）`}
            </button>
            <button type="button" class="btn btn-secondary" ${outOfStock ? 'disabled' : ''} data-action="detail-add-cart" data-checkout="1">
              立即示範結帳
            </button>
            <button type="button" class="btn btn-outline" data-action="toggle-wishlist" data-id="${safeId}">
              ${isFav ? '♥ 已收藏' : '♡ 收藏商品'}
            </button>
          </div>

          <div class="spec-box">
            <p style="margin:0 0 8px;"><strong>設計介紹：</strong>${escapeHtml(product.description)}</p>
            <p style="margin:0 0 8px;"><strong>版型建議：</strong>${escapeHtml(product.fitNote || '韓系修身甜美版型')}</p>
            <p style="margin:0;"><strong>示範材質：</strong>${escapeHtml(product.material || '親膚混紡面料')}</p>
          </div>
        </div>
      </div>
    `;
  }

  function renderWishlistView() {
    const items = state.products.filter((p) => state.wishlist.includes(p.id) && p.active);

    return `
      <div class="section-header">
        <div>
          <div class="section-eyebrow">MY WISHLIST</div>
          <h1 class="section-title">我的心願收藏清單</h1>
        </div>
        <span class="prototype-tag">已收藏 ${items.length} 件（儲存於本機）</span>
      </div>

      ${items.length ? `
        <div class="product-grid">${items.map(renderProductCard).join('')}</div>
      ` : `
        <div class="empty-state">
          <div style="font-size:40px;margin-bottom:8px;">♡</div>
          <h3 style="margin:0 0 6px;">您的收藏清單目前是空的</h3>
          <p style="margin:0 0 18px;font-size:14px;color:var(--rose-muted);">點擊商品右上角的愛心，就能將喜愛的韓系洋裝暫存於此。</p>
          <button type="button" class="btn btn-primary" data-action="navigate" data-route="catalog">去逛逛韓系洋裝</button>
        </div>
      `}
    `;
  }

  function renderOrdersView() {
    const filters = [
      { id: 'all', label: '全部訂單' },
      { id: 'pending', label: '待出貨' },
      { id: 'shipping', label: '配送中' },
      { id: 'done', label: '已完成' },
      { id: 'cancelled', label: '已取消' }
    ];

    const list = state.orderFilter === 'all'
      ? state.orders
      : state.orders.filter((o) => o.status === state.orderFilter);

    return `
      <div class="prototype-notice">
        <span><strong>訂單管理原型</strong>：以下訂單皆為明確標示之示範紀錄，不會連接真實物流或金流系統。</span>
        <button type="button" class="btn btn-secondary btn-sm" data-action="open-cart">開啟購物袋建立示範訂單</button>
      </div>

      <div class="section-header">
        <div>
          <div class="section-eyebrow">ORDER PROTOTYPE</div>
          <h1 class="section-title">示範訂單管理中心</h1>
        </div>
        <div class="filter-pills">
          ${filters.map((f) => `
            <button type="button" class="pill-btn ${state.orderFilter === f.id ? 'active' : ''}" data-action="set-order-filter" data-status="${escapeHtml(f.id)}">${f.label}</button>
          `).join('')}
        </div>
      </div>

      ${list.length ? list.map((order) => {
        const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
        const safeOrderId = escapeHtml(order.id);
        return `
          <article class="order-card">
            <div class="order-head">
              <div>
                <strong style="font-size:15px;">${safeOrderId}</strong>
                <div style="font-size:12px;color:var(--rose-muted);">建立時間：${escapeHtml(order.createdAt)} · ${escapeHtml(order.deliveryMethod)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="status-badge ${meta.cls}">${meta.label}</span>
                <strong style="font-size:16px;">${formatNT(order.total)}</strong>
              </div>
            </div>

            <div class="order-items-mini">
              ${order.items.map((item) => `
                <div class="order-item-row">
                  <img src="${sanitizeAssetImage(item.image)}" alt="${escapeHtml(item.name)}">
                  <div style="flex:1;">
                    <div style="font-weight:600;">${escapeHtml(item.name)}</div>
                    <div style="font-size:12px;color:var(--rose-muted);">規格：${escapeHtml(item.color)} / ${escapeHtml(item.size)} × ${Number(item.qty)}</div>
                  </div>
                  <div>${formatNT(item.price * item.qty)}</div>
                </div>
              `).join('')}
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);font-size:12px;color:var(--rose-muted);">
              <div>
                收件示範：${escapeHtml(order.recipientLabel)} ｜ ${escapeHtml(order.paymentMethod)}
                ${order.couponCode ? ` ｜ 優惠碼：<strong>${escapeHtml(order.couponCode)}</strong>（折 ${formatNT(order.discount)}）` : ''}
              </div>
              <div style="display:flex;gap:6px;">
                ${order.status === 'pending' ? `<button type="button" class="btn btn-secondary btn-sm" data-action="set-order-status" data-id="${safeOrderId}" data-status="shipping">模擬出貨</button>` : ''}
                ${order.status === 'shipping' ? `<button type="button" class="btn btn-primary btn-sm" data-action="set-order-status" data-id="${safeOrderId}" data-status="done">模擬取貨完成</button>` : ''}
                ${(order.status === 'pending' || order.status === 'shipping') ? `<button type="button" class="btn btn-danger btn-sm" data-action="set-order-status" data-id="${safeOrderId}" data-status="cancelled">取消示範訂單</button>` : ''}
              </div>
            </div>
          </article>
        `;
      }).join('') : `
        <div class="empty-state">
          <h3 style="margin:0 0 6px;">目前沒有符合狀態的示範訂單</h3>
          <p style="margin:0 0 16px;font-size:14px;color:var(--rose-muted);">您可以將商品加入購物車並執行「示範結帳」，立即產生一筆示範訂單。</p>
          <button type="button" class="btn btn-primary" data-action="navigate" data-route="catalog">瀏覽商品</button>
        </div>
      `}
    `;
  }

  function renderMemberView() {
    const m = state.member;
    const totalSpent = state.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    return `
      <div class="prototype-notice">
        <span><strong>會員中心原型（示範帳號）</strong>：所有會員資料、點數與偏好皆僅保存在您的瀏覽器，不會收集真實姓名、電話、地址或信用卡資訊。</span>
        <span class="prototype-tag">PROTOTYPE ONLY</span>
      </div>

      <div class="panel-card" style="background:linear-gradient(135deg, var(--blush) 0%, #FFFFFF 100%);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
        <div style="display:flex;align-items:center;gap:16px;">
          <img src="./icon-192.png" alt="會員頭像" style="width:68px;height:68px;border-radius:20px;border:2px solid #fff;box-shadow:var(--shadow-sm);">
          <div>
            <span class="prototype-tag">${escapeHtml(m.tier)}</span>
            <h1 style="margin:6px 0 2px;font-size:22px;">${escapeHtml(m.nickname)}</h1>
            <div style="font-size:13px;color:var(--rose-muted);">會員編號：${escapeHtml(m.id)}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" data-action="navigate" data-route="orders">查看示範訂單</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="navigate" data-route="admin">切換至後台管理原型</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">示範會員點數</div>
          <div class="kpi-value">${Number(m.points).toLocaleString()} 點</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計示範消費</div>
          <div class="kpi-value">${formatNT(totalSpent)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">商品收藏數</div>
          <div class="kpi-value">${state.wishlist.length} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">示範訂單總數</div>
          <div class="kpi-value">${state.orders.length} 筆</div>
        </div>
      </div>

      <div class="panel-card">
        <h2 style="margin:0 0 12px;font-size:18px;">我的示範優惠券夾（點擊即可套用至購物袋）</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
          ${window.LUMI_DEMO_COUPONS.map((c) => `
            <div style="background:var(--blush-soft);border:1px dashed var(--border-strong);border-radius:14px;padding:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:15px;">${escapeHtml(c.code)}</strong>
                <span class="prototype-tag">示範券</span>
              </div>
              <div style="font-weight:600;font-size:13px;">${escapeHtml(c.title)}</div>
              <div style="font-size:12px;color:var(--rose-muted);margin:4px 0 10px;">${escapeHtml(c.desc)}</div>
              <button type="button" class="btn btn-primary btn-sm" data-action="apply-coupon-open" data-code="${escapeHtml(c.code)}">立即套用</button>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="panel-card">
        <h2 style="margin:0 0 12px;font-size:18px;">示範偏好與本機資料管理</h2>
        <form data-submit-action="save-member" class="form-grid">
          <div class="form-field">
            <label for="memberNickname">示範暱稱（請勿填寫真實身分資訊）</label>
            <input id="memberNickname" class="input-control" value="${escapeHtml(m.nickname)}" maxlength="30" required>
          </div>
          <div class="form-field">
            <label for="memberPickup">示範取貨點偏好（非真實宅配地址）</label>
            <select id="memberPickup" class="select-control">
              <option ${m.pickupPreference.includes('微風南山') ? 'selected' : ''}>台北微風南山 LUMI 示範快閃櫃位（無真實地址收集）</option>
              <option ${m.pickupPreference.includes('勤美') ? 'selected' : ''}>台中勤美誠品 LUMI 示範體驗點（無真實地址收集）</option>
              <option ${m.pickupPreference.includes('超商') ? 'selected' : ''}>示範超商純取貨代碼（無真實地址收集）</option>
            </select>
          </div>
          <div style="grid-column:1 / -1;display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;">
            <button type="submit" class="btn btn-primary btn-sm">儲存會員原型設定</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="reset-demo">還原所有初始示範資料</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderAdminView() {
    const activeCount = state.products.filter((p) => p.active).length;
    const lowStockCount = state.products.filter((p) => Number(p.stock) <= 10).length;
    const totalSales = state.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const q = state.adminSearchQuery.trim().toLowerCase();
    const visibleProducts = q
      ? state.products.filter((p) => [p.name, p.sku, p.tag].join(' ').toLowerCase().includes(q))
      : state.products;

    return `
      <div class="prototype-notice">
        <span><strong>後台商品管理原型（Demo Admin）</strong>：可新增、編輯、下架示範商品與切換示範訂單狀態，所有異動僅存於本機瀏覽器。</span>
        <button type="button" class="btn btn-danger btn-sm" data-action="reset-demo">重置示範資料庫</button>
      </div>

      <div class="section-header">
        <div>
          <div class="section-eyebrow">ADMIN PROTOTYPE</div>
          <h1 class="section-title">商品與訂單後台管理原型</h1><a href="./studio.html" class="btn btn-primary btn-sm">V5 智慧營運中心</a> <a href="./supplier.html" class="btn btn-outline btn-sm">零庫存供應商工作台 / CSV</a> <a href="./purchase.html" class="btn btn-outline btn-sm">預購採購管理</a>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="open-admin-modal" data-id="">＋ 新增示範商品</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">上架中示範商品</div>
          <div class="kpi-value">${activeCount} / ${state.products.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">示範訂單數</div>
          <div class="kpi-value">${state.orders.length} 筆</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">示範累計營業額</div>
          <div class="kpi-value">${formatNT(totalSales)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">低庫存警示 (≤10)</div>
          <div class="kpi-value">${lowStockCount} 款</div>
        </div>
      </div>

      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
          <h2 style="margin:0;font-size:18px;">示範商品目錄管理</h2>
          <input
            type="search"
            id="adminSearchInput"
            class="input-control"
            style="max-width:260px;padding:8px 14px;font-size:13px;"
            placeholder="篩選商品名稱或 SKU..."
            value="${escapeHtml(state.adminSearchQuery)}"
            data-input-action="admin-search"
          >
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>圖片</th>
                <th>商品名稱 / SKU</th>
                <th>分類</th>
                <th>售價 (NT$)</th>
                <th>庫存</th>
                <th>狀態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${visibleProducts.map((p) => {
                const safeId = escapeHtml(p.id);
                return `
                <tr>
                  <td><img src="${sanitizeAssetImage(p.image)}" alt="" class="admin-thumb"></td>
                  <td>
                    <div style="font-weight:600;">${escapeHtml(p.name)}</div>
                    <div style="font-size:11px;color:var(--rose-muted);">${escapeHtml(p.sku || p.id)}</div>
                  </td>
                  <td>${escapeHtml(window.LUMI_CATEGORY_NAMES[p.category] || p.category)}</td>
                  <td><strong>${formatNT(p.price)}</strong></td>
                  <td>${Number(p.stock)}</td>
                  <td>
                    <span class="status-badge ${p.active ? 'status-done' : 'status-cancelled'}">
                      ${p.active ? '上架中' : '已下架'}
                    </span>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-secondary btn-sm" data-action="open-admin-modal" data-id="${safeId}">編輯</button>
                      <button type="button" class="btn btn-outline btn-sm" data-action="toggle-product-active" data-id="${safeId}">${p.active ? '下架' : '上架'}</button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-product" data-id="${safeId}">刪除</button>
                    </div>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <h2 style="margin:0 0 12px;font-size:18px;">示範訂單狀態控管</h2>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>訂單編號</th>
                <th>建立時間</th>
                <th>示範金額</th>
                <th>目前狀態</th>
                <th>狀態切換</th>
              </tr>
            </thead>
            <tbody>
              ${state.orders.map((o) => {
                const meta = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.pending;
                const safeOrderId = escapeHtml(o.id);
                return `
                  <tr>
                    <td><strong>${safeOrderId}</strong></td>
                    <td>${escapeHtml(o.createdAt)}</td>
                    <td>${formatNT(o.total)}</td>
                    <td><span class="status-badge ${meta.cls}">${meta.label}</span></td>
                    <td>
                      <select class="select-control" style="padding:6px 12px;font-size:12px;" data-change-action="admin-order-status" data-id="${safeOrderId}">
                        <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>示範待出貨</option>
                        <option value="shipping" ${o.status === 'shipping' ? 'selected' : ''}>示範配送中</option>
                        <option value="done" ${o.status === 'done' ? 'selected' : ''}>示範已完成</option>
                        <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>示範已取消</option>
                      </select>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* -------------------- Cart Drawer -------------------- */
  function renderCartDrawer() {
    const body = document.getElementById('cartDrawerBody');
    const footer = document.getElementById('cartDrawerFooter');
    if (!body || !footer) return;

    const summary = calculateCartSummary();
    const progressPct = Math.min(100, Math.round((summary.subtotal / FREE_SHIPPING_THRESHOLD) * 100));

    if (!state.cart.length) {
      body.innerHTML = `
        <div class="empty-state" style="margin-top:20px;">
          <div style="font-size:38px;margin-bottom:8px;">🛍️</div>
          <h3 style="margin:0 0 6px;">購物袋目前空空的</h3>
          <p style="margin:0 0 18px;font-size:13px;color:var(--rose-muted);">快去挑選心儀的韓系洋裝吧！</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="close-cart-go-catalog">瀏覽全館商品</button>
        </div>
      `;
      footer.innerHTML = '';
      return;
    }

    body.innerHTML = `
      <div class="shipping-progress">
        ${summary.freeShippingRemaining === 0
          ? '<span>✨ 已達示範免運門檻（滿 NT$2,000 免運）</span>'
          : `<span>再消費 <strong>${formatNT(summary.freeShippingRemaining)}</strong> 即可享示範免運</span>`
        }
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
      </div>

      ${state.cart.map((item, idx) => `
        <div class="cart-item">
          <img src="${sanitizeAssetImage(item.image)}" alt="${escapeHtml(item.name)}">
          <div style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
              <div>
                <div style="font-size:13px;font-weight:600;line-height:1.35;">${escapeHtml(item.name)}</div>
                <div style="font-size:12px;color:var(--rose-muted);margin-top:2px;">${escapeHtml(item.color)} / ${escapeHtml(item.size)}</div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" style="padding:2px 6px;" data-action="cart-remove" data-index="${idx}" aria-label="移除商品">✕</button>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="qty-control">
                <button type="button" data-action="cart-qty" data-index="${idx}" data-delta="-1" aria-label="減少數量">−</button>
                <span>${Number(item.qty)}</span>
                <button type="button" data-action="cart-qty" data-index="${idx}" data-delta="1" aria-label="增加數量">＋</button>
              </div>
              <strong>${formatNT(item.price * item.qty)}</strong>
            </div>
          </div>
        </div>
      `).join('')}

      <div class="coupon-box">
        <div style="font-size:12px;font-weight:700;">🎟️ 優惠券示範功能（點擊優惠碼一鍵套用）</div>
        <div class="coupon-row">
          <input
            type="text"
            id="couponInput"
            class="input-control"
            style="padding:8px 14px;font-size:13px;"
            placeholder="輸入示範優惠碼如 LUMI100"
            value="${escapeHtml(state.appliedCouponCode)}"
          >
          <button type="button" class="btn btn-secondary btn-sm" data-action="apply-coupon-input">套用</button>
          ${state.appliedCouponCode ? `<button type="button" class="btn btn-ghost btn-sm" data-action="clear-coupon">清除</button>` : ''}
        </div>
        <div class="coupon-chips">
          ${window.LUMI_DEMO_COUPONS.map((c) => `
            <button type="button" class="coupon-chip" data-action="apply-coupon" data-code="${escapeHtml(c.code)}">${escapeHtml(c.code)}</button>
          `).join('')}
        </div>
        ${summary.couponNote ? `<div style="font-size:12px;margin-top:8px;color:var(--rose-dark);">${escapeHtml(summary.couponNote)}</div>` : ''}
      </div>
    `;

    footer.innerHTML = `
      <div class="summary-row"><span>商品小計（${summary.totalCount} 件）</span><span>${formatNT(summary.subtotal)}</span></div>
      <div class="summary-row"><span>示範運費</span><span>${summary.shipping === 0 ? '免運' : formatNT(summary.shipping)}</span></div>
      ${summary.discount > 0 ? `<div class="summary-row" style="color:var(--success);"><span>示範優惠折抵</span><span>−${formatNT(summary.discount)}</span></div>` : ''}
      <div class="summary-total"><span>示範結帳總計</span><span>${formatNT(summary.total)}</span></div>
      <button type="button" class="btn btn-primary" style="width:100%;margin-top:12px;" data-action="open-checkout">
        前往示範結帳（無真實扣款）
      </button>
    `;
  }

  function toggleCart(open) {
    const drawer = document.getElementById('cartDrawer');
    const backdrop = document.getElementById('cartBackdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('open', Boolean(open));
    backdrop.classList.toggle('open', Boolean(open));
    drawer.setAttribute('aria-hidden', String(!open));
    if (open) renderCartDrawer();
  }

  /* -------------------- Modals -------------------- */
  function openModal(html) {
    const modal = document.getElementById('appModal');
    const content = document.getElementById('appModalContent');
    if (!modal || !content) return;
    content.innerHTML = html;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    const modal = document.getElementById('appModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function openCheckoutModal() {
    if (!state.cart.length) return;
    const summary = calculateCartSummary();
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h2 style="margin:0;font-size:20px;">示範結帳確認（原型）</h2>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="關閉">✕</button>
      </div>
      <div class="prototype-notice" style="margin-bottom:14px;">
        <span>⚠️ 本流程僅產生本機示範訂單，<strong>不會連接金流、不會扣款、請勿輸入真實個資或卡號</strong>。</span>
      </div>
      <form data-submit-action="submit-checkout" class="form-grid" style="grid-template-columns:1fr;">
        <div class="form-field">
          <label for="checkoutRecipient">示範收件人代稱</label>
          <input id="checkoutRecipient" class="input-control" value="${escapeHtml(state.member.nickname)} (${escapeHtml(state.member.id)})" required>
        </div>
        <div class="form-field">
          <label for="checkoutDelivery">示範配送方式</label>
          <select id="checkoutDelivery" class="select-control">
            <option value="示範超商純取貨（非真實物流）">示範超商純取貨（非真實物流）</option>
            <option value="示範宅配配送（非真實物流）">示範宅配配送（非真實物流）</option>
            <option value="台北微風南山示範櫃位自取">台北微風南山示範櫃位自取</option>
          </select>
        </div>
        <div class="form-field">
          <label for="checkoutPayment">模擬付款方式（無真實交易）</label>
          <select id="checkoutPayment" class="select-control">
            <option value="模擬線上授權（示範）">模擬線上授權（示範）</option>
            <option value="模擬貨到付款（示範）">模擬貨到付款（示範）</option>
          </select>
        </div>
        <div class="spec-box">
          <div class="summary-row"><span>商品小計</span><span>${formatNT(summary.subtotal)}</span></div>
          <div class="summary-row"><span>示範運費</span><span>${summary.shipping === 0 ? '免運' : formatNT(summary.shipping)}</span></div>
          <div class="summary-row"><span>優惠折抵</span><span>−${formatNT(summary.discount)}</span></div>
          <div class="summary-total"><span>應付示範總計</span><span>${formatNT(summary.total)}</span></div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="btn btn-outline" data-action="close-modal">再逛逛</button>
          <button type="submit" class="btn btn-primary">送出模擬訂單</button>
        </div>
      </form>
    `);
  }

  function openAdminProductModal(productId) {
    const existing = productId ? state.products.find((p) => p.id === productId) : null;
    const colorsStr = existing
      ? existing.colors.map((c) => `${c.name}:${c.hex}`).join(', ')
      : '霧粉色:#E8BFC2, 奶油白:#FAF1E4';
    const sizesStr = existing ? existing.sizes.join(', ') : 'S, M, L';

    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="margin:0;font-size:20px;">${existing ? '編輯示範商品' : '新增示範商品'}</h2>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="關閉">✕</button>
      </div>
      <form data-submit-action="save-admin-product" data-id="${existing ? escapeHtml(existing.id) : ''}" class="form-grid">
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="admName">商品名稱</label>
          <input id="admName" class="input-control" value="${escapeHtml(existing ? existing.name : '【示範】韓系甜美新品洋裝')}" required>
        </div>
        <div class="form-field">
          <label for="admCategory">分類</label>
          <select id="admCategory" class="select-control">
            <option value="dress" ${existing?.category === 'dress' ? 'selected' : ''}>氣質洋裝</option>
            <option value="top" ${existing?.category === 'top' ? 'selected' : ''}>甜美上衣</option>
            <option value="skirt" ${existing?.category === 'skirt' ? 'selected' : ''}>仙氣裙裝</option>
            <option value="outer" ${existing?.category === 'outer' ? 'selected' : ''}>針織外套</option>
            <option value="acc" ${existing?.category === 'acc' ? 'selected' : ''}>質感配件</option>
          </select>
        </div>
        <div class="form-field">
          <label for="admTag">標籤</label>
          <input id="admTag" class="input-control" value="${escapeHtml(existing ? existing.tag : '新品上架')}">
        </div>
        <div class="form-field">
          <label for="admPrice">示範售價 (NT$)</label>
          <input id="admPrice" type="number" min="1" class="input-control" value="${existing ? Number(existing.price) : 1680}" required>
        </div>
        <div class="form-field">
          <label for="admStock">示範庫存數量</label>
          <input id="admStock" type="number" min="0" class="input-control" value="${existing ? Number(existing.stock) : 15}" required>
        </div>
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="admImage">商品圖片</label>
          <select id="admImage" class="select-control">
            ${existing ? `<option value="${sanitizeAssetImage(existing.image)}" selected>保留目前圖片</option>` : ''}
            <option value="./assets/prod-satin-bow.jpg" ${false && existing?.image?.includes('satin-bow') ? 'selected' : ''}>緞面蝴蝶結洋裝視覺</option>
            <option value="./assets/prod-lace-puff.jpg" ${false && existing?.image?.includes('lace-puff') ? 'selected' : ''}>奶油蕾絲泡泡袖洋裝視覺</option>
            <option value="./assets/prod-floral-tea.jpg" ${false && existing?.image?.includes('floral-tea') ? 'selected' : ''}>玫瑰碎花茶歇洋裝視覺</option>
            <option value="./assets/prod-knit-dress.jpg" ${false && existing?.image?.includes('knit-dress') ? 'selected' : ''}>法式方領針織裙視覺</option>
            <option value="./assets/prod-cardigan.svg" ${false && existing?.image?.includes('cardigan') ? 'selected' : ''}>珍珠排釦小香風外套視覺</option>
            <option value="./assets/prod-pleated-skirt.svg" ${false && existing?.image?.includes('pleated-skirt') ? 'selected' : ''}>雲朵紗質百褶裙視覺</option>
            <option value="./assets/prod-blouse.svg" ${false && existing?.image?.includes('blouse') ? 'selected' : ''}>櫻花刺繡雪紡襯衫視覺</option>
            <option value="./assets/prod-accessory.svg" ${false && existing?.image?.includes('accessory') ? 'selected' : ''}>絲絨蝴蝶結珍珠髮夾視覺</option>
          </select>
        </div>
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="admUpload">上傳商品照片（JPG / PNG / WebP，最多 300 KB）</label><input id="admUpload" type="file" accept="image/jpeg,image/png,image/webp" class="input-control"><label for="admColors">顏色選項（格式：名稱:#色碼，逗號分隔）</label>
          <input id="admColors" class="input-control" value="${escapeHtml(colorsStr)}" required>
        </div>
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="admSizes">尺寸選項（逗號分隔，如 S, M, L）</label>
          <input id="admSizes" class="input-control" value="${escapeHtml(sizesStr)}" required>
        </div>
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="admDesc">商品說明</label>
          <textarea id="admDesc" class="textarea-control">${escapeHtml(existing ? existing.description : '韓系溫柔剪裁示範單品，搭配霧粉與奶油色系日常百搭。')}</textarea>
        </div>
        <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" data-action="close-modal">取消</button>
          <button type="submit" class="btn btn-primary">${existing ? '儲存修改' : '建立示範商品'}</button>
        </div>
      </form>
    `);
  }

  /* -------------------- PWA Install & Offline -------------------- */
  async function refreshCacheCount() {
    if (!('caches' in window)) return 0;
    try {
      const keys = await caches.keys();
      let total = 0;
      for (const k of keys) {
        if (k.startsWith('lumi-dress-')) {
          const cache = await caches.open(k);
          const entries = await cache.keys();
          total = Math.max(total, entries.length);
        }
      }
      state.cachedAssetCount = total;
      return total;
    } catch (e) {
      return 0;
    }
  }

  async function openInstallPrompt() {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const result = await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      if (result && result.outcome === 'accepted') {
        showToast('感謝安裝 LUMI DRESS！已加入您的裝置主畫面');
      }
      return;
    }

    const cachedCount = await refreshCacheCount();
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="margin:0;font-size:20px;">安裝 LUMI DRESS 手機 App</h2>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="關閉">✕</button>
      </div>
      <div style="display:flex;align-items:center;gap:14px;background:var(--blush-soft);padding:14px;border-radius:16px;margin-bottom:14px;">
        <img src="./icon-192.png" alt="LUMI DRESS App 圖示" style="width:60px;height:60px;border-radius:16px;">
        <div>
          <strong>LUMI DRESS PWA</strong>
          <div style="font-size:12px;color:var(--rose-muted);">使用現有品牌圖示・支援離線瀏覽與全螢幕體驗</div>
        </div>
      </div>
      ${isStandalone ? `
        <p style="font-size:14px;">✨ 您目前已經在獨立 App 模式中運行 LUMI DRESS！</p>
      ` : `
        <div style="font-size:13px;line-height:1.8;color:var(--rose-dark);">
          <p style="margin:0 0 8px;"><strong>Android / Chrome / Edge：</strong>開啟 HTTPS 網址後，點擊網址列「安裝」圖示或瀏覽器選單中的「安裝應用程式」。</p>
          <p style="margin:0 0 8px;"><strong>iPhone / iPad Safari：</strong>點擊底部「分享」按鈕，選擇「<strong>加入主畫面</strong>」即可使用 <code>icon-192.png</code> 品牌圖示建立桌面捷徑。</p>
          <p style="margin:0;color:var(--rose-muted);">離線快取狀態：${state.swReady ? `✅ Service Worker 已就緒（已快取 ${cachedCount || '全部'} 項核心資源，斷網亦可瀏覽）` : '⏳ 正在背景快取資源中...'}</p>
        </div>
      `}
      <div style="text-align:right;margin-top:16px;">
        <button type="button" class="btn btn-primary btn-sm" data-action="close-modal">我知道了</button>
      </div>
    `);
  }

  function updateNetworkIndicator() {
    const dot = document.getElementById('networkStatusDot');
    const text = document.getElementById('networkStatusText');
    if (!dot || !text) return;

    const online = navigator.onLine;
    dot.classList.toggle('offline', !online);
    text.textContent = online
      ? (state.swReady ? '線上瀏覽中・離線快取就緒' : '線上瀏覽中')
      : '離線模式・瀏覽本機快取';
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        state.swReady = true;
        updateNetworkIndicator();
        refreshCacheCount();
      })
      .catch(() => {
        // Ignore if served from unsupported protocol
      });
  }

  /* -------------------- Cart & Domain Actions -------------------- */
  function addToCart(product, colorName, sizeName, qty, openDrawer) {
    const maxStock = Number(product ? product.stock : 0);
    if (!product || maxStock <= 0) {
      showToast('此示範商品目前無庫存');
      return;
    }
    const existing = state.cart.find(
      (item) => item.productId === product.id && item.color === colorName && item.size === sizeName
    );
    const sameProductQty = state.cart
      .filter((item) => item.productId === product.id)
      .reduce((sum, item) => sum + item.qty, 0);

    if (sameProductQty + qty > maxStock) {
      showToast(`已達此示範商品庫存上限（${maxStock} 件）`);
      if (openDrawer) toggleCart(true);
      return;
    }

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        productId: product.id,
        name: product.name,
        image: sanitizeAssetImage(product.image),
        color: colorName,
        size: sizeName,
        price: product.price,
        qty
      });
    }
    persistAll();
    updateHeaderBadges();
    showToast(`已加入購物袋：${colorName} / ${sizeName}`);
    if (openDrawer) toggleCart(true);
  }

  function applyCouponCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    const found = window.LUMI_DEMO_COUPONS.find((c) => c.code === clean);
    if (!found) {
      showToast('找不到此示範優惠碼，請試試 LUMI100 / SWEET15 / FREESHIP');
      return;
    }
    state.appliedCouponCode = found.code;
    persistAll();
    renderCartDrawer();
    showToast(`已套用示範優惠碼 ${found.code}`);
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      showToast('已從收藏清單移除');
    } else {
      state.wishlist.push(productId);
      showToast('已加入我的收藏 ♥');
    }
    persistAll();
    render();
  }

  /* -------------------- Render -------------------- */
  function render(skipViewAnim) {
    const root = document.getElementById('appRoot');
    if (!root) return;

    const routeKey = state.route + (state.productId || '');
    const shouldAnimate = !skipViewAnim && state.lastAnimatedRouteKey !== routeKey;
    state.lastAnimatedRouteKey = routeKey;

    if (state.route === 'home') root.innerHTML = renderHomeView();
    else if (state.route === 'catalog') root.innerHTML = renderCatalogView();
    else if (state.route === 'product') root.innerHTML = renderProductDetailView();
    else if (state.route === 'wishlist') root.innerHTML = renderWishlistView();
    else if (state.route === 'orders') root.innerHTML = renderOrdersView();
    else if (state.route === 'member') root.innerHTML = renderMemberView();
    else if (state.route === 'admin') root.innerHTML = renderAdminView();

    if (shouldAnimate) {
      root.classList.remove('view-enter');
      void root.offsetWidth;
      root.classList.add('view-enter');
    }

    updateHeaderBadges();
  }

  /* -------------------- Delegated Event Handlers -------------------- */
  function handleActionClick(target) {
    const action = target.getAttribute('data-action');
    if (!action) return;

    switch (action) {
      case 'navigate': {
        const route = target.getAttribute('data-route') || 'home';
        const category = target.getAttribute('data-category');
        navigate(route, category ? { category } : undefined);
        break;
      }
      case 'view-product': {
        const id = target.getAttribute('data-id');
        if (id) navigate('product', { id });
        break;
      }
      case 'toggle-wishlist': {
        const id = target.getAttribute('data-id');
        if (id) toggleWishlist(id);
        break;
      }
      case 'quick-add': {
        const id = target.getAttribute('data-id');
        const product = state.products.find((p) => p.id === id);
        if (product) {
          const color = product.colors?.[0]?.name || '霧粉色';
          const size = product.sizes?.[0] || 'M';
          addToCart(product, color, size, 1, false);
        }
        break;
      }
      case 'open-cart':
        toggleCart(true);
        break;
      case 'close-cart':
        toggleCart(false);
        break;
      case 'close-cart-go-catalog':
        toggleCart(false);
        navigate('catalog');
        break;
      case 'open-install':
        openInstallPrompt();
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'set-category':
        state.selectedCategory = target.getAttribute('data-category') || 'all';
        render(true);
        break;
      case 'clear-search':
        state.searchQuery = '';
        render(true);
        break;
      case 'reset-catalog':
        state.selectedCategory = 'all';
        state.searchQuery = '';
        state.sortBy = 'featured';
        render(true);
        break;
      case 'select-color':
        state.detailColorIdx = Number(target.getAttribute('data-index')) || 0;
        render(true);
        break;
      case 'select-size':
        state.detailSizeIdx = Number(target.getAttribute('data-index')) || 0;
        render(true);
        break;
      case 'toggle-size-guide':
        state.showSizeGuide = !state.showSizeGuide;
        render(true);
        break;
      case 'detail-add-cart': {
        const product = state.products.find((p) => p.id === state.productId);
        if (!product) break;
        const colors = product.colors?.length ? product.colors : [{ name: '霧粉色' }];
        const sizes = product.sizes?.length ? product.sizes : ['F'];
        const color = colors[Math.min(state.detailColorIdx, colors.length - 1)].name;
        const size = sizes[Math.min(state.detailSizeIdx, sizes.length - 1)];
        const goCheckout = target.getAttribute('data-checkout') === '1';
        addToCart(product, color, size, 1, true);
        if (goCheckout) openCheckoutModal();
        break;
      }
      case 'cart-qty': {
        const idx = Number(target.getAttribute('data-index'));
        const delta = Number(target.getAttribute('data-delta'));
        const item = state.cart[idx];
        if (!item) break;
        if (delta > 0) {
          const prod = state.products.find((p) => p.id === item.productId);
          const sameQty = state.cart
            .filter((c) => c.productId === item.productId)
            .reduce((s, c) => s + c.qty, 0);
          if (prod && sameQty + delta > Number(prod.stock)) {
            showToast(`已達此示範商品庫存上限（${Number(prod.stock)} 件）`);
            break;
          }
        }
        item.qty += delta;
        if (item.qty <= 0) state.cart.splice(idx, 1);
        persistAll();
        updateHeaderBadges();
        renderCartDrawer();
        break;
      }
      case 'cart-remove': {
        const idx = Number(target.getAttribute('data-index'));
        state.cart.splice(idx, 1);
        persistAll();
        updateHeaderBadges();
        renderCartDrawer();
        break;
      }
      case 'apply-coupon':
        applyCouponCode(target.getAttribute('data-code'));
        break;
      case 'apply-coupon-input': {
        const input = document.getElementById('couponInput');
        if (input) applyCouponCode(input.value);
        break;
      }
      case 'apply-coupon-open': {
        const code = target.getAttribute('data-code') || '';
        state.appliedCouponCode = code;
        persistAll();
        toggleCart(true);
        showToast(`已為您預選示範優惠碼 ${code}`);
        break;
      }
      case 'clear-coupon':
        state.appliedCouponCode = '';
        persistAll();
        renderCartDrawer();
        break;
      case 'open-checkout':
        openCheckoutModal();
        break;
      case 'set-order-filter':
        state.orderFilter = target.getAttribute('data-status') || 'all';
        render(true);
        break;
      case 'set-order-status': {
        const orderId = target.getAttribute('data-id');
        const status = target.getAttribute('data-status');
        const order = state.orders.find((o) => o.id === orderId);
        if (order && status) {
          order.status = status;
          persistAll();
          render(true);
          showToast(`示範訂單 ${orderId} 狀態已更新`);
        }
        break;
      }
      case 'open-admin-modal':
        openAdminProductModal(target.getAttribute('data-id') || null);
        break;
      case 'toggle-product-active': {
        const id = target.getAttribute('data-id');
        const prod = state.products.find((p) => p.id === id);
        if (prod) {
          prod.active = !prod.active;
          persistAll();
          render(true);
          showToast(prod.active ? '已重新上架示範商品' : '已下架示範商品');
        }
        break;
      }
      case 'delete-product': {
        const id = target.getAttribute('data-id');
        state.products = state.products.filter((p) => p.id !== id);
        state.wishlist = state.wishlist.filter((w) => w !== id);
        state.cart = state.cart.filter((c) => c.productId !== id);
        persistAll();
        render(true);
        showToast('已移除示範商品');
        break;
      }
      case 'reset-demo':
        Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
        initState();
        render(true);
        showToast('已還原 LUMI DRESS 初始示範資料');
        break;
    }
  }

  document.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      handleActionClick(actionEl);
      return;
    }
    if (e.target && e.target.id === 'appModal') {
      closeModal();
    }
  });

  document.addEventListener('input', (e) => {
    const action = e.target.getAttribute('data-input-action');
    if (action === 'catalog-search') {
      state.searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render(true);
      const next = document.getElementById('catalogSearchInput');
      if (next && pos !== null) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    } else if (action === 'admin-search') {
      state.adminSearchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render(true);
      const next = document.getElementById('adminSearchInput');
      if (next && pos !== null) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    }
  });

  document.addEventListener('change', (e) => {
    const action = e.target.getAttribute('data-change-action');
    if (action === 'catalog-sort') {
      state.sortBy = e.target.value;
      render(true);
    } else if (action === 'admin-order-status') {
      const orderId = e.target.getAttribute('data-id');
      const order = state.orders.find((o) => o.id === orderId);
      if (order) {
        order.status = e.target.value;
        persistAll();
        render(true);
        showToast(`示範訂單 ${orderId} 狀態已更新`);
      }
    }
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    const action = form.getAttribute('data-submit-action');
    if (!action) return;
    e.preventDefault();

    if (action === 'submit-checkout') {
      if (!state.cart.length) return;
      const summary = calculateCartSummary();
      const recipientLabel = document.getElementById('checkoutRecipient').value.trim() || '示範顧客';
      const deliveryMethod = document.getElementById('checkoutDelivery').value;
      const paymentMethod = document.getElementById('checkoutPayment').value;

      const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const newOrder = {
        id: 'LUMI-DEMO-' + Date.now().toString(36).toUpperCase(),
        createdAt: stamp,
        status: 'pending',
        recipientLabel,
        deliveryMethod,
        paymentMethod,
        couponCode: summary.activeCoupon ? summary.activeCoupon.code : '',
        subtotal: summary.subtotal,
        shipping: summary.shipping,
        discount: summary.discount,
        total: summary.total,
        items: clone(state.cart)
      };

      // 預購不扣除本地示範庫存；供應商確認由工作台管理。

      state.orders.unshift(newOrder);
      state.member.points = Number(state.member.points || 0) + Math.floor(summary.total / 50);
      state.cart = [];
      state.appliedCouponCode = '';
      persistAll();

      closeModal();
      toggleCart(false);
      showToast(`示範訂單 ${newOrder.id} 已建立！`);
      navigate('orders');
    } else if (action === 'save-member') {
      state.member.nickname = document.getElementById('memberNickname').value.trim() || 'LUMI 甜心示範會員';
      state.member.pickupPreference = document.getElementById('memberPickup').value;
      persistAll();
      render(true);
      showToast('已更新會員原型設定（僅儲存於本機）');
    } else if (action === 'save-admin-product') {
      const existingId = form.getAttribute('data-id');
      const name = document.getElementById('admName').value.trim();
      const category = document.getElementById('admCategory').value;
      const tag = document.getElementById('admTag').value.trim();
      const price = Math.max(1, Number(document.getElementById('admPrice').value) || 1000);
      const stock = Math.max(0, Number(document.getElementById('admStock').value) || 0);
      let image = sanitizeAssetImage(document.getElementById('admImage').value);
      const file = document.getElementById('admUpload').files[0];
      if(file){if(file.size>307200 || !['image/jpeg','image/png','image/webp'].includes(file.type)){showToast('請選擇 300 KB 以下的 JPG、PNG 或 WebP');return;} try{image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});if(sanitizeAssetImage(image)!==image)throw Error();}catch{showToast('照片讀取失敗');return;}}
      try{localStorage.setItem('lumi_v5_storage_test',image);localStorage.removeItem('lumi_v5_storage_test');}catch{showToast('儲存空間不足');return;}
      const description = document.getElementById('admDesc').value.trim();

      const colors = document.getElementById('admColors').value
        .split(',')
        .map((pair) => {
          const parts = pair.split(':').map((s) => s.trim());
          return { name: parts[0] || '霧粉色', hex: sanitizeHexColor(parts[1]), filter: 'none' };
        })
        .filter((c) => c.name);

      const sizes = document.getElementById('admSizes').value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (existingId) {
        const target = state.products.find((p) => p.id === existingId);
        if (target) {
          target.name = name;
          target.category = category;
          target.tag = tag;
          target.price = price;
          target.stock = stock;
          target.image = image;
          target.description = description;
          target.colors = colors.length ? colors : target.colors;
          target.sizes = sizes.length ? sizes : target.sizes;
        }
        showToast('已更新示範商品資料');
      } else {
        const newId = 'ld-custom-' + Date.now();
        state.products.unshift({
          id: newId,
          sku: 'LD-NEW-' + String(Math.floor(100 + Math.random() * 900)),
          name,
          subtitle: '後台原型新增示範商品',
          category,
          price,
          originalPrice: price + 300,
          tag,
          featured: true,
          active: true,
          stock,
          image,
          colors: colors.length ? colors : [{ name: '霧粉色', hex: '#E8BFC2', filter: 'none' }],
          sizes: sizes.length ? sizes : ['S', 'M', 'L'],
          material: '韓國親膚示範面料',
          fitNote: '韓系甜美剪裁，適合日常穿搭。',
          description,
          sizeChart: [
            { size: 'S', bust: '84 cm', waist: '68 cm', length: '108 cm' },
            { size: 'M', bust: '88 cm', waist: '72 cm', length: '110 cm' }
          ]
        });
        showToast('已新增示範商品至目錄');
      }

      persistAll();
      closeModal();
      render(true);
    }
  });

  window.addEventListener('hashchange', () => {
    parseHash();
    render();
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
  });

  window.addEventListener('online', updateNetworkIndicator);
  window.addEventListener('offline', updateNetworkIndicator);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      toggleCart(false);
      closeModal();
    }
  });

  // Expose minimal safe helpers for debugging/testing if needed
  window.LumiApp = {
    navigate,
    toggleCart,
    closeModal,
    openInstallPrompt
  };

  initState();
  parseHash();
  render();
  updateNetworkIndicator();
  registerServiceWorker();
})();
