<template>
  <div class="container">
    <div class="card">
      <h1>Protected Page</h1>
      <p>This page requires authentication.</p>

      <div v-if="user" class="user-info">
        <p>Welcome, <strong>{{ user.name }}</strong>!</p>
        <p>Your email: {{ user.email }}</p>
      </div>

      <div class="actions">
        <NuxtLink to="/" class="back-link">Back to Home</NuxtLink>
        <button class="logout-btn" @click="logout">Logout</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: 'auth'
})

const { user, logout } = useAuth()
</script>

<style scoped>
.container {
  max-width: 600px;
  margin: 50px auto;
  padding: 20px;
}

.card {
  background: white;
  border-radius: 8px;
  padding: 40px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

h1 {
  color: #333;
  margin-bottom: 20px;
}

.user-info {
  background: #e8f5e9;
  padding: 20px;
  border-radius: 8px;
  margin: 20px 0;
}

.user-info p {
  margin: 8px 0;
}

.actions {
  display: flex;
  gap: 15px;
  align-items: center;
}

.back-link {
  color: #4285f4;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.logout-btn {
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 10px 20px;
  font-size: 14px;
  cursor: pointer;
}

.logout-btn:hover {
  background: #c82333;
}
</style>
