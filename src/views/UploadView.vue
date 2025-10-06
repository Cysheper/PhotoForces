<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { uploadToGithub } from '../utils/github'
import ImageModal from '../components/ImageModal.vue'

const file = ref(null)
const preview = ref(null)
const dragActive = ref(false) // 新增：拖拽状态
const uploading = ref(false)
const resultUrl = ref('')
const history = ref(JSON.parse(localStorage.getItem('pf_history') || '[]'))
const loggedIn = ref(!!localStorage.getItem('pf_github_token'))
const modalShow = ref(false) // 补全模态预览所需的 refs
const modalSrc = ref('')
const customName = ref('')
const branch = ref(localStorage.getItem('pf_github_branch') || 'main')

watch(file, (v)=>{
  if(v) customName.value = v.name
})

window.addEventListener('pf-auth-changed', () => {
  loggedIn.value = !!localStorage.getItem('pf_github_token')
})

function onFileChange(e) {
  const f = e.target.files && e.target.files[0]
  if (!f) return
  handleFileSelected(f)
}

// 新增：统一处理文件（供 input change 与 drop 使用）
function handleFileSelected(f){
  if(!f) return
  file.value = f
  const reader = new FileReader()
  reader.onload = () => (preview.value = reader.result)
  reader.readAsDataURL(f)
  // 若需要自动填名称
  customName.value = f.name
}

// 新增：拖拽事件处理
function onDragOver(e){
  e.preventDefault()
  dragActive.value = true
}
function onDragLeave(e){
  e.preventDefault()
  // 仅在离开容器时关闭
  dragActive.value = false
}
function onDrop(e){
  e.preventDefault()
  dragActive.value = false
  const dt = e.dataTransfer
  if(!dt) return
  const f = dt.files && dt.files[0]
  if(!f) return
  handleFileSelected(f)
}

async function sendImage() {
  if (!file.value) return alert('请选择图片')
  uploading.value = true
  try {
    const token = localStorage.getItem('pf_github_token')
    const repo = localStorage.getItem('pf_github_repo')
    if (!token) throw new Error('未登录，请先登录')
    if (!repo) throw new Error('未设置 GitHub 仓库，请在设置中配置')
      const name = customName.value || file.value.name
      const path = `uploads/${Date.now()}_${name}`
      const res = await uploadToGithub({ token, repo, path, file: file.value, branch })
    // 保存历史
  // 构造各种访问链接
  const ownerRepo = repo
  const raw = res.url
  const jsdelivr = `https://cdn.jsdelivr.net/gh/${ownerRepo}/${path}`
  const githubPage = `https://github.com/${ownerRepo}/blob/${branch || 'main'}/${path}`
  const entry = { raw, jsdelivr, githubPage, path, name: name, time: Date.now() }
    history.value.unshift(entry)
    localStorage.setItem('pf_history', JSON.stringify(history.value))
  resultUrl.value = raw
  } catch (err) {
    alert(err.message || err)
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div class="page">
    <h2>上传图片</h2>
      <div class="upload-panel">
        <!-- 拖拽区域（支持点击选择文件或拖拽），只保留一个可见按钮与一个提示文案 -->
        <div class="drop-area" :class="{ 'drag-over': dragActive }" @dragover.prevent="onDragOver" @dragenter.prevent="onDragOver" @dragleave.prevent="onDragLeave" @drop.prevent="onDrop" >
          <div class="row">
            <!-- 隐藏的原生 input（仅此一个），通过 label(for) 激活 -->
            <input id="upload-input" type="file" accept="image/*" @change="onFileChange" />
            <label class="file-btn" for="upload-input">选择文件</label>
          </div>
          <div class="drop-hint">将图片拖到此处或点击选择文件</div>
        </div>

        <div v-if="preview" class="preview">
          <img :src="preview" alt="preview" @click="modalSrc = preview; modalShow = true" />
        </div>
        <div v-if="preview" class="rename">
          <label>图片名</label>
          <input v-model="customName" />
        </div>
        <div class="actions">
          <button :disabled="!file || uploading" @click="sendImage">发送图片</button>
        </div>
      <div v-if="uploading">上传中...</div>
      <div v-if="resultUrl">已上传: <a :href="resultUrl" target="_blank">{{ resultUrl }}</a></div>
    </div>
      <ImageModal :show="modalShow" :src="modalSrc" @close="modalShow=false" />
  </div>
</template>

<style scoped>
.upload-panel { display:flex; flex-direction:column; gap:12px; }
.preview img{ max-width:640px; max-height:480px; border:1px solid #ddd; object-fit:contain; background:linear-gradient(180deg, rgba(0,0,0,0.02), rgba(0,0,0,0.01)) }
.actions{ margin-top:8px }
.preview img{ cursor:zoom-in; transition:transform .18s }
.preview img:hover{ transform:scale(1.02) }
.rename{ display:flex; gap:8px; align-items:center }
.rename input{ padding:6px; border:1px solid var(--border); border-radius:6px }

/* 新增：拖拽区域样式 */
.drop-area{
  border: 2px dashed var(--border);
  border-radius: 10px;
  padding: 18px;
  text-align: center;
  transition: background .12s ease, border-color .12s ease, box-shadow .12s ease;
  position: relative;
  background: transparent;
  min-height: 72px;
  display:flex;
  flex-direction:column;
  justify-content:center;
  gap:8px;
}
.drop-area .row { display:flex; justify-content:center; }
.drop-area input[type="file"]{ cursor: pointer; }
.drop-area .drop-hint{ color:var(--muted); font-size:13px; }

/* 拖拽高亮 */
.drop-area.drag-over{
  background: linear-gradient(180deg, rgba(9,109,217,0.04), rgba(9,109,217,0.02));
  border-color: rgba(9,109,217,0.6);
  box-shadow: 0 8px 24px rgba(9,109,217,0.06);
}

/* 隐藏原生 input（仅这一个），避免浏览器默认控件显示 */
#upload-input {
  display: none;
}

/* 新增：文件按钮样式（原 file-btn） */
.file-btn{
  display:inline-block;
  padding:8px 12px;
  background:var(--panel);
  border:1px solid var(--border);
  border-radius:8px;
  color:var(--text);
  cursor:pointer;
  position:relative;
  font-weight:600;
}

/* 小屏幕适配 */
@media (max-width:640px){
  .drop-area{ padding:12px; min-height:60px; }
  .preview img{ max-width:100%; height:auto; }
}
</style>
