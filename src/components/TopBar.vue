<script setup>
import { ref } from 'vue'

const loggedIn = ref(!!localStorage.getItem('pf_github_token'))
const tokenPreview = ref(loggedIn.value ? '••••••••' : '')

function login() {
  const token = prompt('请输入 GitHub Personal Access Token（需 repo 权限）')
  if (token) {
    localStorage.setItem('pf_github_token', token.trim())
    loggedIn.value = true
    tokenPreview.value = '••••••••'
    window.dispatchEvent(new Event('pf-auth-changed'))
    alert('登录成功')
  }
}

function logout(){
  localStorage.removeItem('pf_github_token')
  loggedIn.value = false
  tokenPreview.value = ''
  window.dispatchEvent(new Event('pf-auth-changed'))
}
</script>

<template>
  <div class="topbar">
    <div class="title">PhotoForces</div>
    <div class="right">
      <span v-if="loggedIn" class="user-status">已登录 {{ tokenPreview }}</span>
      <button v-if="!loggedIn" @click="login">登录</button>
      <button v-else @click="logout">登出</button>
    </div>
  </div>
</template>

<style scoped>
.topbar{ display:flex; justify-content:space-between; align-items:center; padding:8px 12px; border-bottom:1px solid #eee }
.title{ font-weight:700 }
.right button{ margin-left:8px }
.user-status{
  display:inline-block;
  padding:6px 10px;
  border-radius:999px;
  font-weight:800;
  color: #fff;
  background: linear-gradient(90deg, rgba(110,168,255,0.95), rgba(139,92,246,0.95));
  box-shadow: 0 8px 24px rgba(110,168,255,0.12);
  margin-right:8px;
}
</style>
