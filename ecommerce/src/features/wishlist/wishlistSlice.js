import { createSlice } from '@reduxjs/toolkit';
import { getWishlist, productMatches } from '../../utils/store';

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: getWishlist(),
  reducers: {
    toggleWishlistItem(state, action) {
      const product = action.payload;
      const existingIndex = state.findIndex(item => productMatches(item, product));
      if (existingIndex >= 0) {
        state.splice(existingIndex, 1);
        return;
      }

      const productId = String(product._id || product.id);
      state.push({
        ...product,
        id: productId,
        productId,
        legacyId: product.legacyId ?? null
      });
    }
  }
});

export const { toggleWishlistItem } = wishlistSlice.actions;
export default wishlistSlice.reducer;
