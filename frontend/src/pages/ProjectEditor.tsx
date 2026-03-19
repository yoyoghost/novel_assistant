import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

interface Project { id: string; title: string; description: string; content: string; chapters: Chapter[] }
interface Chapter { id: string; title: string; content: string }

function ProjectEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [project, setProject] = useState<Project | null>(null)
  const [content, setContent] = useState('')
  const [prompt, setPrompt] = useState('')
  const [selectedAction, setSelectedAction] = useState<string | null>(null)
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (id) fetchProject(id) }, [id])

  const fetchProject = async (projectId: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}`)
      if (!res.ok) throw new Error('Project not found')
      const data = await res.json()
      setProject(data)
      setContent(data.content || '')
    } catch (err) { navigate('/') }
  }

  const saveContent = async () => {
    if (!id) return
    setSaving(true)
    try {
      await fetch(`/api/projects/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) })
    } catch (err) { console.error('Failed to save:', err) }
    setSaving(false)
  }

  const handleAIAction = async (action: string) => {
    if (!prompt.trim() && !content.trim()) { alert('请先输入内容或描述你的需求'); return }
    setLoading(true)
    setOutput('')
    setSelectedAction(action)
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, action, context: action === 'continue' ? content : undefined }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.detail || 'Generation failed') }
      const data = await res.json()
      setOutput(data.content)
    } catch (err) { setOutput(`错误: ${err instanceof Error ? err.message : '生成失败'}`) }
    setLoading(false)
  }

  const insertOutput = () => {
    if (output) { setContent((prev) => prev + '\n\n' + output); setOutput(''); setPrompt('') }
  }

  const aiActions = [
    { id: 'continue', label: '🔄 故事续写', desc: '基于现有内容续写' },
    { id: 'polish', label: '✨ 文字润色', desc: '改善文笔表达' },
    { id: 'generate', label: '💡 创意生成', desc: '生成故事大纲' },
    { id: 'dialogue', label: '💬 对话生成', desc: '生成角色对话' },
  ]

  if (!project) {
    return (
      <div className="app-container">
        <div className="main-content" style={{ justifyContent: 'center', alignItems: 'center' }}><div className="loading-spinner" /></div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header"><h1>Novel Assistant</h1></div>
        <button className="new-project-btn" onClick={() => navigate('/')}>← 返回项目列表</button>
        <div className="project-list"><div className="project-item active"><h3>{project.title}</h3><p>{project.description || '暂无描述'}</p></div></div>
      </aside>
      <main className="main-content">
        <header className="editor-header"><h2>{project.title}</h2><div className="header-actions"><button className="icon-btn" onClick={saveContent} disabled={saving} title="保存">{saving ? '⏳' : '💾'}</button></div></header>
        <div className="editor-area">
          <div className="editor-panel"><div className="text-editor"><textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="开始你的创作之旅..." /></div></div>
          <aside className="ai-panel">
            <div className="ai-panel-header"><h3>✨ AI 写作助手</h3></div>
            <div className="ai-actions">
              {aiActions.map((action) => (<button key={action.id} className="ai-action-btn" onClick={() => handleAIAction(action.id)} disabled={loading} title={action.desc}>{action.label}</button>))}
            </div>
            <div className="ai-prompt-area">
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={selectedAction === 'continue' ? '描述你想续写的内容方向...' : '详细描述你的需求...'} />
              {output && (<><div className="output-area"><h4>✨ AI 生成的内容</h4><div className="output-content">{output}</div></div><button className="generate-btn" onClick={insertOutput}>📝 插入到编辑器</button></>)}
              {loading && (<div style={{ textAlign: 'center', padding: '20px' }}><div className="loading-spinner" /><p style={{ marginTop: '10px', color: 'var(--text-muted)' }}>AI 正在创作中...</p></div>)}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

export default ProjectEditor
