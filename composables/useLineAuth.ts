/**
 * LINE Login Authentication Composable
 *
 * 使用 LINE Login OAuth2 實作登入功能
 * 文件：https://developers.line.biz/en/docs/line-login/
 *
 * 設定步驟：
 * 1. 前往 https://developers.line.biz/console/
 * 2. 建立 Provider → 建立 LINE Login Channel
 * 3. 設定 Callback URL: http://localhost:3000/callback/line
 * 4. 取得 Channel ID 填入 nuxt.config.ts
 * 5. 在「LINE Login」設定中開啟「Email address permission」（需審核）
 */

// ============================================
// 型別定義
// ============================================

interface LineUserInfo {
  userId: string
  displayName: string
  pictureUrl?: string
  statusMessage?: string
}

interface LineIdTokenPayload {
  iss: string
  sub: string       // User ID
  aud: string
  exp: number
  iat: number
  name?: string
  picture?: string
  email?: string
}

interface LineTokenResponse {
  access_token: string
  token_type: string
  refresh_token: string
  expires_in: number
  scope: string
  id_token?: string
}

// LINE OAuth2 端點
const LINE_AUTH_ENDPOINT = 'https://access.line.me/oauth2/v2.1/authorize'
const LINE_TOKEN_ENDPOINT = 'https://api.line.me/oauth2/v2.1/token'
const LINE_PROFILE_ENDPOINT = 'https://api.line.me/v2/profile'

// ============================================
// Composable 主體
// ============================================

export const useLineAuth = () => {
  const config = useRuntimeConfig()

  // 使用者狀態
  const user = useState<LineUserInfo | null>('line_user', () => null)
  const isAuthenticated = computed(() => !!user.value)

  /**
   * 產生隨機字串（用於 state 參數）
   */
  function generateRandomString(length: number): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    const randomValues = crypto.getRandomValues(new Uint8Array(length))
    return Array.from(randomValues)
      .map(v => charset[v % charset.length])
      .join('')
  }

  /**
   * 開始 LINE 登入流程
   * LINE 使用標準 OAuth2 流程，需要頁面跳轉
   */
  function login() {
    const channelId = String(config.public.lineChannelId || '')
    const redirectUri = String(config.public.lineCallbackUrl || '')

    if (!channelId) {
      console.error('LINE Channel ID is not configured')
      alert('Error: LINE Channel ID is not configured')
      return
    }

    // 產生並儲存 state（防 CSRF）
    const state = generateRandomString(32)
    sessionStorage.setItem('line_oauth_state', state)

    // 建構授權 URL
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: channelId,
      redirect_uri: redirectUri,
      state: state,
      scope: 'profile openid email',  // email 需要額外申請權限
      nonce: generateRandomString(32)
    })

    // 導向 LINE 授權頁面
    window.location.href = `${LINE_AUTH_ENDPOINT}?${params}`
  }

  /**
   * 處理 LINE callback
   * 透過後端 API 交換 token（因為需要 Channel Secret）
   *
   * @param code - LINE 回傳的 authorization code
   * @param state - LINE 回傳的 state
   */
  async function handleCallback(code: string, state: string): Promise<boolean> {
    // 驗證 state
    const savedState = sessionStorage.getItem('line_oauth_state')
    if (state !== savedState) {
      throw new Error('State mismatch - possible CSRF attack')
    }

    sessionStorage.removeItem('line_oauth_state')

    // 呼叫後端 API 處理 token 交換
    const response = await $fetch<{
      success: boolean
      user: LineUserInfo
      accessToken: string
    }>('/api/auth/line/callback', {
      method: 'POST',
      body: { code }
    })

    if (response.success && response.user) {
      user.value = response.user
      sessionStorage.setItem('line_user', JSON.stringify(response.user))
      sessionStorage.setItem('line_access_token', response.accessToken)
      return true
    }

    throw new Error('Failed to process LINE login')
  }

  /**
   * 登出
   */
  function logout() {
    user.value = null
    sessionStorage.removeItem('line_user')
    sessionStorage.removeItem('line_access_token')
  }

  /**
   * 初始化認證狀態
   */
  function initAuth() {
    if (import.meta.server) return

    const savedUser = sessionStorage.getItem('line_user')
    if (savedUser) {
      try {
        user.value = JSON.parse(savedUser)
      } catch {
        sessionStorage.removeItem('line_user')
      }
    }
  }

  /**
   * 轉換為統一的使用者格式
   */
  function getNormalizedUser() {
    if (!user.value) return null
    return {
      provider: 'line',
      id: user.value.userId,
      name: user.value.displayName,
      email: '',  // LINE 需要額外申請 email 權限
      picture: user.value.pictureUrl || ''
    }
  }

  return {
    user,
    isAuthenticated,
    login,
    logout,
    handleCallback,
    initAuth,
    getNormalizedUser
  }
}
