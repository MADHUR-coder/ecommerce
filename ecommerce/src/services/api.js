import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
const baseUrl = configuredBaseUrl.endsWith('/') ? configuredBaseUrl : `${configuredBaseUrl}/`;

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
}

export function normalizeProduct(product) {
  if (!product) return product;
  const discount = product.oldPrice && product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  return {
    ...product,
    id: String(product._id || product.id),
    oldPrice: product.oldPrice ?? null,
    discount,
    rating: product.rating ?? 0,
    reviews: product.reviews ?? 0
  };
}

export function normalizeOrder(order) {
  if (!order) return order;
  const items = (order.products || []).map(item => ({
    id: String(item.product?._id || item.product || ''),
    name: item.product?.name || 'Product',
    image: item.product?.image || '',
    quantity: item.quantity,
    price: item.priceAtPurchase
  }));
  return {
    ...order,
    orderId: String(order._id || ''),
    customerName: order.user?.name || '',
    email: order.user?.email || '',
    date: order.createdAt,
    total: order.totalAmount,
    status: order.orderStatus,
    items
  };
}

export function getApiErrorMessage(error) {
  return error?.data?.error || error?.error || error?.message || 'The server request failed. Please try again.';
}

export const auraApi = createApi({
  reducerPath: 'auraApi',
  baseQuery: fetchBaseQuery({
    baseUrl,
    credentials: 'include'
  }),
  tagTypes: ['User', 'LegacyAdmin', 'Product', 'Order', 'OrderSummary'],
  endpoints: builder => ({
    getMe: builder.query({
      query: () => 'auth/me',
      providesTags: ['User']
    }),
    register: builder.mutation({
      query: body => ({ url: 'auth/register', method: 'POST', body }),
      invalidatesTags: ['User']
    }),
    login: builder.mutation({
      query: body => ({ url: 'auth/login', method: 'POST', body }),
      invalidatesTags: ['User']
    }),
    logout: builder.mutation({
      query: () => ({ url: 'auth/logout', method: 'POST' }),
      invalidatesTags: ['User', 'Order']
    }),
    getLegacyAdminSession: builder.query({
      query: () => 'admin/session',
      providesTags: ['LegacyAdmin']
    }),
    legacyAdminLogin: builder.mutation({
      query: body => ({ url: 'admin/login', method: 'POST', body }),
      invalidatesTags: ['LegacyAdmin']
    }),
    legacyAdminLogout: builder.mutation({
      query: () => ({ url: 'admin/session', method: 'DELETE' }),
      invalidatesTags: ['LegacyAdmin']
    }),
    getProducts: builder.query({
      query: params => ({ url: 'products', params: cleanParams(params) }),
      transformResponse: response => ({
        ...response,
        products: (response.products || []).map(normalizeProduct)
      }),
      providesTags: response => [
        { type: 'Product', id: 'LIST' },
        ...(response?.products || []).map(product => ({ type: 'Product', id: product.id }))
      ]
    }),
    getProduct: builder.query({
      query: id => `products/${encodeURIComponent(id)}`,
      transformResponse: response => normalizeProduct(response.product),
      providesTags: product => product ? [{ type: 'Product', id: product.id }] : []
    }),
    createProduct: builder.mutation({
      query: body => ({ url: 'products', method: 'POST', body }),
      transformResponse: response => normalizeProduct(response.product),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }]
    }),
    updateProduct: builder.mutation({
      query: ({ id, ...body }) => ({ url: `products/${encodeURIComponent(id)}`, method: 'PUT', body }),
      transformResponse: response => normalizeProduct(response.product),
      invalidatesTags: (product, error, { id }) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' }
      ]
    }),
    deleteProduct: builder.mutation({
      query: id => ({ url: `products/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: (result, error, id) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' }
      ]
    }),
    createOrder: builder.mutation({
      query: body => ({ url: 'orders', method: 'POST', body }),
      transformResponse: response => normalizeOrder(response.order),
      invalidatesTags: ['Order', 'OrderSummary', 'Product']
    }),
    getMyOrders: builder.query({
      query: params => ({ url: 'orders/my-orders', params: cleanParams(params) }),
      transformResponse: response => ({
        ...response,
        orders: (response.orders || []).map(normalizeOrder)
      }),
      providesTags: ['Order']
    }),
    getOrders: builder.query({
      query: params => ({ url: 'orders', params: cleanParams(params) }),
      transformResponse: response => ({
        ...response,
        orders: (response.orders || []).map(normalizeOrder)
      }),
      providesTags: ['Order']
    }),
    getOrder: builder.query({
      query: id => `orders/${encodeURIComponent(id)}`,
      transformResponse: response => normalizeOrder(response.order),
      providesTags: order => order ? [{ type: 'Order', id: order._id }] : []
    }),
    updateOrderStatus: builder.mutation({
      query: ({ id, orderStatus }) => ({
        url: `orders/${encodeURIComponent(id)}/status`,
        method: 'PUT',
        body: { orderStatus }
      }),
      invalidatesTags: ['Order', 'OrderSummary']
    }),
    getOrderSummary: builder.query({
      query: () => 'orders/summary',
      transformResponse: response => response.summary,
      providesTags: ['OrderSummary']
    })
  })
});

export const {
  useGetMeQuery,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetLegacyAdminSessionQuery,
  useLegacyAdminLoginMutation,
  useLegacyAdminLogoutMutation,
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useCreateOrderMutation,
  useGetMyOrdersQuery,
  useGetOrdersQuery,
  useGetOrderQuery,
  useUpdateOrderStatusMutation,
  useGetOrderSummaryQuery
} = auraApi;
