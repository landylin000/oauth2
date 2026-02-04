/**
 * Authentication middleware
 * 用於保護需要登入的頁面
 */
export default defineNuxtRouteMiddleware(() => {
  // 只在 client 端執行
  if (import.meta.server) return

  const { isAuthenticated } = useAuth()

  if (!isAuthenticated.value) {
    return navigateTo('/')
  }
})
