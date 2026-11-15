const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

class ApiClient {
    constructor(baseURL) {
        this.baseURL = baseURL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const isFormData = options.body instanceof FormData;

        // Auto-omit Content-Type for FormData so browser sets multipart boundary
        const headers = {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(options.headers || {}),
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), options.timeout || 25000);

        const config = {
            ...options,
            headers,
            credentials: 'include', // Includes HTTP-only cookies
            signal: controller.signal,
        };

        if (options.body && typeof options.body === 'object' && !isFormData) {
            config.body = JSON.stringify(options.body);
        }

        try {
            const response = await fetch(url, config);
            clearTimeout(timeoutId);
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                const error = new Error(data.message || `Request failed with status ${response.status}`);
                error.status = response.status;
                error.data = data;
                throw error;
            }

            return data;
        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                const timeoutErr = new Error(`Request timed out after ${options.timeout || 25000}ms`);
                timeoutErr.status = 408;
                throw timeoutErr;
            }
            if (!options.silent && !endpoint.includes('is-auth')) {
                console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, error.message);
            }
            throw error;
        }
    }

    get(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'GET' });
    }

    post(endpoint, body, options = {}) {
        return this.request(endpoint, { ...options, method: 'POST', body });
    }

    put(endpoint, body, options = {}) {
        return this.request(endpoint, { ...options, method: 'PUT', body });
    }

    patch(endpoint, body, options = {}) {
        return this.request(endpoint, { ...options, method: 'PATCH', body });
    }

    delete(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'DELETE' });
    }
}

export const apiClient = new ApiClient(BASE_URL);
export default apiClient;