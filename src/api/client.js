async function request(url, options = {}) {
  const { adminPin, headers = {}, ...rest } = options
  const finalHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  }
  if (adminPin) {
    finalHeaders['x-admin-pin'] = adminPin
  }

  const res = await fetch(url, {
    ...rest,
    headers: finalHeaders,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'GENERIC')
    err.code = data.error || 'GENERIC'
    err.status = res.status
    throw err
  }
  return data
}

export const api = {
  getHealth: () => request('/api/health'),
  getSettings: () => request('/api/settings'),
  updateSettings: (payload, adminPin) =>
    request('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      adminPin,
    }),
  verifyAdmin: (pin) =>
    request('/api/admin/verify', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
  getServices: (all = false) => request(`/api/services${all ? '?all=true' : ''}`),
  createService: (payload, adminPin) =>
    request('/api/services', {
      method: 'POST',
      body: JSON.stringify(payload),
      adminPin,
    }),
  updateService: (id, payload, adminPin) =>
    request(`/api/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      adminPin,
    }),
  deleteService: (id, adminPin) =>
    request(`/api/services/${id}`, {
      method: 'DELETE',
      adminPin,
    }),
  getPortfolio: () => request('/api/portfolio'),
  createPortfolioCase: (payload, adminPin) =>
    request('/api/portfolio', {
      method: 'POST',
      body: JSON.stringify(payload),
      adminPin,
    }),
  updatePortfolioCase: (id, payload, adminPin) =>
    request(`/api/portfolio/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      adminPin,
    }),
  deletePortfolioCase: (id, adminPin) =>
    request(`/api/portfolio/${id}`, {
      method: 'DELETE',
      adminPin,
    }),
  getSlots: (date) => request(`/api/slots?date=${encodeURIComponent(date)}`),
  createAppointment: (payload, adminPin) =>
    request('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
      adminPin,
    }),
  trackAppointment: (query) =>
    request(`/api/appointments/track?q=${encodeURIComponent(query)}`),
  getAppointments: (filters = {}, adminPin) => {
    const params = new URLSearchParams()
    if (filters.date) params.set('date', filters.date)
    if (filters.status && filters.status !== 'all') params.set('status', filters.status)
    if (filters.search) params.set('search', filters.search)
    const qs = params.toString()
    return request(`/api/appointments${qs ? `?${qs}` : ''}`, { adminPin })
  },
  updateAppointment: (id, payload, adminPin) =>
    request(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      adminPin,
    }),
  deleteAppointment: (id, adminPin) =>
    request(`/api/appointments/${id}`, {
      method: 'DELETE',
      adminPin,
    }),
  getStats: (adminPin) => request('/api/stats', { adminPin }),
}
