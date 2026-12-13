import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const LOG_DIR = path.resolve('logs');
const LOG_FILE = path.join(LOG_DIR, 'grocify.log');

const ensureLogDir = () => {
    if (!fs.existsSync(LOG_DIR)) {
        fs.mkdirSync(LOG_DIR, { recursive: true });
    }
};

export const writeStructuredLog = (entry) => {
    const payload = JSON.stringify({
        timestamp: new Date().toISOString(),
        service: 'grocify-api',
        ...entry,
    });

    if (process.env.NODE_ENV !== 'test') {
        try {
            ensureLogDir();
            fs.appendFile(LOG_FILE, payload + '\n', () => { });
        } catch {
            // Never crash request handling on log write failure
        }
    }
};

export const requestLogger = (req, res, next) => {
    const start = Date.now();
    const requestId = req.headers?.['x-request-id'] || crypto.randomUUID();
    req.requestId = requestId;

    if (typeof res.setHeader === 'function') {
        res.setHeader('X-Request-Id', requestId);
    }

    if (typeof res.on === 'function') {
        res.on('finish', () => {
            const durationMs = Date.now() - start;
            const statusCode = res.statusCode || 200;
            const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';

            writeStructuredLog({
                level,
                requestId,
                method: req.method,
                path: req.originalUrl || req.url,
                statusCode,
                durationMs,
                ip: req.ip || req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown',
                userId: req.userId || 'anonymous',
            });
        });
    }

    next();
};