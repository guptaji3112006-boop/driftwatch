export async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
    },
  })

  // Expired or invalid token: go back to the login page
  if (res.status === 401 && localStorage.getItem('token')) {
    localStorage.removeItem('token')
    window.location.reload()
  }
  return res
}