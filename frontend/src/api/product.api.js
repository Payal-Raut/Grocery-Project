import apiClient from './client';

export const productApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams();
        if (params.category) query.append('category', params.category);
        if (params.search) query.append('search', params.search);
        const qs = query.toString() ? `?${query.toString()}` : '';
        return apiClient.get(`/api/product/list${qs}`);
    },
    getTrending: () => apiClient.get('/api/product/trending', { silent: true }),
    getRecommendations: (id) => apiClient.get(`/api/product/recommendations/${id}`, { silent: true }),
    getById: (id) => apiClient.get(`/api/product/${id}`),
    create: (productData) => apiClient.post('/api/product/add', productData),
    update: (id, productData) => apiClient.put(`/api/product/update/${id}`, productData),
    toggleStock: (id, inStock) => apiClient.patch(`/api/product/stock/${id}`, { inStock }),
    delete: (id) => apiClient.delete(`/api/product/${id}`),

    // Reviews
    getReviews: (productId) => apiClient.get(`/api/review/product/${productId}`),
    addReview: (payload) => apiClient.post('/api/review/add', payload),
};

export default productApi;