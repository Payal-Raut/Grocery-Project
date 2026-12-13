import { test, describe } from 'node:test';
import assert from 'node:assert';
import { processOrderRefund } from '../services/refund.service.js';
import {
    verificationEmailTemplate,
    orderConfirmationTemplate,
    orderCancellationTemplate,
    refundConfirmationTemplate,
} from '../templates/emailTemplates.js';

describe('Grocify Refund & Email Workflow Suite', () => {
    test('processOrderRefund prevents duplicate refunds when already processed', async () => {
        const order = {
            _id: 'ord_dup_1',
            amount: 250,
            isPaid: true,
            transactionId: 'pay_sim_1234',
            refundDetails: {
                status: 'Processed',
                refundId: 'rfnd_existing_99',
                amount: 250,
                method: 'Razorpay (Sandbox)',
            },
        };

        const result = await processOrderRefund(order, 250);
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.alreadyProcessed, true);
        assert.strictEqual(result.refundId, 'rfnd_existing_99');
    });

    test('processOrderRefund requires verified reference for COD refunds', async () => {
        const codOrder = {
            _id: 'ord_cod_1',
            amount: 199,
            isPaid: false,
            transactionId: '',
        };

        const missingRef = await processOrderRefund(codOrder, 199, '');
        assert.strictEqual(missingRef.success, false);
        assert.strictEqual(missingRef.requiresCodReference, true);

        const withRef = await processOrderRefund(codOrder, 199, 'UPI-REF-889900');
        assert.strictEqual(withRef.success, true);
        assert.strictEqual(withRef.refundId, 'UPI-REF-889900');
        assert.strictEqual(withRef.method, 'COD Verified Transfer');
    });

    test('Email templates escape user input and render Grocify branding', () => {
        const verifyHtml = verificationEmailTemplate({
            name: '<script>alert(1)</script>',
            verifyUrl: 'http://localhost:5173/login?verifyToken=abc',
        });
        assert.ok(verifyHtml.includes('Grocify'));
        assert.ok(!verifyHtml.includes('<script>alert(1)</script>'));
        assert.ok(verifyHtml.includes('&lt;script&gt;'));

        const orderHtml = orderConfirmationTemplate({
            order: {
                _id: '67e2589a8f87e63366786400',
                amount: 140,
                paymentMethod: 'COD',
                isPaid: false,
                address: { firstName: 'Aarav', street: 'MG Road', city: 'Mumbai', zipCode: '400001' },
                items: [{ name: 'Organic Tomatoes', quantity: 2, price: 70 }],
            },
        });
        assert.ok(orderHtml.includes('Organic Tomatoes'));
        assert.ok(orderHtml.includes('140'));

        const cancelHtml = orderCancellationTemplate({
            order: { _id: '67e2589a8f87e63366786400', amount: 140, isPaid: true },
            reason: 'Ordered by mistake',
        });
        assert.ok(cancelHtml.includes('Ordered by mistake'));

        const refundHtml = refundConfirmationTemplate({
            order: { _id: '67e2589a8f87e63366786400' },
            refundAmount: 140,
            refundId: 'rfnd_123',
        });
        assert.ok(refundHtml.includes('rfnd_123'));
    });
});