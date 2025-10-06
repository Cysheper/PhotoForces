<script setup>
import { RouterView, RouterLink } from 'vue-router'
import TopBar from './components/TopBar.vue'
</script>

<template>
  <div class="app-root">
    <TopBar />
    <div class="layout">
      <aside class="sidenav">
        <RouterLink to="/upload">上传</RouterLink>
        <RouterLink to="/history">历史</RouterLink>
        <RouterLink to="/settings">设置</RouterLink>
      </aside>
      <main class="content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style>
:root{ --bg:#f6f8fb; --card:#fff }
.app-root{ height:100vh; display:flex; flex-direction:column; background:var(--bg) }
.layout{ display:flex; flex:1; overflow:hidden }
.sidenav{ width:220px; padding:18px; box-sizing:border-box; background:linear-gradient(180deg,#fff,#fafafa); border-right:1px solid #eee }
.sidenav a{ display:block; padding:10px 12px; color:#333; margin-bottom:6px; border-radius:6px }
.sidenav a.router-link-active{ background:#e6f7ff; color:#096dd9 }
.content{ flex:1; padding:20px; overflow:auto }
.page{ background:var(--card); padding:16px; border-radius:8px; box-shadow:0 1px 4px rgba(16,24,40,0.06) }
</style>
