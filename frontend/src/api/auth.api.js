import apiClient from './client';

export const authApi = {
    // User Auth & Account
    login: (credentials) => apiClient.post('/api/user/login', credentials),
    register: (userData) => apiClient.post('/api/user/register', userData),
    verifyEmail: (token) => apiClient.post('/api/user/verify-email', { token }),
    forgotPassword: (email) => apiClient.post('/api/user/forgot-password', { email }),
    resetPassword: (token, password) => apiClient.post('/api/user/reset-password', { token, password }),
    checkAuth: () => apiClient.get('/api/user/is-auth', { silent: true }),
    logout: () => apiClient.get('/api/user/logout'),
    updateProfile: (data) => apiClient.put('/api/user/profile', data),
    syncCart: (cartItems) => apiClient.post('/api/user/cart/sync', { cartItems }, { silent: true }),
    getWishlist: () => apiClient.get('/api/user/wishlist', { silent: true }),
    toggleWishlist: (productId) => apiClient.post('/api/user/wishlist/toggle', { productId }),

    // Seller / Admin Auth & Management
    sellerLogin: (credentials) => apiClient.post('/api/seller/login', credentials),
    checkSellerAuth: () => apiClient.get('/api/seller/is-auth', { silent: true }),
    sellerLogout: () => apiClient.get('/api/seller/logout'),
    getAnalytics: () => apiClient.get('/api/seller/analytics'),
    getCustomers: () => apiClient.get('/api/seller/customers'),
    getCustomerOrders: (id) => apiClient.get(`/api/seller/customers/${id}/orders`),
    toggleCustomerStatus: (id, isActive) => apiClient.patch(`/api/seller/customers/${id}/status`, { isActive }),
};

export default authApi;