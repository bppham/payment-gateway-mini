const BASE_URL = process.env.NEXT_PUBLIC_API_URL

export async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
        ...options,
    });
    const json = await res.json();
    if (!res.ok) {
        throw new Error(json.message || 'Lỗi khi gọi API');
    }
    return json.data;
}
