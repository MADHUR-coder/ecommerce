import { createSlice } from '@reduxjs/toolkit';
import { getCart } from '../../utils/store';
import { productMatches } from '../../utils/store';

const cartSlice = createSlice({
  name: 'cart',
  initialState: getCart(),
  reducers: {
    addCartItem(state, action) {
      const { product, quantity = 1 } = action.payload;
      const productId = String(product._id || product.id);
      const existing = state.find(item => productMatches(item, product));
      if (existing) {
        existing.id = productId;
        existing.productId = productId;
        existing.legacyId = product.legacyId ?? existing.legacyId ?? null;
        existing.name = product.name;
        existing.price = product.price;
        existing.image = product.image;
        existing.stock = product.stock;
        existing.quantity = Math.min(product.stock, (Number(existing.quantity) || 0) + quantity);
      } else {
        state.push({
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
    },
    setCartQuantity(state, action) {
      const { productId, quantity, stock = Infinity } = action.payload;
      const item = state.find(entry => String(entry.productId || entry.id) === String(productId));
      if (item) item.quantity = Math.min(stock, Math.max(1, Number(quantity) || 1));
    },
    removeCartItem(state, action) {
      return state.filter(item => String(item.productId || item.id) !== String(action.payload));
    },
    clearCart() {
      return [];
    }
  }
});

export const { addCartItem, setCartQuantity, removeCartItem, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
