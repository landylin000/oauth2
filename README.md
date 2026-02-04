# OAuth 2.0 Nuxt Demo

使用 Google OAuth 2.0 和 PKCE 流程的 Nuxt 3 示例应用程式。

## 功能

- ✅ Google OAuth 2.0 登入
- ✅ PKCE 安全流程
- ✅ 使用者資訊取得
- ✅ Token 管理
- ✅ 受保護頁面

## 環境變數

建立 `.env.local` 檔案：

```env
NUXT_PUBLIC_GOOGLE_CLIENT_ID=你的_Client_ID
NUXT_PUBLIC_GOOGLE_CALLBACK_URL=http://localhost:3000/callback
NUXT_GOOGLE_CLIENT_SECRET=你的_Client_Secret
```

## 安裝與執行

```bash
# 安裝依賴
npm install

# 開發模式（localhost:3000）
npm run dev

# 建置生產版本
npm run build

# 預覽生產版本
npm run preview
```

## 頁面路由

- `/` - 首頁（登入/登出）
- `/callback` - OAuth 回調頁面
- `/protected` - 受保護頁面（需要登入）

## Google Cloud 設定

1. 進入 [Google Cloud Console](https://console.cloud.google.com/)
2. 建立新專案
3. 啟用 Google+ API
4. 建立 OAuth 2.0 Consent Screen
5. 建立 OAuth 2.0 Client ID（Web Application）
   - **Authorized JavaScript origins**: `http://localhost:3000`
   - **Authorized redirect URIs**: `http://localhost:3000/callback`
6. 複製 Client ID 和 Client Secret 到 `.env.local`

## 工作流程

1. 使用者點擊「Sign in with Google」
2. 重導向到 Google 登入頁面
3. 使用者授權後，重導向到 `/callback`
4. 應用程式交換授權碼取得 Token
5. 解析 ID Token 並儲存使用者資訊
6. 重導向到首頁，顯示使用者資訊

## 安全特性

- ✅ PKCE（Proof Key for Code Exchange）- 防止授權碼竊取
- ✅ State 驗證 - 防止 CSRF 攻擊
- ✅ Session Storage - Token 儲存在瀏覽器 session 中
- ✅ Middleware 保護 - 保護需要登入的頁面
