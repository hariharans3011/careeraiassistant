window.CareerAPI = (() => {
  async function request(url, options = {}) {
    const opts = {
      credentials: 'same-origin',
      ...options,
    };
    const res = await fetch(url, opts);
    const contentType = res.headers.get('content-type') || '';
    let data = null;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }
    if (!res.ok) {
      const msg =
        (data && typeof data === 'object' && (data.detail || data.message)) ||
        (typeof data === 'string' && data) ||
        `Request failed (${res.status})`;
      throw new Error(msg);
    }
    return data;
  }

  return {
    getSession: () => request('/api/session'),
    analyzeProfile: (formData) =>
      request('/api/profile/analyze', {
        method: 'POST',
        body: formData,
      }),
    deleteDocuments: () =>
      request('/api/profile/documents', { method: 'DELETE' }),
    runATS: () =>
      request('/api/ats/analyze', { method: 'POST' }),
    runUpgrader: () =>
      request('/api/upgrader/analyze', { method: 'POST' }),
    generateResume: (payload) =>
      request('/api/upgrader/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    startInterview: (setup) =>
      request('/api/interview/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setup),
      }),
    submitInterviewAnswer: (payload) =>
      request('/api/interview/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    finishInterview: (payload) =>
      request('/api/interview/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    listReports: () => request('/api/reports'),
    getReport: (id) => request(`/api/reports/${encodeURIComponent(id)}`),
    deleteReport: (id) =>
      request(`/api/reports/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    updateSettings: (payload) =>
      request('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    purgeAll: () => request('/api/session/purge', { method: 'DELETE' }),
  };
})();
