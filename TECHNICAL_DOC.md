# Google OAuth2 技術文件

## 專案概述

本專案使用 **Nuxt 3** + **Vue 3** + **Google Identity Services (GIS)** 實作 OAuth2/OpenID Connect 身分驗證功能。

### 技術架構

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Nuxt 3)                     │
├─────────────────────────────────────────────────────────────┤
│  pages/index.vue          │  composables/useAuth.ts         │
│  - 登入介面               │  - GIS SDK 整合                 │
│  - 使用者資訊顯示         │  - Token 管理                   │
│                           │  - 使用者狀態管理               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              Google Identity Services (GIS)                  │
│  https://accounts.google.com/gsi/client                     │
├─────────────────────────────────────────────────────────────┤
│  - 處理 OAuth2 流程                                         │
│  - 提供官方登入按鈕 UI                                      │
│  - 回傳 JWT ID Token                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 專案結構

```
oauth2/
├── nuxt.config.ts           # Nuxt 設定（含 Google Client ID）
├── composables/
│   └── useAuth.ts           # 認證邏輯 Composable
├── pages/
│   ├── index.vue            # 首頁（登入/使用者資訊）
│   └── protected.vue        # 受保護頁面範例
├── middleware/
│   └── auth.ts              # 路由保護 Middleware
├── app.vue                  # 根組件
└── package.json
```

---

## 認證流程

### Google Identity Services (GIS) 流程

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│  使用者   │     │  前端     │     │  Google  │
└────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │
     │ 1. 點擊登入按鈕  │                │
     │───────────────>│                │
     │                │                │
     │                │ 2. 開啟 Google  │
     │                │    登入彈窗     │
     │                │───────────────>│
     │                │                │
     │ 3. 選擇帳號並授權               │
     │<────────────────────────────────│
     │                │                │
     │                │ 4. 回傳 JWT    │
     │                │    ID Token    │
     │                │<───────────────│
     │                │                │
     │ 5. 顯示使用者   │                │
     │    資訊         │                │
     │<───────────────│                │
     │                │                │
```

### 流程說明

1. **使用者點擊登入按鈕**
   - GIS SDK 渲染的官方 Google 登入按鈕

2. **開啟 Google 登入彈窗**
   - 不需要頁面跳轉
   - 在彈窗中完成整個授權流程

3. **使用者授權**
   - 選擇 Google 帳號
   - 同意授權範圍（email, profile）

4. **取得 JWT ID Token**
   - Google 直接回傳 ID Token
   - 不需要 Authorization Code 交換
   - 不需要 Client Secret

5. **解析使用者資訊**
   - 從 JWT 解碼取得使用者資料
   - 儲存到 sessionStorage

---

## 核心程式碼說明

### 1. useAuth.ts - 認證 Composable

#### 主要功能

| 函數 | 說明 |
|------|------|
| `initializeGoogle()` | 初始化 GIS SDK |
| `renderLoginButton()` | 渲染 Google 登入按鈕 |
| `showOneTap()` | 顯示 One Tap 快速登入 |
| `logout()` | 登出並清除狀態 |
| `initAuth()` | 初始化認證狀態（恢復登入） |
| `getIdToken()` | 取得目前的 ID Token |

#### 狀態

| 狀態 | 型別 | 說明 |
|------|------|------|
| `user` | `UserInfo \| null` | 目前登入的使用者資訊 |
| `isAuthenticated` | `boolean` | 是否已登入 |
| `isGoogleLoaded` | `boolean` | GIS SDK 是否已載入 |

#### 使用範例

```typescript
// 在 Vue 組件中使用
const { user, isAuthenticated, renderLoginButton, logout } = useAuth()

