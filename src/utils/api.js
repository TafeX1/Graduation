export function getStoredSession() {
    try {
        const raw = sessionStorage.getItem('library_user')
        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}

export function setStoredSession(sessionData) {
    sessionStorage.setItem('library_user', JSON.stringify(sessionData))
}

export function clearStoredSession() {
    sessionStorage.removeItem('library_user')
}

export async function apiRequest(url, options = {}) {
    const session = getStoredSession()
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    }

    if (session?.token && !headers.Authorization) {
        headers.Authorization = `Bearer ${session.token}`
    }

    const response = await fetch(url, {
        ...options,
        headers,
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
        if (response.status === 401 && !url.startsWith('/api/auth/')) {
            clearStoredSession()
            window.location.replace('/')
        }
        throw new Error(data.error || 'تعذر تنفيذ الطلب، حاول مرة أخرى')
    }

    return data
}
