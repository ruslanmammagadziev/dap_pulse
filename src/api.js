const request = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Ошибка запроса");
  }

  return response.status === 204 ? null : response.json();
};

const withToken = (token) => ({
  Authorization: `Bearer ${token}`
});

export const fetchContent = () => request("/api/content");

export const loginAdmin = (password) =>
  request("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ password })
  });

export const validateAdminSession = (token) =>
  request("/api/admin/session", { headers: withToken(token) });

export const logoutAdmin = (token) =>
  request("/api/admin/logout", {
    method: "POST",
    headers: withToken(token)
  });

export const createActivity = (token, activity) =>
  request("/api/admin/activities", {
    method: "POST",
    headers: withToken(token),
    body: JSON.stringify(activity)
  });

export const deleteActivity = (token, id) =>
  request(`/api/admin/activities/${id}`, {
    method: "DELETE",
    headers: withToken(token)
  });
