<script setup>
/* 新增：导入全局徽标注入脚本（建议把同一行也加入 src/main.js 或 src/App.vue 以覆盖所有页面） */
import '../utils/injectBrand.js' // -> 若要全局生效，请在 src/main.js 中也添加： import './utils/injectBrand.js'

import { ref, onMounted, nextTick, onUnmounted } from 'vue'
import ImageModal from '../components/ImageModal.vue'
import ImageInfoPopover from '../components/ImageInfoPopover.vue'
import { listRepoUploads } from '../utils/github'

const history = ref(JSON.parse(localStorage.getItem('pf_history') || '[]'))
const modalShow = ref(false)
const modalSrc = ref('')
const popShow = ref(false)
const popItem = ref(null)
const showMore = ref(null)
const token = ref(window.localStorage.getItem('pf_github_token'))
const repo = ref(window.localStorage.getItem('pf_github_repo'))
const branch = ref(window.localStorage.getItem('pf_github_branch') || 'main')

window.addEventListener('pf-auth-changed', ()=>{ token.value = window.localStorage.getItem('pf_github_token') })

function openPreview(url){ modalSrc.value = url; modalShow.value = true }

async function openInfo(item){
  // clone item to avoid potential reactive reference issues
  try{ popItem.value = JSON.parse(JSON.stringify(item)) }catch{ popItem.value = item }
  await nextTick()
  popShow.value = true
}

function displayName(item){
  if(!item || !item.name) return ''
  // remove leading timestamp like 1623456789012_ and trailing '预览' / 'preview'
  return String(item.name).replace(/^\d+_/, '').replace(/\s*(?:预览|preview)\s*$/i, '')
}

function renameItem(item){
  const n = prompt('请输入新的图片名', item.name)
  if(n){ item.name = n; localStorage.setItem('pf_history', JSON.stringify(history.value)) }
}

async function loadFromRepo(){
  const token = localStorage.getItem('pf_github_token')
  const repo = localStorage.getItem('pf_github_repo')
  const branch = localStorage.getItem('pf_github_branch') || 'main'
  if(!token || !repo) return
  try{
    const files = await listRepoUploads({ token, repo, path: 'uploads', branch })
    // map to history entries (repo is the source of truth)
    // 使用包含分支的 jsDelivr 地址以确保稳定访问： https://cdn.jsdelivr.net/gh/用户名/仓库@分支/路径
    const mapped = files.map(f=>({
      raw: f.download_url,
      name: f.name,
      path: f.path,
      jsdelivr: `https://cdn.jsdelivr.net/gh/${repo}@${branch}/${f.path}`,
      githubPage: `https://github.com/${repo}/blob/${branch}/${f.path}`,
      time: Date.now()
    }))
    // 当能从仓库读取到文件时，使用仓库列表替代本地历史（删除已在仓库中不存在的条目）
    history.value = mapped
    localStorage.setItem('pf_history', JSON.stringify(history.value))
  }catch(e){ console.error('loadFromRepo failed', e) }
}

// 新增：根据条目与当前设置返回用于展示的 URL（优先 jsDelivr）
function srcFor(item){
  if(!item) return ''
  if(item.jsdelivr) return item.jsdelivr
  // 若 localStorage 中有 repo/branch，可据此构造 jsDelivr 链接
  const r = repo.value || localStorage.getItem('pf_github_repo')
  const b = branch.value || localStorage.getItem('pf_github_branch') || 'main'
  if(r && item.path) return `https://cdn.jsdelivr.net/gh/${r}@${b}/${item.path}`
  return item.raw || ''
}

onMounted(()=>{ loadFromRepo() })
// 监听全局点击（捕获阶段），若用户在导航处点击了指向 history 的链接，则重新加载
function handleNavClick(e){
  try{
    const a = e.target && e.target.closest && e.target.closest('a')
    if(!a) return
    const href = a.getAttribute('href') || a.href || ''
    // 常见的单页应用 hash 路由包含 #/history，或直接包含 /history
    if(href.includes('#/history') || href.endsWith('/history') || href.includes('/history')){
      loadFromRepo()
    }
  }catch(err){}
}
document.addEventListener('click', handleNavClick, true)
// 支持外部通过 dispatchEvent 触发自定义事件来刷新（例如导航组件可以 dispatchEvent(new Event('pf-open-history')))
function handleOpenHistoryEvent(){ loadFromRepo() }
window.addEventListener('pf-open-history', handleOpenHistoryEvent)

