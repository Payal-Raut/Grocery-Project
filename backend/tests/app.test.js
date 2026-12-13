import { test, describe } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import app from '../app.js';

const runAppRequest = ({ method = 'GET', url = '/', body = undefined, headers = {} }) => {
    return new Promise((resolve) => {
        const req = {
            method,
            url,
            originalUrl: url,
            headers: { ...headers },
            cookies: {},
            socket: { remoteAddress: '127.0.0.1' },
            body,
            query: {},
            params: {},
        };

        const res = {
            statusCode: 200,
            headers: {},
            setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
            getHeader(k) { return this.headers[k.toLowerCase()]; },
            removeHeader(k) { delete this.headers[k.toLowerCase()]; },
            status(code) { this.statusCode = code; return this; },
            json(payload) { resolve({ statusCode: this.statusCode, body: payload }); },
            send(payload) { resolve({ statusCode: this.statusCode, body: payload }); },
        };

        app.handle(req, res, () => resolve({ statusCode: res.statusCode, body: null }));
    });
};

describe('Grocify Express API Core & Security Routes', () => {
    test('GET /api/health responds with 200 and Grocify service status', async () => {
        const res = await runAppRequest({ method: 'GET', url: '/api/health' });
        assert.strictEqual(res.statusCode, 200);
        assert.strictEqual(res.body.status, 'ok');
        assert.strictEqual(res.body.service, 'Grocify API');
        assert.ok(res.body.timestamp);
    });

    test('GET /api/health/metrics returns memory, process, and database telemetry', async () => {
        const res = await runAppRequest({ method: 'GET', url: '/api/health/metrics' });
        assert.strictEqual(res.statusCode, 200);
        assert.ok(res.body.memory?.rssMB);
        assert.ok(res.body.process?.nodeVersion);
        assert.ok(res.body.database?.status);
    });

    test('GET / responds with Grocify welcome banner', async () => {
        const res = await runAppRequest({ method: 'GET', url: '/' });
        assert.strictEqual(res.statusCode, 200);
        assert.ok(String(res.body).includes('Grocify API is running'));
    });

    test('GET /api/order/user rejects unauthenticated visitors with 401', async () => {
        const res = await runAppRequest({ method: 'GET', url: '/api/order/user' });
        assert.strictEqual(res.statusCode, 401);
        assert.strictEqual(res.body.success, false);
    });

    test('GET /api/seller/analytics rejects unauthenticated requests with 401', async () => {
        const res = await runAppRequest({ method: 'GET', url: '/api/seller/analytics' });
        assert.strictEqual(res.statusCode, 401);
        assert.strictEqual(res.body.success, false);
    });

    test('POST /api/payment/verify rejects tampered HMAC signature when secret is configured', async () => {
        const prevSecret = process.env.RAZORPAY_KEY_SECRET;
        process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_123';

        try {
            const badRes = await runAppRequest({
                method: 'POST',
                url: '/api/payment/verify',
                body: {
                    razorpay_order_id: 'order_123',
                    razorpay_payment_id: 'pay_456',
                    razorpay_signature: 'invalid_signature',
                },
            });
            assert.strictEqual(badRes.statusCode, 400);
            assert.strictEqual(badRes.body.verified, false);

            const validSig = crypto
                .createHmac('sha256', 'test_rzp_secret_123')
                .update('order_123|pay_456')
                .digest('hex');

            const goodRes = await runAppRequest({
                method: 'POST',
                url: '/api/payment/verify',
                body: {
                    razorpay_order_id: 'order_123',
                    razorpay_payment_id: 'pay_456',
                    razorpay_signature: validSig,
                },
            });
            assert.strictEqual(goodRes.statusCode, 200);
            assert.strictEqual(goodRes.body.verified, true);
        } finally {
            if (prevSecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
            else process.env.RAZORPAY_KEY_SECRET = prevSecret;
        }
    });

    test('POST /api/ai/chat handles fallback policy replies safely', async () => {
        const emptyRes = await runAppRequest({
            method: 'POST',
            url: '/api/ai/chat',
            body: { message: '' },
        });
        assert.strictEqual(emptyRes.statusCode, 400);

        const policyRes = await runAppRequest({
            method: 'POST',
            url: '/api/ai/chat',
            body: { message: 'What is your return and refund policy?' },
        });
        assert.strictEqual(policyRes.statusCode, 200);
        assert.strictEqual(policyRes.body.success, true);
        assert.ok(policyRes.body.reply.toLowerCase().includes('7 days'));
    });
});