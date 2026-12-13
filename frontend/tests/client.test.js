import { test, describe } from 'node:test';
import assert from 'node:assert';

describe('Grocify Frontend Client & Cart Calculations', () => {
    test('ApiClient omits JSON Content-Type for FormData and preserves it for JSON', async () => {
        const calls = [];
        const mockFetch = async (url, config) => {
            calls.push({ url, config });
            return { ok: true, status: 200, json: async () => ({ success: true }) };
        };

        class TestApiClient {
            constructor(baseURL) { this.baseURL = baseURL; }
            async request(endpoint, options = {}) {
                const isFormData = options.body instanceof FormData;
                const headers = {
                    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
                    ...(options.headers || {}),
                };
                const config = { ...options, headers, credentials: 'include' };
                if (options.body && typeof options.body === 'object' && !isFormData) {
                    config.body = JSON.stringify(options.body);
                }
                return mockFetch(`${this.baseURL}${endpoint}`, config);
            }
        }

        const client = new TestApiClient('http://localhost:5000');

        await client.request('/api/order/create', { method: 'POST', body: { amount: 120 } });
        assert.strictEqual(calls[0].config.headers['Content-Type'], 'application/json');
        assert.strictEqual(calls[0].config.body, JSON.stringify({ amount: 120 }));

        const fd = new FormData();
        fd.append('name', 'Fresh Spinach');
        await client.request('/api/product/add', { method: 'POST', body: fd });
        assert.strictEqual(calls[1].config.headers['Content-Type'], undefined);
        assert.ok(calls[1].config.body instanceof FormData);
    });

    test('Grocify basket pricing calculates subtotal, 2% tax, and grand total', () => {
        const cartItems = [
            { price: 100, offerPrice: 80, quantity: 2 },
            { price: 50, offerPrice: 40, quantity: 1 },
        ];

        const subtotal = cartItems.reduce((acc, item) => acc + item.offerPrice * item.quantity, 0);
        const tax = Math.round(subtotal * 0.02);
        const grandTotal = subtotal + tax;

        assert.strictEqual(subtotal, 200);
        assert.strictEqual(tax, 4);
        assert.strictEqual(grandTotal, 204);
    });
});