onUnmounted(()=>{
  document.removeEventListener('click', handleNavClick, true)
  window.removeEventListener('pf-open-history', handleOpenHistoryEvent)
})

function handleDeleted(item){
  // 从 history 中移除同 path 的条目
  const idx = history.value.findIndex(h=>h.path === item.path)
  if(idx>=0){ history.value.splice(idx,1); localStorage.setItem('pf_history', JSON.stringify(history.value)) }
  // 尝试重新从仓库加载以刷新列表
  loadFromRepo()
}

function handleRenamed(payload){
  // payload: { old, newPath, newName }
  const { old, newPath, newName } = payload
  const idx = history.value.findIndex(h=>h.path === old.path)
  if(idx>=0){ history.value[idx].path = newPath; history.value[idx].name = newName; localStorage.setItem('pf_history', JSON.stringify(history.value)) }
  loadFromRepo()
}
</script>

<template>
  <div class="page history-page">
    <!-- 已改为由 utils/injectBrand.js 全局注入，不需要在页面内重复渲染 -->
    <h2>历史上传</h2>
    <div v-if="history.length===0">暂无历史上传</div>
    <div class="grid">
      <div class="card" v-for="item in history" :key="item.path">
        <a href="#" @click.prevent="openInfo(item)">
          <img :src="srcFor(item)" alt="thumb" />
        </a>
        <div class="meta">
          <div class="name">{{ displayName(item) }}</div>
          <div class="links">
            <button @click="openInfo(item)">详情</button>
          </div>
        </div>
      </div>
    </div>
  <ImageInfoPopover v-if="popShow" :item="popItem" :token="token" :repo="repo" :branch="branch" @close="()=>{ popShow=false }" @open-image="(url)=>{ modalSrc.value = url; modalShow.value = true; popShow.value=false }" @deleted="(it)=>handleDeleted(it)" @renamed="(p)=>handleRenamed(p)" />
    <ImageModal :show="modalShow" :src="modalSrc" @close="modalShow=false" />
  </div>
</template>

<style>
/* 扩展匹配范围，包含常见的头部标题/品牌类名以及可能的 h1 元素 */
header .brand,
.app-header .brand,
.logo,
.app-title,
.site-title,
.brand-title,
.navbar-brand,
.header-logo,
.header-title,
.pf-title,
.photoforces,
.app-name,
header h1,
.logo-text,
.brand .title {

  /* 更鲜艳的渐变，覆盖更多色相，提升视觉饱和度 */
  background: linear-gradient(90deg,
    #ff8a00 0%,   /* 橙 */
    #ff2d95 35%,  /* 粉 */
    #8a2be2 65%,  /* 紫 */
    #00c3ff 100%  /* 青 */
  );

  -webkit-background-clip: text;
  background-clip: text;
  color: transparent; /* 使用渐变填充文字 */

  font-weight: 900; /* 更粗 */
  font-size: 1.08em; /* 稍微更大以增强可见性 */

  /* 文本描边帮助在复杂背景上突出文字 */
  -webkit-text-stroke: 0.6px rgba(255,255,255,0.18);
  text-stroke: 0.6px rgba(255,255,255,0.18); /* 非标准，但作兼容尝试 */

  /* 更强的阴影组合提升对比度和立体感 */
  text-shadow:
    0 10px 30px rgba(122,43,226,0.18),
    0 4px 12px rgba(255,45,149,0.12),
    0 1px 0 rgba(255,255,255,0.02);

  /* 额外的投影以在多种背景上提高可读性 */
  filter: drop-shadow(0 8px 18px rgba(0,0,0,0.16));

  transition: transform 0.18s ease, text-shadow 0.18s ease, filter 0.18s ease;
  display: inline-block;
  line-height: 1;
}

