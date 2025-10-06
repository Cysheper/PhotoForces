async function uploadToGithub({ token, repo, path, file }){
  // read file as base64 using FileReader to avoid spreading large arrays
  const b64 = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.onload = () => {
      const result = reader.result
      // result 格式: data:<mime>;base64,<base64data>
      const parts = String(result).split(',')
      resolve(parts[1] || '')
    }
    reader.readAsDataURL(file)
  })

  // repo 应为 owner/repo 格式
  if(!/^[^/\s]+\/[^/\s]+$/.test(repo)){
    throw new Error('仓库格式错误，应该是 owner/repo（请在设置中填写）')
  }

  // 构造 API URL
  const url = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(path)}`
  const headers = { Authorization: `token ${token}`, 'Content-Type': 'application/json' }

  const body = {
    message: `Upload ${path}`,
    content: b64,
  }

  let res
  try{
    res = await fetch(url, { method: 'PUT', headers, body: JSON.stringify(body) })
    if (!res.ok) {
      // 如果不是 ok，尝试读取返回内容以便定位原因
      let txt = ''
      try{ txt = await res.text() }catch(e){ txt = res.statusText }
      console.error('[uploadToGithub] 非 2xx 响应 status=', res.status, 'body=', txt)
      let parsed = null
      try{ parsed = JSON.parse(txt) }catch(e){}
      const msg = (parsed && parsed.message) || txt || res.statusText || '上传失败'
      throw new Error(msg)
    }
  }catch(err){
    console.error('[uploadToGithub] 请求失败', err)
    try{ if(err.stack) console.error(err.stack) }catch(_){ }
    throw err
  }
  const data = await res.json()

  // 使用 API 返回的 content.download_url（若有），否则退回到 raw.githubusercontent
  const download = data.content && data.content.download_url
  const rawUrl = download || `https://raw.githubusercontent.com/${repo}/${data.commit ? data.commit.sha : 'main'}/${path}`
  return { data, url: rawUrl }
}

export { uploadToGithub }

// 列出仓库中某路径下的文件（用于加载历史上传图片）
async function listRepoUploads({ token, repo, path = 'uploads', branch = 'main' }){
  if(!/^[^/\s]+\/[^/\s]+$/.test(repo)){
    throw new Error('仓库格式错误，应该是 owner/repo（请在设置中填写）')
  }
  const url = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(path)}?ref=${encodeURIComponent(branch)}`
  const headers = { Authorization: `token ${token}`, 'Content-Type': 'application/json' }
  const res = await fetch(url, { method: 'GET', headers })
  if(!res.ok){
    const txt = await res.text().catch(()=>res.statusText)
    throw new Error(`listRepoUploads error ${res.status}: ${txt}`)
  }
  const data = await res.json()
  // data is array of { name, path, download_url, type }
  return data.filter(d => d.type === 'file')
}

export { listRepoUploads }

// 删除仓库中的文件：先获取文件信息以获得 sha，然后调用 DELETE
async function deleteFile({ token, repo, path, message = 'Delete file', branch = 'main' }){
  if(!/^[^/\s]+\/[^/\s]+$/.test(repo)) throw new Error('仓库格式错误')
  const url = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(path)}`
  const headers = { Authorization: `token ${token}`, 'Content-Type': 'application/json' }

  // 先获取 sha
  const infoRes = await fetch(url + `?ref=${encodeURIComponent(branch)}`, { headers })
  if(!infoRes.ok) throw new Error('获取文件信息失败')
  const info = await infoRes.json()
  const sha = info.sha

  const delRes = await fetch(url, { method: 'DELETE', headers, body: JSON.stringify({ message, sha, branch }) })
  if(!delRes.ok){ const txt = await delRes.text().catch(()=>delRes.statusText); throw new Error(`删除失败 ${delRes.status}: ${txt}`) }
  return await delRes.json()
}

// 重命名：在仓库中新建目标路径（复制内容），然后删除原路径
async function renameFile({ token, repo, oldPath, newPath, message = 'Rename file', branch = 'main' }){
  if(!/^[^/\s]+\/[^/\s]+$/.test(repo)) throw new Error('仓库格式错误')
  const urlOld = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(oldPath)}?ref=${encodeURIComponent(branch)}`
  const headers = { Authorization: `token ${token}`, 'Content-Type': 'application/json' }

  // 获取旧文件内容
  const infoRes = await fetch(urlOld, { headers })
  if(!infoRes.ok) throw new Error('获取源文件失败')
  const info = await infoRes.json()
  const contentB64 = info.content

  // 创建新文件
  const urlNew = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(newPath)}`
  const putRes = await fetch(urlNew, { method: 'PUT', headers, body: JSON.stringify({ message: `${message} -> ${newPath}`, content: contentB64, branch }) })
  if(!putRes.ok){ const txt = await putRes.text().catch(()=>putRes.statusText); throw new Error(`创建新文件失败 ${putRes.status}: ${txt}`) }

  // 删除旧文件
  const delRes = await fetch(`https://api.github.com/repos/${repo}/contents/${encodeURIComponent(oldPath)}`, { method: 'DELETE', headers, body: JSON.stringify({ message: `Remove old file after rename ${oldPath}`, sha: info.sha, branch }) })
  if(!delRes.ok){ const txt = await delRes.text().catch(()=>delRes.statusText); throw new Error(`删除旧文件失败 ${delRes.status}: ${txt}`) }

  return { created: await putRes.json(), deleted: await delRes.json() }
}

export { deleteFile, renameFile }
