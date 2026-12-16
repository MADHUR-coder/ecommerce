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

export function getWishlist() {
  const wishlist = readJson('aura_wishlist', []);
  return Array.isArray(wishlist) ? wishlist : [];
}

export function toggleWishlist(product) {
  const wishlist = getWishlist();
  const exists = wishlist.some(item => Number(item.id) === Number(product.id));
  const next = exists ? wishlist.filter(item => Number(item.id) !== Number(product.id)) : [...wishlist, product];
  localStorage.setItem('aura_wishlist', JSON.stringify(next));
  window.dispatchEvent(new Event('aura:wishlist-updated'));
  return next;
}

export function addToCart(product, quantity = 1) {
  if (Number(product.stock) <= 0) return false;
  const cart = getCart();
  const item = cart.find(entry => Number(entry.id) === Number(product.id));
  if (item) item.quantity = (Number(item.quantity) || 0) + quantity;
  else cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, quantity });
  saveCart(cart);
  return true;
}

export function getRecentlyViewed() {
  const products = readJson('aura_recently_viewed', []);
  return Array.isArray(products) ? products : [];
}

export function recordRecentlyViewed(product) {
  const products = getRecentlyViewed().filter(item => Number(item.id) !== Number(product.id));
  products.unshift({ id: product.id });
  localStorage.setItem('aura_recently_viewed', JSON.stringify(products.slice(0, 8)));
}
