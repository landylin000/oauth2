/**
 * Google Identity Services (GIS) Authentication Composable
 *
 * 使用 Google 官方推薦的 GIS SDK 實作登入功能
 * 優點：
 * - 不需要 client_secret（更安全）
 * - 不需要手動處理 OAuth2 流程
 * - 內建 UI 組件
 * - 自動處理 token 更新
 *
 * 文件：https://developers.google.com/identity/gsi/web
 */

// ============================================
// 型別定義
// ============================================

/** Google 使用者資訊結構（從 ID Token 解析） */
interface UserInfo {
  sub: string           // Google 使用者唯一識別碼
  name: string          // 使用者姓名
  email: string         // 電子郵件
  picture: string       // 頭像 URL
  email_verified?: boolean
  given_name?: string   // 名
  family_name?: string  // 姓
}

/** Google GIS Credential Response */
interface CredentialResponse {
  credential: string    // JWT ID Token
  select_by: string     // 選擇方式（btn, auto 等）
}

/** Google GIS 全域物件型別 */
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: GoogleInitConfig) => void
          renderButton: (element: HTMLElement, config: GoogleButtonConfig) => void
          prompt: () => void
          disableAutoSelect: () => void
          revoke: (email: string, callback: () => void) => void
        }
      }
    }
  }
}

interface GoogleInitConfig {
  client_id: string
  callback: (response: CredentialResponse) => void
  auto_select?: boolean
  cancel_on_tap_outside?: boolean
}

interface GoogleButtonConfig {
  type?: 'standard' | 'icon'
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  logo_alignment?: 'left' | 'center'
  width?: number
  locale?: string
}

// ============================================
// Composable 主體
// ============================================

