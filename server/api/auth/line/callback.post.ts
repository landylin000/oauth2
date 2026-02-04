/**
 * LINE Login Token Exchange API
 *
 * LINE 的 OAuth2 流程需要 Channel Secret 來交換 access token
 * 這個 secret 不能暴露在前端，所以需要透過後端處理
 */

interface LineTokenResponse {
  access_token: string
  token_type: string
  refresh_token: string
  expires_in: number
  scope: string
  id_token?: string
}

interface LineProfile {
  userId: string
  displayName: string
  pictureUrl?: string
  statusMessage?: string
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { code } = body

  if (!code) {
    throw createError({
      statusCode: 400,
      message: 'Authorization code is required'
    })
  }

  const config = useRuntimeConfig()
  const channelId = config.public.lineChannelId
  const channelSecret = config.lineChannelSecret // 從 server-only 設定取得
  const redirectUri = config.public.lineCallbackUrl

  if (!channelSecret) {
    throw createError({
      statusCode: 500,
      message: 'LINE Channel Secret is not configured'
    })
  }

  // Debug: 記錄設定值
  console.log('LINE Config:', {
    channelId,
    redirectUri,
    hasSecret: !!channelSecret
  })

  try {
    // Step 1: 用 authorization code 交換 access token
    const tokenParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: redirectUri,
      client_id: channelId,
      client_secret: channelSecret
    })

    console.log('Sending token request to LINE...')

    const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: tokenParams
    })

    console.log('LINE token response status:', tokenRes.status)

    if (!tokenRes.ok) {
      const errorData = await tokenRes.text()
      console.error('LINE token error response:', errorData)
      throw new Error(`LINE token exchange failed (${tokenRes.status}): ${errorData}`)
    }

    const tokenResponse: LineTokenResponse = await tokenRes.json()
    console.log('LINE token received successfully')

    // Step 2: 用 access token 取得使用者資訊
    const profileRes = await fetch('https://api.line.me/v2/profile', {
      headers: {
        Authorization: `Bearer ${tokenResponse.access_token}`
      }
    })

    if (!profileRes.ok) {
      throw new Error('Failed to fetch LINE profile')
    }

    const profile: LineProfile = await profileRes.json()

    // 回傳使用者資訊給前端
    return {
      success: true,
      user: {
        userId: profile.userId,
        displayName: profile.displayName,
        pictureUrl: profile.pictureUrl || '',
        statusMessage: profile.statusMessage || ''
      },
      accessToken: tokenResponse.access_token
    }

  } catch (error: any) {
    console.error('LINE token exchange failed:', error)
    throw createError({
      statusCode: 500,
      message: error.message || 'Failed to exchange LINE token'
    })
  }
})
