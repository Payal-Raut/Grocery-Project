import apiClient from './client';

export const orderApi = {
    // Customer Order Endpoints
    create: (orderData) => apiClient.post('/api/order/create', orderData),
    getUserOrders: () => apiClient.get('/api/order/user'),
    cancelOrder: (id, reason) => apiClient.post(`/api/order/cancel/${id}`, { reason }),
    requestReturn: (id, formData) => apiClient.post(`/api/order/return/${id}`, formData),
    requestReplacement: (id, formData) => apiClient.post(`/api/order/replace/${id}`, formData),

    // Seller / Admin Endpoints
    getSellerOrders: () => apiClient.get('/api/order/seller/list'),
    updateStatus: (id, status) => apiClient.patch(`/api/order/status/${id}`, { status }),
    reviewReturn: (id, payload) => apiClient.patch(`/api/order/seller/return-review/${id}`, payload),
    reviewReplacement: (id, payload) => apiClient.patch(`/api/order/seller/replace-review/${id}`, payload),

    // Razorpay Payment Endpoints
    createRazorpayOrder: (amount) => apiClient.post('/api/payment/create-order', { amount }),
    verifyPayment: (paymentDetails) => apiClient.post('/api/payment/verify', paymentDetails),
    getRazorpayKey: () => apiClient.get('/api/payment/key'),
};

export default orderApi;