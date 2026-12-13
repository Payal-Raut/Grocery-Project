import apiClient from './client';

export const supportApi = {
    createTicket: (data) => apiClient.post('/api/ticket/create', data),
    getMyTickets: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return apiClient.get(`/api/ticket/my-tickets${qs ? `?${qs}` : ''}`);
    },
    getAllTickets: () => apiClient.get('/api/ticket/seller/list'),
    replyTicket: (id, payload) => apiClient.patch(`/api/ticket/seller/reply/${id}`, payload),

    // AI Chatbot
    sendChatMessage: (message, history = []) => apiClient.post('/api/ai/chat', { message, history }),
};

export default supportApi;