onMounted(() => {
  // 渲染登入按鈕到指定元素
  renderLoginButton('google-btn', {
    theme: 'outline',
    size: 'large'
  })
})
```

### 2. JWT ID Token 結構

Google 回傳的 ID Token 是 JWT 格式，包含以下資訊：

```json
{
  "iss": "https://accounts.google.com",
  "azp": "812847261184-xxx.apps.googleusercontent.com",
  "aud": "812847261184-xxx.apps.googleusercontent.com",
  "sub": "123456789012345678901",
  "email": "user@gmail.com",
  "email_verified": true,
  "name": "使用者名稱",
  "picture": "https://lh3.googleusercontent.com/...",
  "given_name": "名",
  "family_name": "姓",
  "iat": 1234567890,
  "exp": 1234571490
}
```

### 3. Token 儲存策略

| 儲存位置 | 內容 | 生命週期 |
|----------|------|----------|
| `sessionStorage['id_token']` | JWT ID Token | 瀏覽器關閉時清除 |
| `sessionStorage['user']` | 使用者資訊 JSON | 瀏覽器關閉時清除 |

> **安全考量**：使用 sessionStorage 而非 localStorage，確保關閉瀏覽器後自動登出。

---

## 設定說明

### 1. Google Cloud Console 設定

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 建立專案或選擇現有專案
3. 啟用 API：
   - 前往「APIs & Services」>「Enable APIs」
   - 搜尋並啟用「Google+ API」或「People API」
4. 建立 OAuth 2.0 憑證：
   - 前往「APIs & Services」>「Credentials」
   - 點擊「Create Credentials」>「OAuth client ID」
   - 應用程式類型：**Web application**
   - 授權的 JavaScript 來源：`http://localhost:3000`
   - 授權的重新導向 URI：`http://localhost:3000`（GIS 不需要 callback URI）

### 2. Nuxt 設定

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  runtimeConfig: {
    public: {
      googleClientId: 'YOUR_CLIENT_ID.apps.googleusercontent.com'
    }
  }
})
```

### 3. 環境變數（可選）

```bash
# .env.local
NUXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

---

## 安全性考量

### GIS 的安全優勢

| 項目 | 說明 |
|------|------|
| **不需要 Client Secret** | 前端無法安全保存 secret，GIS 設計上不需要 |
| **CSRF 防護** | GIS SDK 自動處理 |
| **Token 驗證** | Google 在回傳前已驗證 JWT 簽章 |
| **彈窗登入** | 避免釣魚攻擊（使用者可確認 URL） |

### 建議的安全措施

1. **生產環境使用 HTTPS**
   - Google 要求正式環境必須使用 HTTPS

2. **限制授權來源**
   - 在 Google Cloud Console 只設定必要的 domain

3. **Token 過期處理**
   - ID Token 有效期約 1 小時
   - 需要時重新觸發登入流程

4. **敏感操作驗證**
   - 重要操作應在後端驗證 ID Token
   - 使用 Google 的 tokeninfo 端點或 JWT 驗證庫

---

## API 參考

### renderLoginButton 選項

```typescript
interface GoogleButtonConfig {
  type?: 'standard' | 'icon'           // 按鈕類型
  theme?: 'outline' | 'filled_blue' | 'filled_black'  // 主題
  size?: 'large' | 'medium' | 'small'  // 大小
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'  // 文字
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'  // 形狀
  logo_alignment?: 'left' | 'center'   // Logo 對齊
  width?: number                        // 寬度（像素）
  locale?: string                       // 語言
}
```

### UserInfo 結構

```typescript
interface UserInfo {
  sub: string           // Google 使用者唯一 ID
  name: string          // 完整姓名
  email: string         // 電子郵件
  picture: string       // 頭像 URL
  email_verified?: boolean
  given_name?: string   // 名
  family_name?: string  // 姓
}
```

---

## 常見問題

### Q1: 登入按鈕沒有顯示？

**可能原因**：
- Client ID 設定錯誤
- GIS SDK 載入失敗
- DOM 元素不存在

**解決方式**：
1. 檢查瀏覽器 Console 錯誤訊息
2. 確認 `nuxt.config.ts` 中的 `googleClientId` 正確
3. 確認 `renderLoginButton` 的元素 ID 存在

### Q2: 登入後名字顯示亂碼？

**原因**：JWT 解碼時未正確處理 UTF-8 編碼

**解決方式**：使用正確的 Base64 解碼方式（已在 `parseJwt` 中處理）

### Q3: 如何在後端驗證 ID Token？

```javascript
// Node.js 範例
const { OAuth2Client } = require('google-auth-library')
const client = new OAuth2Client(CLIENT_ID)

async function verify(token) {
  const ticket = await client.verifyIdToken({
    idToken: token,
    audience: CLIENT_ID
  })
  const payload = ticket.getPayload()
  return payload
}
```

---

## 參考資料

- [Google Identity Services 官方文件](https://developers.google.com/identity/gsi/web)
- [OpenID Connect 規範](https://openid.net/connect/)
- [Nuxt 3 官方文件](https://nuxt.com/)
- [JWT.io - JWT 解析工具](https://jwt.io/)

---

## 版本紀錄

| 版本 | 日期 | 說明 |
|------|------|------|
| 1.0 | 2025-01-29 | 初始版本，使用 GIS SDK |
