import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

interface Project {
  id: string
  title: string
  description: string
  created_at: string
  updated_at: string
}

function ProjectList() {
  const [projects, setProjects] = useState<Project[]>([])
  const [showModal, setShowModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const navigate = useNavigate()

  useEffect(() => { fetchProjects() }, [])

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects')
      const data = await res.json()
      setProjects(data)
    } catch (err) { console.error('Failed to fetch projects:', err) }
  }

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle, description: newDesc }),
      })
      const project = await res.json()
      setProjects([project, ...projects])
      setShowModal(false)
      setNewTitle('')
      setNewDesc('')
      navigate(`/project/${project.id}`)
    } catch (err) { console.error('Failed to create project:', err) }
  }

  const deleteProject = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('确定要删除这个项目吗？')) return
    try {
      await fetch(`/api/projects/${id}`, { method: 'DELETE' })
      setProjects(projects.filter((p) => p.id !== id))
    } catch (err) { console.error('Failed to delete project:', err) }
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header"><h1>Novel Assistant</h1></div>
        <button className="new-project-btn" onClick={() => setShowModal(true)}>+ 新建项目</button>
        <div className="project-list">
          {projects.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📚</div><p>还没有项目，点击上方按钮创建</p></div>
          ) : (
            projects.map((project) => (
              <div key={project.id} className="project-item" onClick={() => navigate(`/project/${project.id}`)}>
                <h3>{project.title}</h3>
                <p>{project.description || '暂无描述'}</p>
                <button className="icon-btn" style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', width: '28px', height: '28px' }} onClick={(e) => deleteProject(project.id, e)} title="删除项目">🗑</button>
              </div>
            ))
          )}
        </div>
      </aside>
      <main className="main-content">
        <div className="welcome-screen"><h2>欢迎使用 Novel Assistant</h2><p>AI 驱动的智能小说写作助手，帮助你激发创意、提升文笔、续写故事</p></div>
      </main>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>创建新项目</h3>
            <form className="modal-form" onSubmit={createProject}>
              <div className="form-group">
                <label>项目名称</label>
                <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="输入小说标题..." autoFocus />
              </div>
              <div className="form-group">
                <label>项目描述</label>
                <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="简要描述你的故事..." rows={3} />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>取消</button>
                <button type="submit" className="submit-btn">创建</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProjectList
