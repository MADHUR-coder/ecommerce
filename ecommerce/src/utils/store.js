export function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function getCart() {
  const cart = readJson('aura_cart', []);
  return Array.isArray(cart) ? cart : [];
}

export function saveCart(cart) {
  localStorage.setItem('aura_cart', JSON.stringify(cart));
  window.dispatchEvent(new Event('aura:cart-updated'));
}

export function saveWishlist(wishlist) {
  localStorage.setItem('aura_wishlist', JSON.stringify(wishlist));
  window.dispatchEvent(new Event('aura:wishlist-updated'));
}

export function getWishlist() {
  const wishlist = readJson('aura_wishlist', []);
  return Array.isArray(wishlist) ? wishlist : [];
}

export function toggleWishlist(product) {
  const wishlist = getWishlist();
  const exists = wishlist.some(item => productMatches(item, product));
  const productId = String(product._id || product.id);
  const next = exists
    ? wishlist.filter(item => !productMatches(item, product))
    : [...wishlist, { ...product, id: productId, productId, legacyId: product.legacyId ?? null }];
  saveWishlist(next);
  return next;
}

export function productMatches(item, product) {
  const productId = String(product._id || product.id || '');
  const storedId = String(item.productId || item._id || item.id || '');
  if (productId && storedId === productId) return true;
  if (product.legacyId !== undefined && product.legacyId !== null) {
    return String(item.legacyId ?? item.id ?? '') === String(product.legacyId);
  }
  return false;
}

export function addToCart(product, quantity = 1) {
  if (Number(product.stock) <= 0) return false;
  const cart = getCart();
  const item = cart.find(entry => productMatches(entry, product));
  const productId = String(product._id || product.id);
  if (item) {
    item.id = productId;
    item.productId = productId;
    item.legacyId = product.legacyId ?? item.legacyId ?? null;
    item.quantity = Math.min(product.stock, (Number(item.quantity) || 0) + quantity);
  } else {
    cart.push({
      id: productId,
      productId,
      legacyId: product.legacyId ?? null,
      name: product.name,
      price: product.price,
      image: product.image,
      stock: product.stock,
      quantity: Math.min(product.stock, quantity)
    });
  }
  saveCart(cart);
  return true;
}

export function getRecentlyViewed() {
  const products = readJson('aura_recently_viewed', []);
  return Array.isArray(products) ? products : [];
}

export function recordRecentlyViewed(product) {
  const products = getRecentlyViewed().filter(item => !productMatches(item, product));
  products.unshift({ id: String(product._id || product.id), legacyId: product.legacyId ?? null });
  localStorage.setItem('aura_recently_viewed', JSON.stringify(products.slice(0, 8)));
}
