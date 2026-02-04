/**
 * Facebook Login SDK Authentication Composable
 *
 * 使用 Facebook JavaScript SDK 實作登入功能
 * 文件：https://developers.facebook.com/docs/facebook-login/web
 *
 * 設定步驟：
 * 1. 前往 https://developers.facebook.com/
 * 2. 建立應用程式 → 選擇「消費者」類型
 * 3. 新增「Facebook 登入」產品
 * 4. 設定有效的 OAuth 重新導向 URI
 * 5. 取得 App ID 填入 nuxt.config.ts
 */

// ============================================
// 型別定義
// ============================================

interface FacebookUserInfo {
  id: string
  name: string
  email?: string
  picture?: {
    data: {
      url: string
    }
  }
}

interface FacebookAuthResponse {
  accessToken: string
  userID: string
  expiresIn: number
  signedRequest: string
}

interface FacebookLoginStatus {
  status: 'connected' | 'not_authorized' | 'unknown'
  authResponse?: FacebookAuthResponse
}

/** Facebook SDK 全域物件型別 */
declare global {
  interface Window {
    FB?: {
      init: (config: FacebookInitConfig) => void
      login: (callback: (response: FacebookLoginStatus) => void, options?: { scope: string }) => void
      logout: (callback: () => void) => void
      api: (path: string, callback: (response: FacebookUserInfo) => void) => void
      getLoginStatus: (callback: (response: FacebookLoginStatus) => void) => void
    }
    fbAsyncInit?: () => void
  }
}

interface FacebookInitConfig {
  appId: string
  cookie?: boolean
  xfbml?: boolean
  version: string
}

// ============================================
// Composable 主體
// ============================================

export const useFacebookAuth = () => {
  const config = useRuntimeConfig()

  // 使用者狀態
  const user = useState<FacebookUserInfo | null>('fb_user', () => null)
  const isAuthenticated = computed(() => !!user.value)
  const isFacebookLoaded = useState<boolean>('facebookLoaded', () => false)

  /**
   * 載入 Facebook SDK
   */
  function loadFacebookSdk(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.FB) {
        resolve()
        return
      }

      const appId = String(config.public.facebookAppId || '')
      if (!appId) {
        reject(new Error('Facebook App ID is not configured'))
        return
      }

      // Facebook SDK 初始化 callback
      window.fbAsyncInit = () => {
        window.FB!.init({
          appId: appId,
          cookie: true,
          xfbml: true,
          version: 'v18.0'
        })
        isFacebookLoaded.value = true
        resolve()
      }

      // 載入 SDK
      const script = document.createElement('script')
      script.src = 'https://connect.facebook.net/zh_TW/sdk.js'
      script.async = true
      script.defer = true
      script.onerror = () => reject(new Error('Failed to load Facebook SDK'))
      document.head.appendChild(script)
    })
  }

  /**
   * Facebook 登入
   */
  async function login() {
    await loadFacebookSdk()

    return new Promise<void>((resolve, reject) => {
      window.FB!.login((response) => {
        if (response.status === 'connected') {
          // 登入成功，取得使用者資訊
          fetchUserInfo().then(resolve).catch(reject)
        } else {
          reject(new Error('Facebook login cancelled or failed'))
        }
      }, { scope: 'email,public_profile' })
    })
  }

  /**
   * 取得使用者資訊
   */
  async function fetchUserInfo(): Promise<void> {
    return new Promise((resolve, reject) => {
      window.FB!.api('/me?fields=id,name,email,picture.width(200)', (response) => {
        if (response && response.id) {
          user.value = response
          // 儲存到 sessionStorage
          sessionStorage.setItem('fb_user', JSON.stringify(response))
          resolve()
        } else {
          reject(new Error('Failed to fetch Facebook user info'))
        }
      })
    })
  }

  /**
   * 登出
   */
  async function logout() {
    if (window.FB) {
      window.FB.logout(() => {
        console.log('Facebook logged out')
      })
    }
    user.value = null
    sessionStorage.removeItem('fb_user')
  }

  /**
   * 初始化認證狀態
   */
  function initAuth() {
    if (import.meta.server) return

    const savedUser = sessionStorage.getItem('fb_user')
    if (savedUser) {
      try {
        user.value = JSON.parse(savedUser)
      } catch {
        sessionStorage.removeItem('fb_user')
      }
    }
  }

  /**
   * 轉換為統一的使用者格式
   */
  function getNormalizedUser() {
    if (!user.value) return null
    return {
      provider: 'facebook',
      id: user.value.id,
      name: user.value.name,
      email: user.value.email || '',
      picture: user.value.picture?.data?.url || ''
    }
  }

  return {
    user,
    isAuthenticated,
    isFacebookLoaded,
    login,
    logout,
    initAuth,
    getNormalizedUser
  }
}
