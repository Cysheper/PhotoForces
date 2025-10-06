<template>
  <transition name="pop">
    <div class="popover-overlay" @click.self="close">
      <div class="popover">
        <div class="left">
          <img :src="srcFor" alt="thumb" @click="openImage" />
        </div>
        <div class="right">
          <div class="title">{{ item.name }}</div>
          <div class="links">
            <div class="row" v-for="(val, key) in links" :key="key">
              <div class="label">{{ key }}</div>
              <div class="value" @click.prevent="handleClick(val, $event)">{{ val }}</div>
              <button class="copy" @click="copy(val)">复制</button>
            </div>
          </div>
          <div class="actions">
            <button @click="openImage">放大查看</button>
            <button class="rename" @click="handleRename" :disabled="isProcessing">改名</button>
            <button class="danger" @click="handleDelete" :disabled="isProcessing">删除</button>
            <button @click="close">关闭</button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed, ref } from 'vue'
import { deleteFile, renameFile } from '../utils/github'
const props = defineProps({ item: Object, token: String, repo: String, branch: { type: String, default: 'main' } })
const emit = defineEmits(['close','open-image','deleted','renamed'])

// 计算用于展示/放大的 URL（优先使用 jsDelivr）
const srcFor = computed(()=>{
  if(!props.item) return ''
  if(props.item.jsdelivr) return props.item.jsdelivr
  const repoStr = props.repo || localStorage.getItem('pf_github_repo')
  const branchStr = props.branch || localStorage.getItem('pf_github_branch') || 'main'
  if(repoStr && props.item.path) return `https://cdn.jsdelivr.net/gh/${repoStr}@${branchStr}/${props.item.path}`
  return props.item.raw || ''
})

const links = computed(()=>({
  Raw: props.item?.raw || '',
  jsDelivr: srcFor.value || '',
  GitHub: props.item?.githubPage || ''
}))

const isProcessing = ref(false)

function close(){ emit('close') }
function openImage(){ emit('open-image', srcFor.value) }

async function copy(text){
  if(!text) return
  try{
    await navigator.clipboard.writeText(text)
    alert('已复制到剪贴板')
  }catch(e){
    // fallback
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    alert('已复制到剪贴板')
  }
}

function handleClick(url, ev){
  if(!url) return
  if(ev.ctrlKey || ev.metaKey){ window.open(url, '_blank') }
  else{ window.location.href = url }
}

async function handleDelete(){
  if(!confirm('确认要从仓库删除此图片吗？此操作会永久删除仓库中的文件。')) return
  if(!props.token || !props.repo){ alert('缺少 GitHub Token 或仓库设置') ; return }
  isProcessing.value = true
  try{
    await deleteFile({ token: props.token, repo: props.repo, path: props.item.path, branch: props.branch })
    emit('deleted', props.item)
    close()
  }catch(e){
    console.error('删除失败', e)
    alert('删除失败: ' + (e.message || e))
  }finally{ isProcessing.value = false }
}

async function handleRename(){
  const newName = prompt('输入新的文件名（包含后缀，例如 image.png）', props.item.name || '')
  if(!newName) return
  if(!props.token || !props.repo){ alert('缺少 GitHub Token 或仓库设置') ; return }
  isProcessing.value = true
  try{
    const parts = props.item.path.split('/')
    parts[parts.length-1] = newName
    const newPath = parts.join('/')
    await renameFile({ token: props.token, repo: props.repo, oldPath: props.item.path, newPath, branch: props.branch })
    emit('renamed', { old: props.item, newPath, newName })
    close()
  }catch(e){
    console.error('重命名失败', e)
    alert('重命名失败: ' + (e.message || e))
  }finally{ isProcessing.value = false }
}
</script>

<style scoped>
.popover-overlay{ position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.45); z-index:2200 }
.popover{ width:820px; max-width:94vw; background:var(--panel); color:var(--text); border-radius:12px; display:flex; gap:16px; padding:16px; box-shadow:var(--shadow); border:1px solid var(--border) }
.popover .left{ flex:0 0 48%; display:flex; align-items:center; justify-content:center }
.popover img{ max-width:100%; max-height:60vh; object-fit:contain; border-radius:8px; cursor:zoom-in }
.popover .right{ flex:1; display:flex; flex-direction:column }
.title{ font-size:1.15rem; font-weight:800; margin-bottom:12px }
.links{ flex:1; overflow:auto }
.row{ display:flex; gap:8px; align-items:center; margin-bottom:8px }
.label{ width:72px; color:var(--muted); font-weight:600 }
.value{ flex:1; font-size:0.9rem; color:var(--muted); word-break:break-all; background:rgba(0,0,0,0.02); padding:6px 8px; border-radius:6px }
.copy{ margin-left:8px; padding:6px 8px; border-radius:6px; border:1px solid var(--border); background:transparent; color:var(--accent); cursor:pointer }
.actions{ display:flex; gap:8px; justify-content:flex-end; margin-top:12px }
.actions .rename{ background:var(--accent); color:white; border:none; padding:6px 10px; border-radius:6px }
.actions .danger{ background:linear-gradient(90deg,#ff7a7a,#ff5a5a); color:white; border:none; padding:6px 10px; border-radius:6px }

.pop-enter-active, .pop-leave-active{ transition:all .18s ease }
.pop-enter-from{ transform:translateY(8px); opacity:0 }
.pop-leave-to{ transform:translateY(8px); opacity:0 }
</style>
