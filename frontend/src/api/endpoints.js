import api from './api';

// ---- Restaurants & Catalog (Public) ----
export const getRestaurants = async (params = {}) =>
  (await api.get('/restaurants', { params })).data;

export const getCuisines = async () =>
  (await api.get('/restaurants/cuisines')).data;

export const getRestaurant = async (id) =>
  (await api.get(`/restaurants/${id}`)).data;

// ---- Cart (Customer) ----
export const getCart = async () =>
  (await api.get('/cart')).data;

export const addToCart = async (menuItemId, quantity = 1) =>
  (await api.post('/cart/items', { menuItemId, quantity })).data;

export const updateCartItem = async (id, quantity) =>
  (await api.patch(`/cart/items/${id}`, { quantity })).data;

export const removeCartItem = async (id) =>
  (await api.delete(`/cart/items/${id}`)).data;

export const clearCart = async () =>
  (await api.delete('/cart')).data;

// ---- Customer Orders & Reviews ----
export const placeOrder = async (deliveryAddress, paymentMethod) =>
  (await api.post('/orders', { deliveryAddress, paymentMethod })).data;

export const getMyOrders = async () =>
  (await api.get('/orders')).data;

export const getOrder = async (id) =>
  (await api.get(`/orders/${id}`)).data;

export const reviewOrder = async (id, rating, comment) =>
  (await api.post(`/orders/${id}/review`, { rating, comment })).data;

// ---- Addresses (Customer) ----
export const getAddresses = async () =>
  (await api.get('/addresses')).data;

export const createAddress = async (d) =>
  (await api.post('/addresses', d)).data;

export const updateAddress = async (id, d) =>
  (await api.put(`/addresses/${id}`, d)).data;

export const deleteAddress = async (id) =>
  (await api.delete(`/addresses/${id}`)).data;

// ---- Owner ----
export const getOwnerRestaurant = async () =>
  (await api.get('/owner/restaurant')).data;

export const saveOwnerRestaurant = async (d) =>
  (await api.post('/owner/restaurant', d)).data;

export const updateOwnerRestaurant = async (d) =>
  (await api.put('/owner/restaurant', d)).data;

export const toggleRestaurantOpen = async (isOpen) =>
  (await api.patch('/owner/restaurant/open', { isOpen })).data;

export const getOwnerCategories = async () =>
  (await api.get('/owner/categories')).data;

export const createCategory = async (d) =>
  (await api.post('/owner/categories', d)).data;

export const deleteCategory = async (id) =>
  (await api.delete(`/owner/categories/${id}`)).data;

export const getOwnerMenuItems = async () =>
  (await api.get('/owner/menu-items')).data;

export const createMenuItem = async (d) =>
  (await api.post('/owner/menu-items', d)).data;

export const updateMenuItem = async (id, d) =>
  (await api.put(`/owner/menu-items/${id}`, d)).data;

export const deleteMenuItem = async (id) =>
  (await api.delete(`/owner/menu-items/${id}`)).data;

export const getOwnerOrders = async () =>
  (await api.get('/owner/orders')).data;

export const getOwnerOrderItems = async (id) =>
  (await api.get(`/owner/orders/${id}/items`)).data;

export const updateOrderStatus = async (id, status) =>
  (await api.patch(`/owner/orders/${id}/status`, { status })).data;

export const getOwnerStats = async () =>
  (await api.get('/owner/stats')).data;

// ---- Delivery ----
export const getDeliveryQueue = async () =>
  (await api.get('/delivery/orders')).data;

export const getDeliveryOrder = async (id) =>
  (await api.get(`/delivery/orders/${id}`)).data;

export const acceptDelivery = async (id, otp) =>
  (await api.patch(`/delivery/orders/${id}/accept`, { otp })).data;

export const updateDeliveryStatus = async (id, status, otp) =>
  (await api.patch(`/delivery/orders/${id}/status`, { status, otp })).data;

export const getRiderAvailability = async () =>
  (await api.get('/delivery/availability')).data;

export const setRiderAvailability = async (available) =>
  (await api.patch('/delivery/availability', { available })).data;

export const updateRiderLocation = async (id, lat, lng) =>
  (await api.patch(`/delivery/orders/${id}/location`, { lat, lng })).data;

export const getDeliveryStats = async () =>
  (await api.get('/delivery/stats')).data;

// ---- Admin ----
export const getAdminRestaurants = async () =>
  (await api.get('/admin/restaurants')).data;

export const getPendingRestaurants = async () =>
  (await api.get('/admin/restaurants/pending')).data;

export const approveRestaurant = async (id) =>
  (await api.patch(`/admin/restaurants/${id}/approve`)).data;

export const rejectRestaurant = async (id) =>
  (await api.patch(`/admin/restaurants/${id}/reject`)).data;

export const getAdminUsers = async () =>
  (await api.get('/admin/users')).data;

export const getAdminOrders = async () =>
  (await api.get('/admin/orders')).data;

export const getAdminStats = async () =>
  (await api.get('/admin/stats')).data;
