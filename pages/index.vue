<template>
  <div class="container">
    <div class="card">
      <h1>OAuth2 Demo</h1>
      <p class="subtitle">Multi-Provider Login</p>

      <!-- 未登入：顯示登入選項 -->
      <div v-if="!currentUser" class="login-section">
        <p>Choose a login method</p>

        <!-- Google 登入按鈕 -->
        <div id="google-signin-btn" class="login-btn-container"></div>

        <!-- Facebook 登入按鈕 -->
        <button class="login-btn facebook-btn" @click="handleFacebookLogin">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="currentColor" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
          Sign in with Facebook
        </button>

        <!-- LINE 登入按鈕 -->
        <button class="login-btn line-btn" @click="handleLineLogin">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="currentColor" d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/>
          </svg>
          Sign in with LINE
        </button>
      </div>

      <!-- 已登入：顯示使用者資訊 -->
      <div v-else class="user-section">
        <div class="provider-badge" :class="currentUser.provider">
          {{ currentUser.provider.toUpperCase() }}
        </div>
        <div class="user-info">
          <img :src="currentUser.picture" alt="User Picture" class="avatar">
          <p><strong>Name:</strong> {{ currentUser.name }}</p>
          <p v-if="currentUser.email"><strong>Email:</strong> {{ currentUser.email }}</p>
        </div>
        <button class="logout-btn" @click="handleLogout">Logout</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Google Auth
const {
  user: googleUser,
  isAuthenticated: isGoogleAuth,
  renderLoginButton: renderGoogleButton,
  logout: googleLogout,
  initAuth: initGoogleAuth
} = useAuth()

// Facebook Auth
const {
  user: facebookUser,
  isAuthenticated: isFacebookAuth,
  login: facebookLogin,
  logout: facebookLogout,
  initAuth: initFacebookAuth,
  getNormalizedUser: getFacebookUser
} = useFacebookAuth()

// LINE Auth
const {
  user: lineUser,
  isAuthenticated: isLineAuth,
  login: lineLogin,
  logout: lineLogout,
  initAuth: initLineAuth,
  getNormalizedUser: getLineUser
} = useLineAuth()

// 統一的使用者資訊
interface NormalizedUser {
  provider: string
  id: string
  name: string
  email: string
  picture: string
}

const currentUser = computed<NormalizedUser | null>(() => {
  if (isGoogleAuth.value && googleUser.value) {
    return {
      provider: 'google',
      id: googleUser.value.sub,
      name: googleUser.value.name,
      email: googleUser.value.email,
      picture: googleUser.value.picture
    }
  }
  if (isFacebookAuth.value) {
    return getFacebookUser()
  }
  if (isLineAuth.value) {
    return getLineUser()
  }
  return null
})

// 處理 Facebook 登入
async function handleFacebookLogin() {
  try {
    await facebookLogin()
  } catch (error) {
    console.error('Facebook login failed:', error)
    alert('Facebook login failed. Please check if App ID is configured.')
  }
}

// 處理 LINE 登入
function handleLineLogin() {
  lineLogin()
}

// 處理登出
function handleLogout() {
  if (isGoogleAuth.value) {
    googleLogout()
  }
  if (isFacebookAuth.value) {
    facebookLogout()
  }
  if (isLineAuth.value) {
    lineLogout()
  }
}

onMounted(() => {
  // 初始化所有認證狀態
  initGoogleAuth()
  initFacebookAuth()
  initLineAuth()

  // 如果未登入，渲染 Google 登入按鈕
  if (!currentUser.value) {
    nextTick(() => {
      renderGoogleButton('google-signin-btn', {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        width: 280
      })
    })
  }
})

// 監聽登入狀態變化
watch(currentUser, (newValue) => {
  if (!newValue) {
    nextTick(() => {
      renderGoogleButton('google-signin-btn', {
        theme: 'outline',
        size: 'large',
        width: 280
      })
    })
  }
})
</script>

<style scoped>
.container {
  max-width: 600px;
  margin: 50px auto;
  padding: 20px;
}

.card {
  background: white;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 5px;
}

.subtitle {
  text-align: center;
  color: #666;
  font-size: 14px;
  margin-bottom: 30px;
}

.login-section {
  text-align: center;
}

.login-section > p {
  margin-bottom: 25px;
  color: #555;
}

.login-btn-container {
  display: flex;
  justify-content: center;
  margin-bottom: 12px;
}

.login-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 280px;
  margin: 0 auto 12px;
  padding: 12px 24px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.2s;
}

.login-btn:hover {
  opacity: 0.9;
}

.facebook-btn {
  background: #1877f2;
  color: white;
}

.line-btn {
  background: #00b900;
  color: white;
}

.user-section {
  text-align: center;
}

.provider-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: bold;
  color: white;
  margin-bottom: 15px;
}

.provider-badge.google {
  background: #4285f4;
}

.provider-badge.facebook {
  background: #1877f2;
}

.provider-badge.line {
  background: #00b900;
}

.user-info {
  text-align: left;
  background: #f8f9fa;
  border-radius: 8px;
  padding: 20px;
  margin: 20px 0;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: block;
  margin: 0 auto 15px;
}

.user-info p {
  margin: 8px 0;
  color: #555;
}

.user-info strong {
  color: #333;
}

.logout-btn {
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 10px 24px;
  font-size: 14px;
  cursor: pointer;
}

.logout-btn:hover {
  background: #c82333;
}
</style>
