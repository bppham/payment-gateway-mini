const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

export async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const { headers, ...restOptions } = options || {};

    const res = await fetch(`${BASE_URL}${endpoint}`, {
        ...restOptions,
        headers: {
            'Content-Type': 'application/json',
            ...headers,
        },
    });

    const json = await res.json();
    if (!res.ok) {
        // Nối mảng lỗi validation nếu có
        const message = Array.isArray(json.message) ? json.message.join(', ') : json.message;
        throw new Error(message || 'Lỗi khi gọi API');
    }
    return json.data;
}