/* 鼠标悬停时更明显 */
header .brand:hover,
.app-header .brand:hover,
.logo:hover,
.app-title:hover,
.site-title:hover,
.brand-title:hover,
.navbar-brand:hover,
.header-logo:hover,
.header-title:hover,
.pf-title:hover,
.photoforces:hover,
.app-name:hover,
header h1:hover,
.logo-text:hover,
.brand .title:hover {
  transform: translateY(-3px) scale(1.04);
  text-shadow:
    0 14px 40px rgba(122,43,226,0.22),
    0 6px 18px rgba(255,45,149,0.16);
  filter: drop-shadow(0 12px 28px rgba(0,0,0,0.20)) saturate(1.06);
}

/* 如果标题包含 img（Logo），加大饱和度/对比并加投影 */
header img.logo,
header .logo img,
.app-header img,
.logo img,
.header-logo img,
.app-name img,
.pf-title img {
  filter: saturate(1.25) contrast(1.12);
  transition: filter 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
  will-change: transform, filter;
}
header img.logo:hover,
header .logo img:hover,
.app-header img:hover,
.logo img:hover,
.header-logo img:hover,
.app-name img:hover,
.pf-title img:hover {
  transform: translateY(-3px) scale(1.03);
  filter: saturate(1.35) contrast(1.15);
  box-shadow: 0 10px 30px rgba(0,0,0,0.18);
}

/* 小屏幕下适当调整描边以保证清晰度 */
@media (max-width: 640px) {
  header .brand,
  .app-title,
  .site-title,
  .pf-title,
  header h1 {
    -webkit-text-stroke: 0.9px rgba(255,255,255,0.22);
    text-stroke: 0.9px rgba(255,255,255,0.22);
    font-size: 1.06em;
  }
}
</style>

<style scoped>
.history-page{ padding:12px }
.grid{ display:grid; grid-template-columns: repeat(auto-fill, minmax(180px,1fr)); gap:12px }
.card{ border:1px solid var(--border); padding:12px; border-radius:12px; background:var(--panel); box-shadow:var(--shadow); transition:transform .18s; display:flex; flex-direction:column }
.card:hover{ transform:translateY(-8px); box-shadow: 0 20px 40px rgba(15,23,42,0.14) }
.card img{ width:100%; height:220px; object-fit:contain; border-radius:8px; background:linear-gradient(180deg, rgba(0,0,0,0.02), rgba(0,0,0,0.01)); display:block }
.meta{ margin-top:12px; display:flex; justify-content:space-between; align-items:center }
.links a{ margin-left:8px; color:var(--accent) }
.name{ font-weight:800 }
.more-menu{ position:relative }
.more-list{ position:absolute; right:0; top:24px; background:var(--panel); border:1px solid var(--border); box-shadow:var(--shadow); padding:8px; border-radius:8px }
.more-list a{ display:block; padding:6px 8px; color:var(--text); text-decoration:none }
.more-list a:hover{ background:rgba(9,109,217,0.04) }
/* 已删除页面内固定徽标（由全局脚本注入） */

/* 新增：固定左上角大标题，覆盖页面内容以确保可见 */
.pf-fixed-title{
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 9999;
  display: inline-block;
  padding: 8px 12px;
  border-radius: 10px;
  font-weight: 900;
  font-size: 14px;
  line-height: 1;
  color: #fff;
  background: linear-gradient(90deg, #ff4d6d 0%, #ff8a00 50%, #8a2be2 100%);
  box-shadow: 0 8px 28px rgba(0,0,0,0.32), 0 2px 6px rgba(0,0,0,0.12);
  -webkit-text-stroke: 0.6px rgba(0,0,0,0.12);
  text-shadow: 0 6px 18px rgba(0,0,0,0.24);
  transform-origin: left top;
  pointer-events: none; /* 不拦截点击事件 */
  opacity: 0.98;
}

/* 更醒目的小屏样式 */
@media (max-width: 640px) {
  .pf-fixed-title{
    top: 8px;
    left: 8px;
    padding: 6px 10px;
    font-size: 13px;
    border-radius: 8px;
  }
}
</style>
