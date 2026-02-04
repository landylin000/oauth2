export default defineNuxtConfig({
  devtools: { enabled: true },

  // 執行時設定
  runtimeConfig: {
    // Server-only 設定（不會暴露給前端）
    lineChannelSecret: 'bd11219251bde6cd7c8ba8290909f437',

    public: {
      // Google Identity Services
      googleClientId: '812847261184-g6vskecebt2flg391fj0n0o14ci82744.apps.googleusercontent.com',

      // Facebook Login - 從 Facebook Developer Console 取得
      // https://developers.facebook.com/
      facebookAppId: '2109112783194111',

      // LINE Login - 從 LINE Developer Console 取得
      // https://developers.line.biz/
      lineChannelId: '2009011824',
      lineCallbackUrl: 'http://localhost:3000/callback/line'
    }
  },

  app: {
    head: {
      title: 'OAuth2 Demo',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        // 使用空白的 favicon 移除預設圖示
        { rel: 'icon', href: 'data:,' }
      ]
    }
  },

  compatibilityDate: '2024-11-01'
})
