<template>
  <div class="callback-container">
    <div class="loading-card">
      <div v-if="error" class="error">
        <h2>登入失敗</h2>
        <p>{{ error }}</p>
        <button @click="goHome">返回首頁</button>
      </div>
      <div v-else class="loading">
        <div class="spinner"></div>
        <p>正在處理 LINE 登入...</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const router = useRouter()
const route = useRoute()
const error = ref<string | null>(null)

const { handleCallback } = useLineAuth()

onMounted(async () => {
  const code = route.query.code as string
  const state = route.query.state as string
  const errorParam = route.query.error as string

  // 檢查是否有錯誤
  if (errorParam) {
    error.value = route.query.error_description as string || 'LINE 登入被取消'
    return
  }

  // 檢查必要參數
  if (!code || !state) {
    error.value = '缺少必要的授權參數'
    return
  }

  try {
    await handleCallback(code, state)
    router.push('/')
  } catch (err: any) {
    error.value = err.message || 'LINE 登入處理失敗'
  }
})

function goHome() {
  router.push('/')
}
</script>

<style scoped>
.callback-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
}

.loading-card {
  background: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
  text-align: center;
}

.loading {
  color: #00b900;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #e0e0e0;
  border-top-color: #00b900;
  border-radius: 50%;
  margin: 0 auto 20px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error {
  color: #dc3545;
}

.error h2 {
  margin-bottom: 10px;
}

.error button {
  margin-top: 20px;
  padding: 10px 24px;
  background: #00b900;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
</style>
