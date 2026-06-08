import axios from "axios"

function getCsrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/)
  return match?.[1] ?? ""
}

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
})

api.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase()
  if (method === "post" || method === "patch" || method === "delete") {
    const token = getCsrfToken()
    if (token) {
      config.headers.set("X-CSRFToken", token)
    }
  }
  return config
})

export default api