export const useAuth = () => {
  // 取得 Nuxt runtime config
  const config = useRuntimeConfig()

  // 使用 Nuxt 的 useState 管理使用者狀態（跨組件共享）
  const user = useState<UserInfo | null>('user', () => null)

  // 計算屬性：是否已登入
  const isAuthenticated = computed(() => !!user.value)

  // GIS SDK 是否已載入
  const isGoogleLoaded = useState<boolean>('googleLoaded', () => false)

  // ============================================
  // GIS SDK 初始化
  // ============================================

  /**
   * 載入 Google Identity Services SDK
   * 動態載入 script 標籤
   */
  function loadGoogleScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      // 如果已經載入，直接返回
      if (window.google?.accounts) {
        resolve()
        return
      }

      // 檢查是否已有 script 標籤
      if (document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
        // 等待載入完成
        const checkLoaded = setInterval(() => {
          if (window.google?.accounts) {
            clearInterval(checkLoaded)
            resolve()
          }
        }, 100)
        return
      }

      // 動態建立 script 標籤
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true

      script.onload = () => {
        isGoogleLoaded.value = true
        resolve()
      }

      script.onerror = () => {
        reject(new Error('Failed to load Google Identity Services SDK'))
      }

      document.head.appendChild(script)
    })
  }

  /**
   * 初始化 Google Identity Services
   * 設定 client_id 和 callback
   */
  async function initializeGoogle() {
    // SSR 環境下不執行
    if (import.meta.server) return

    await loadGoogleScript()

    const clientId = String(config.public.googleClientId || '')

    if (!clientId) {
      console.error('Google Client ID is not configured')
      return
    }

    // 初始化 GIS
    window.google?.accounts.id.initialize({
      client_id: clientId,
      callback: handleCredentialResponse,  // 登入成功的 callback
      auto_select: false,                   // 不自動選擇帳號
      cancel_on_tap_outside: true           // 點擊外部取消
    })
  }

  /**
   * 處理 Google 登入回應
   * 當使用者完成登入後，GIS 會呼叫此 callback
   *
   * @param response - 包含 JWT ID Token 的回應
   */
  function handleCredentialResponse(response: CredentialResponse) {
    // 解析 JWT ID Token 取得使用者資訊
    const userData = parseJwt(response.credential)

    if (userData) {
      // 儲存使用者資訊
      user.value = userData

      // 儲存 token 到 sessionStorage
      sessionStorage.setItem('id_token', response.credential)
      sessionStorage.setItem('user', JSON.stringify(userData))

      console.log('Login successful:', userData.email)
    }
  }

  /**
   * 解析 JWT Token（ID Token）
   * 注意：這只是解碼，不驗證簽章（GIS SDK 已驗證）
   *
   * @param token - JWT Token 字串
   * @returns 解析後的使用者資訊
   */
  function parseJwt(token: string): UserInfo | null {
    try {
      // JWT 格式：header.payload.signature
      const payload = token.split('.')[1]
      // Base64URL 解碼，正確處理 Unicode（中文等）
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      )
      return JSON.parse(jsonPayload)
    } catch {
      console.error('Failed to parse JWT token')
      return null
    }
  }

  // ============================================
  // 登入/登出功能
  // ============================================

  /**
   * 渲染 Google 登入按鈕
   * 在指定的 DOM 元素中顯示 Google 官方登入按鈕
   *
   * @param elementId - 要渲染按鈕的元素 ID
   * @param options - 按鈕樣式選項
   */
  async function renderLoginButton(
    elementId: string,
    options: GoogleButtonConfig = {}
  ) {
    await initializeGoogle()

    const element = document.getElementById(elementId)
    if (!element) {
      console.error(`Element with id "${elementId}" not found`)
      return
    }

    // 預設按鈕樣式
    const buttonConfig: GoogleButtonConfig = {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      ...options
    }

    window.google?.accounts.id.renderButton(element, buttonConfig)
  }

  /**
   * 顯示 One Tap 登入提示
   * 在頁面右上角顯示快速登入提示
   */
  async function showOneTap() {
    await initializeGoogle()
    window.google?.accounts.id.prompt()
  }

  /**
   * 登出
   * 清除本地儲存的使用者資訊
   */
  function logout() {
    // 清除使用者狀態
    user.value = null

    // 清除 sessionStorage
    sessionStorage.removeItem('id_token')
    sessionStorage.removeItem('user')

    // 通知 Google 停止自動選擇
    window.google?.accounts.id.disableAutoSelect()

    // 可選：撤銷 Google 的授權（會讓使用者下次需要重新同意）
    // const email = user.value?.email
    // if (email) {
    //   window.google?.accounts.id.revoke(email, () => {
    //     console.log('Consent revoked')
    //   })
    // }

    console.log('Logged out')
  }

  /**
   * 初始化認證狀態
   * 在應用程式啟動時呼叫，檢查是否有有效的登入狀態
   */
  function initAuth() {
    if (import.meta.server) return

    // 嘗試從 sessionStorage 恢復使用者資訊
    const savedUser = sessionStorage.getItem('user')
    if (savedUser) {
      try {
        user.value = JSON.parse(savedUser)
      } catch {
        // 資料損壞，清除
        sessionStorage.removeItem('user')
        sessionStorage.removeItem('id_token')
      }
    }
  }

  /**
   * 取得目前的 ID Token
   * @returns ID Token 或 null
   */
  function getIdToken(): string | null {
    if (import.meta.server) return null
    return sessionStorage.getItem('id_token')
  }

  // ============================================
  // 匯出 Composable API
  // ============================================

  return {
    // 狀態
    user,                  // 目前登入的使用者資訊
    isAuthenticated,       // 是否已登入
    isGoogleLoaded,        // GIS SDK 是否已載入

    // 方法
    initializeGoogle,      // 初始化 GIS（通常自動呼叫）
    renderLoginButton,     // 渲染 Google 登入按鈕
    showOneTap,            // 顯示 One Tap 登入提示
    logout,                // 登出
    initAuth,              // 初始化認證狀態
    getIdToken             // 取得 ID Token
  }
}
