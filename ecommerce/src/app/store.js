import { configureStore } from '@reduxjs/toolkit';
import { auraApi } from '../services/api';
import cartReducer from '../features/cart/cartSlice';
import wishlistReducer from '../features/wishlist/wishlistSlice';
import { saveCart, saveWishlist } from '../utils/store';

export const store = configureStore({
  reducer: {
    [auraApi.reducerPath]: auraApi.reducer,
    cart: cartReducer,
    wishlist: wishlistReducer
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware().concat(auraApi.middleware)
});

let previousCart = store.getState().cart;
let previousWishlist = store.getState().wishlist;

store.subscribe(() => {
  const { cart, wishlist } = store.getState();
  if (cart !== previousCart) {
    previousCart = cart;
    saveCart(cart);
  }
  if (wishlist !== previousWishlist) {
    previousWishlist = wishlist;
    saveWishlist(wishlist);
  }
});
