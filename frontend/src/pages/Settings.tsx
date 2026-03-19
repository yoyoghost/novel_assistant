import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

interface ModelConfig {
  id: string
  name: string
  provider: string
  base_url?: string
  model_name: string
  api_key?: string
}

function Settings() {
  const navigate = useNavigate()
  const [models, setModels] = useState<ModelConfig[]>([])
  const [activeModelId, setActiveModelId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingModel, setEditingModel] = useState<ModelConfig | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    provider: 'ollama',
    base_url: '',
    model_name: '',
    api_key: '',
  })

  useEffect(() => {
    fetchModels()
  }, [])

  const fetchModels = async () => {
    try {
      const [modelsRes, activeRes] = await Promise.all([
        fetch('/api/settings/models'),
        fetch('/api/settings/active-model'),
      ])
      const modelsData = await modelsRes.json()
      const activeData = await activeRes.json()
      setModels(modelsData)
      setActiveModelId(activeData.active_model?.id || null)
    } catch (err) {
      console.error('Failed to fetch models:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const payload = {
        name: formData.name,
        provider: formData.provider,
        base_url: formData.base_url || undefined,
        model_name: formData.model_name,
        api_key: formData.api_key || undefined,
      }

      if (editingModel) {
        await fetch(`/api/settings/models/${editingModel.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        await fetch('/api/settings/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      resetForm()
      fetchModels()
    } catch (err) {
      console.error('Failed to save model:', err)
      alert('保存失败')
    }
  }

  const handleDelete = async (modelId: string) => {
    if (!confirm('确定要删除这个模型配置吗？')) return

    try {
      await fetch(`/api/settings/models/${modelId}`, {
        method: 'DELETE',
      })
      fetchModels()
    } catch (err) {
      console.error('Failed to delete model:', err)
      alert('删除失败')
    }
  }

  const handleSetActive = async (modelId: string) => {
    try {
      await fetch('/api/settings/active-model', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_id: modelId }),
      })
      setActiveModelId(modelId)
    } catch (err) {
      console.error('Failed to set active model:', err)
      alert('设置失败')
    }
  }

  const startEdit = (model: ModelConfig) => {
    setEditingModel(model)
    setFormData({
      name: model.name,
      provider: model.provider,
      base_url: model.base_url || '',
      model_name: model.model_name,
      api_key: model.api_key || '',
    })
    setShowForm(true)
  }

  const resetForm = () => {
    setShowForm(false)
    setEditingModel(null)
    setFormData({
      name: '',
      provider: 'ollama',
      base_url: '',
      model_name: '',
      api_key: '',
    })
  }

  const getProviderLabel = (provider: string) => {
    switch (provider) {
      case 'ollama':
        return 'Ollama'
      case 'lmstudio':
        return 'LM Studio'
      case 'anthropic':
        return 'Anthropic'
      default:
        return provider
    }
  }

  const getProviderPort = (provider: string) => {
    return provider === 'ollama' ? '11434' : '1234'
  }

  if (loading) {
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

        <nav className="nav-links">
          <a href="/settings" className="nav-link active">⚙️ 设置</a>
        </nav>
      </aside>

      <main className="main-content">
        <header className="editor-header">
          <h2>⚙️ 模型设置</h2>
        </header>

        <div className="settings-container">
          <div className="settings-section">
            <div className="section-header">
              <h3>已配置的模型</h3>
              {!showForm && (
                <button className="generate-btn" onClick={() => setShowForm(true)}>
                  + 添加模型
                </button>
              )}
            </div>

            {showForm && (
              <form className="model-form" onSubmit={handleSubmit}>
                <h4>{editingModel ? '编辑模型' : '添加新模型'}</h4>

                <div className="form-group">
                  <label>显示名称</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="例如：Ollama - Qwen2.5"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>提供商</label>
                  <select
                    value={formData.provider}
                    onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                  >
                    <option value="ollama">Ollama</option>
                    <option value="lmstudio">LM Studio</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>API 地址</label>
                  <input
                    type="text"
                    value={formData.base_url}
                    onChange={(e) => setFormData({ ...formData, base_url: e.target.value })}
                    placeholder={`http://localhost:${getProviderPort(formData.provider)}/v1`}
                  />
                  <small>留空则使用默认地址</small>
                </div>

                <div className="form-group">
                  <label>模型名称</label>
                  <input
                    type="text"
                    value={formData.model_name}
                    onChange={(e) => setFormData({ ...formData, model_name: e.target.value })}
                    placeholder="例如：qwen2.5、llama3"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>API Key</label>
                  <input
                    type="password"
                    value={formData.api_key}
                    onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                    placeholder="本地模型通常不需要"
                  />
                  <small>本地模型通常不需要 API Key</small>
                </div>

                <div className="form-actions">
                  <button type="submit" className="generate-btn">
                    {editingModel ? '保存修改' : '添加模型'}
                  </button>
                  <button type="button" className="cancel-btn" onClick={resetForm}>
                    取消
                  </button>
                </div>
              </form>
            )}

            {models.length === 0 && !showForm ? (
              <div className="empty-state">
                <p>暂无配置的模型</p>
                <p>添加 Ollama 或 LM Studio 模型以开始使用</p>
              </div>
            ) : (
              <div className="model-list">
                {models.map((model) => (
                  <div key={model.id} className={`model-card ${model.id === activeModelId ? 'active' : ''}`}>
                    <div className="model-info">
                      <div className="model-header">
                        <h4>{model.name}</h4>
                        <span className="provider-badge">{getProviderLabel(model.provider)}</span>
                      </div>
                      <p className="model-details">
                        <span>模型：{model.model_name}</span>
                        {model.base_url && <span>地址：{model.base_url}</span>}
                      </p>
                    </div>
                    <div className="model-actions">
                      {model.id === activeModelId ? (
                        <span className="active-badge">✓ 使用中</span>
                      ) : (
                        <button
                          className="set-active-btn"
                          onClick={() => handleSetActive(model.id)}
                        >
                          设为默认
                        </button>
                      )}
                      <button className="edit-btn" onClick={() => startEdit(model)}>
                        编辑
                      </button>
                      <button className="delete-btn" onClick={() => handleDelete(model.id)}>
                        删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="settings-section">
            <h3>使用说明</h3>
            <div className="help-content">
              <h4>Ollama</h4>
              <ol>
                <li>下载并安装 <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer">Ollama</a></li>
                <li>运行 <code>ollama serve</code> 启动服务（默认端口 11434）</li>
                <li>下载模型，例如：<code>ollama pull qwen2.5</code></li>
                <li>添加模型配置，填写模型名称（如 qwen2.5）</li>
              </ol>

              <h4>LM Studio</h4>
              <ol>
                <li>下载并安装 <a href="https://lmstudio.ai" target="_blank" rel="noopener noreferrer">LM Studio</a></li>
                <li>在 LM Studio 中加载你想要的模型</li>
                <li>点击 "Server" 标签，启动本地服务器（默认端口 1234）</li>
                <li>添加模型配置，填写模型名称</li>
              </ol>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default Settings
