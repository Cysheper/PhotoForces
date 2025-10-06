<template>
  <div class="page settings-page">
    <h2>设置</h2>

    <!-- 顶部设置面板：背景改为白色 -->
    <div class="panel settings-top">
      <label>GitHub Token</label>
      <input v-model="token" placeholder="个人访问令牌 (PAT)，需要 repo 权限" />
      <div class="hint">建议使用仅包含 repo 权限的 Personal Access Token</div>

      <label>仓库地址</label>
      <input v-model="repo" placeholder="格式：username/repo，例如 octocat/hello-world" />
      <div class="hint important">上面是要填 GitHub 仓库地址（格式：username/repo）</div>

      <label>分支</label>
      <input v-model="branch" placeholder="分支名称（默认 main）" />

      <div class="actions">
        <button @click="save">保存设置</button>
      </div>
    </div>

    <!-- 下方指南面板与上方面板样式保持一致（白色背景，黑色文字） -->
    <div class="panel guide settings-top">
      <h3>使用指南（详细）</h3>
      <ol>
        <li><strong>准备 GitHub Token：</strong>
          <p>进入 GitHub → Settings → Developer settings → Personal access tokens，创建一个新的 token。至少勾选 repo 相关权限（repo 或 public_repo，取决于仓库是否私有）。复制该 token 并粘贴到上方的 <em>GitHub Token</em> 字段。</p>
        </li>

        <li><strong>填写仓库地址：</strong>
          <p>在 <em>仓库地址</em> 一栏填写仓库全名，格式为 <code>用户名/仓库名</code>（例如：<code>octocat/hello-world</code>）。确保你对该仓库有写权限（push 权限），否则上传会失败。</p>
        </li>

        <li><strong>分支说明：</strong>
          <p>默认分支为 <code>main</code>。如果你希望上传到其它分支，请在 <em>分支</em> 中填写相应分支名。</p>
        </li>

        <li><strong>上传流程：</strong>
          <p>在“上传”页面选择或拖拽图片，填写图片名（可保留默认），点击“发送图片”。图片会被提交到您填写的仓库的 <code>uploads/</code> 目录下，文件名会带时间戳以避免冲突。</p>
        </li>

        <li><strong>历史记录与预览：</strong>
          <p>上传成功后，图片会保存到本地历史（localStorage），并在“历史”页面列出。点击条目可查看详情、预览、复制 CDN 链接或在 GitHub 查看。</p>
        </li>

        <li><strong>CDN / 访问链接：</strong>
          <p>系统会生成多种访问链接：原始下载链接（raw）、jsDelivr CDN（<code>https://cdn.jsdelivr.net/gh/用户名/仓库@分支/路径</code>）和 GitHub 页面链接。推荐使用 jsDelivr 提供的 CDN 链接用于网页显示。</p>
        </li>

        <li><strong>删除与重命名：</strong>
          <p>在“历史”或图片详情中可以删除或重命名文件（重命名会在仓库中操作）。完成后会刷新历史列表。</p>
        </li>

        <li><strong>常见问题排查：</strong>
          <ul>
            <li>上传报错 401/403：请确认 Token 有效且具有仓库写权限。</li>
            <li>找不到仓库或 404：确认仓库地址格式正确且仓库存在。</li>
            <li>页面没有刷新历史：尝试手动刷新或者在“历史”页面点击刷新（应用会在访问历史页时重新拉取仓库列表）。</li>
            <li>CDN 无法立即更新：jsDelivr 可能会缓存，稍等或使用 raw 链接进行验证。</li>
          </ul>
        </li>

        <li><strong>安全建议：</strong>
          <p>Token 存储在浏览器 localStorage 中，仅用于本地使用。请勿在公共设备上保存敏感令牌。若令牌泄露，请立即在 GitHub 撤销并生成新令牌。</p>
        </li>
      </ol>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const token = ref(localStorage.getItem('pf_github_token') || '')
const repo = ref(localStorage.getItem('pf_github_repo') || '')
const branch = ref(localStorage.getItem('pf_github_branch') || 'main')

function save(){
  localStorage.setItem('pf_github_token', token.value || '')
  localStorage.setItem('pf_github_repo', repo.value || '')
  localStorage.setItem('pf_github_branch', branch.value || '')
  // 通知全局已变更，其他页面可监听 pf-auth-changed
  window.dispatchEvent(new Event('pf-auth-changed'))
  alert('设置已保存')
}
</script>

<style scoped>
/* filepath: d:\Code\Web\PhotoForces\src\views\SettingsView.vue */
/* 将页面默认文字颜色设为黑色，以提高可读性 */
.page { padding: 16px; color: #000; }

/* 面板默认背景/边框等保持，但文字改为黑色 */
.panel { background: var(--panel); border: 1px solid var(--border); padding: 12px; border-radius: 10px; margin-bottom: 16px; box-shadow: var(--shadow); color: #000; }

/* 顶部设置面板白底，确保文字黑色显示 */
.panel.settings-top{
  background: #ffffff;
  color: #000;
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

/* 提示文字使用深灰，重点提示保留红色 */
.panel.settings-top .hint { color: #444; }
.hint{ font-size:13px; color:#444; margin-top:6px; }
.hint.important{ color:#e65f5f; font-weight:700; margin-bottom:8px; }

/* 输入在白底上显示为黑色，placeholder 使用较浅灰以区分 */
.panel input { width:100%; padding:8px; margin-top:6px; border-radius:6px; border:1px solid var(--border); background:transparent; color:#000; }
.panel input::placeholder { color: #777; }

/* 其余标签与按钮文字改为黑色或保持可读性 */
.panel label { display:block; margin-top:8px; font-weight:700; color:#000; }
.actions button{ padding:8px 12px; border-radius:8px; background:var(--accent); color:#fff; border:none; cursor:pointer; }

/* 指南内容设为黑色，并确保 code 块在白底上也清晰 */
.guide h3{ margin-top:0; color:#000; }
.guide ol{ padding-left:18px; color:#000; }
.guide li{ margin-bottom:10px; }
.guide code{ background: rgba(0,0,0,0.04); padding:2px 6px; border-radius:4px; font-family:monospace; color:#000; }

/* 保留主题变量的阴影与边框，其他小调整 */
</style>
