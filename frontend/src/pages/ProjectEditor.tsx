import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'

interface Project {
  id: string
  title: string
  description: string
  content: string
  chapters: Chapter[]
}

interface Chapter {
  id: string
  title: string
  content: string
}

interface ModelConfig {
  id: string
  name: string
  provider: string
  model_name: string
}

function ProjectEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [project, setProject] = useState<Project | null>(null)
  const [prompt, setPrompt] = useState('')
  const [selectedAction, setSelectedAction] = useState<string | null>(null)
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [models, setModels] = useState<ModelConfig[]>([])
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Placeholder.configure({
        placeholder: '开始你的创作之旅...\n\n在这里写下你的故事起点，AI 将帮助你续写、润色、生成更多精彩内容。',
      }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'rich-editor',
      },
    },
  })

  useEffect(() => {
    if (id) {
      fetchProject(id)
    }
    fetchModels()
  }, [id])

  useEffect(() => {
    if (editor && project?.content) {
      editor.commands.setContent(project.content)
    }
  }, [editor, project])

  const fetchProject = async (projectId: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}`)
      if (!res.ok) throw new Error('Project not found')
      const data = await res.json()
      setProject(data)
    } catch (err) {
      console.error('Failed to fetch project:', err)
      navigate('/')
    }
  }

  const fetchModels = async () => {
    try {
      const [modelsRes, activeRes] = await Promise.all([
        fetch('/api/settings/models'),
        fetch('/api/settings/active-model'),
      ])
      const modelsData = await modelsRes.json()
      const activeData = await activeRes.json()
      setModels(modelsData)
      if (activeData.active_model) {
        setSelectedModelId(activeData.active_model.id)
      } else if (modelsData.length > 0) {
        setSelectedModelId(modelsData[0].id)
      }
    } catch (err) {
      console.error('Failed to fetch models:', err)
    }
  }

  const saveContent = async () => {
    if (!id || !editor) return
    setSaving(true)
    try {
      const contentHtml = editor.getHTML()
      await fetch(`/api/projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: contentHtml }),
      })
    } catch (err) {
      console.error('Failed to save:', err)
    }
    setSaving(false)
  }

  const getPlainText = () => {
    if (!editor) return ''
    return editor.getText()
  }

  const handleAIAction = async (action: string) => {
    const plainContent = getPlainText()
    if (!prompt.trim() && !plainContent.trim()) {
      alert('请先输入内容或描述你的需求')
      return
    }

    setLoading(true)
    setOutput('')
    setSelectedAction(action)

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt,
          action: action,
          context: action === 'continue' ? plainContent : undefined,
          model_id: selectedModelId || undefined,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Generation failed')
      }

      const data = await res.json()
      setOutput(data.content)
    } catch (err) {
      console.error('AI generation failed:', err)
      setOutput(`错误: ${err instanceof Error ? err.message : '生成失败，请检查 API 配置'}`)
    }

    setLoading(false)
  }

  const insertOutput = () => {
    if (output && editor) {
      const formattedOutput = output.split('\n\n').map(para => `<p>${para}</p>`).join('')
      editor.commands.insertContent(formattedOutput + '<p></p>')
      setOutput('')
      setPrompt('')
    }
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
        <div className="main-content" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div className="loading-spinner" />
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>Novel Assistant</h1>
        </div>

        <button className="new-project-btn" onClick={() => navigate('/')}>
          ← 返回项目列表
        </button>

        <div className="project-list">
          <div className="project-item active">
            <h3>{project.title}</h3>
            <p>{project.description || '暂无描述'}</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="editor-header">
          <h2>{project.title}</h2>
          <div className="header-actions">
            <button className="icon-btn" onClick={saveContent} disabled={saving} title="保存">
              {saving ? '⏳' : '💾'}
            </button>
          </div>
        </header>

        <div className="editor-area">
          <div className="editor-panel">
            <div className="text-editor rich-editor-wrapper">
              {/* Formatting Toolbar */}
              <div className="editor-toolbar">
                <button
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  className={editor?.isActive('bold') ? 'is-active' : ''}
                  title="粗体 (Ctrl+B)"
                >
                  <strong>B</strong>
                </button>
                <button
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  className={editor?.isActive('italic') ? 'is-active' : ''}
                  title="斜体 (Ctrl+I)"
                >
                  <em>I</em>
                </button>
                <button
                  onClick={() => editor?.chain().focus().toggleStrike().run()}
                  className={editor?.isActive('strike') ? 'is-active' : ''}
                  title="删除线"
                >
                  <s>S</s>
                </button>
                <span className="toolbar-divider" />
                <button
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                  className={editor?.isActive('heading', { level: 1 }) ? 'is-active' : ''}
                  title="标题1"
                >
                  H1
                </button>
                <button
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                  className={editor?.isActive('heading', { level: 2 }) ? 'is-active' : ''}
                  title="标题2"
                >
                  H2
                </button>
                <button
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                  className={editor?.isActive('heading', { level: 3 }) ? 'is-active' : ''}
                  title="标题3"
                >
                  H3
                </button>
                <span className="toolbar-divider" />
                <button
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  className={editor?.isActive('bulletList') ? 'is-active' : ''}
                  title="无序列表"
                >
                  •
                </button>
                <button
                  onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                  className={editor?.isActive('orderedList') ? 'is-active' : ''}
                  title="有序列表"
                >
                  1.
                </button>
                <span className="toolbar-divider" />
                <button
                  onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                  className={editor?.isActive('blockquote') ? 'is-active' : ''}
                  title="引用块"
                >
                  "
                </button>
                <button
                  onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
                  className={editor?.isActive('codeBlock') ? 'is-active' : ''}
                  title="代码块"
                >
                  {'</>'}
                </button>
                <span className="toolbar-divider" />
                <button
                  onClick={() => editor?.chain().focus().undo().run()}
                  disabled={!editor?.can().undo()}
                  title="撤销 (Ctrl+Z)"
                >
                  ↩
                </button>
                <button
                  onClick={() => editor?.chain().focus().redo().run()}
                  disabled={!editor?.can().redo()}
                  title="重做 (Ctrl+Y)"
                >
                  ↪
                </button>
              </div>
              <EditorContent editor={editor} />
            </div>
          </div>

          <aside className="ai-panel">
            <div className="ai-panel-header">
              <h3>✨ AI 写作助手</h3>
            </div>

            <div className="model-selector">
              <label>选择模型</label>
              <select
                value={selectedModelId || ''}
                onChange={(e) => setSelectedModelId(e.target.value || null)}
                disabled={loading}
              >
                {models.length === 0 && (
                  <option value="">未配置模型</option>
                )}
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
              {models.length === 0 && (
                <small>
                  <a href="/settings" onClick={(e) => { e.preventDefault(); navigate('/settings'); }}>
                    去设置添加模型
                  </a>
                </small>
              )}
            </div>

            <div className="ai-actions">
              {aiActions.map((action) => (
                <button
                  key={action.id}
                  className="ai-action-btn"
                  onClick={() => handleAIAction(action.id)}
                  disabled={loading}
                  title={action.desc}
                >
                  {action.label}
                </button>
              ))}
            </div>

            <div className="ai-prompt-area">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  selectedAction === 'continue'
                    ? '描述你想续写的内容方向...'
                    : '详细描述你的需求...'
                }
              />

              {output && (
                <div className="output-area">
                  <h4>✨ AI 生成的内容</h4>
                  <div className="output-content">{output}</div>
                </div>
              )}

              {output && (
                <button className="generate-btn" onClick={insertOutput}>
                  📝 插入到编辑器
                </button>
              )}

              {loading && (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <div className="loading-spinner" />
                  <p style={{ marginTop: '10px', color: 'var(--text-muted)' }}>
                    AI 正在创作中...
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

export default ProjectEditor
