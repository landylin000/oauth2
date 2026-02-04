#!/usr/bin/env node

/**
 * 檢查環境變數配置
 */

const requiredEnvVars = [
  'NUXT_PUBLIC_GOOGLE_CLIENT_ID',
  'NUXT_PUBLIC_GOOGLE_CALLBACK_URL',
  'NUXT_GOOGLE_CLIENT_SECRET'
]

console.log('🔍 檢查環境變數配置...\n')

const fs = require('fs')
const path = require('path')

const envLocalPath = path.join(__dirname, '.env.local')

if (!fs.existsSync(envLocalPath)) {
  console.error('❌ 錯誤: 找不到 .env.local 檔案')
  console.error('   請複製 .env.example 到 .env.local 並填入真實值')
  process.exit(1)
}

const envContent = fs.readFileSync(envLocalPath, 'utf-8')
const missingVars = []

for (const envVar of requiredEnvVars) {
  if (!envContent.includes(envVar)) {
    missingVars.push(envVar)
  }
}

if (missingVars.length > 0) {
  console.error('❌ 遺漏的環境變數:')
  missingVars.forEach(v => console.error(`   - ${v}`))
  process.exit(1)
}

console.log('✅ 所有環境變數已配置！\n')
console.log('📝 已配置的變數:')
requiredEnvVars.forEach(v => {
  const match = envContent.match(new RegExp(`${v}=(.+)`))
  if (match) {
    const value = match[1]
    const masked = value.startsWith('your_') ? '❌ 未填入' : '✅ ' + value.substring(0, 20) + '...'
    console.log(`   ${v}: ${masked}`)
  }
})

console.log('\n🚀 準備就緒！執行 npm run dev 開始開發\n')
