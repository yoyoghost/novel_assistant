# Novel Assistant - AI 写作助手

## 1. Project Overview

- **Project Name**: novel_assistant
- **Type**: Web Application (AI-powered writing assistant)
- **Core Functionality**: AI辅助小说写作工具，帮助用户生成创意内容、续写故事、塑造人物
- **Target Users**: 小说作者、剧本写作者、创意写作爱好者

## 2. Tech Stack

- **Backend**: Python 3.11+ with FastAPI
- **Frontend**: React + TypeScript + Vite
- **AI Integration**: Anthropic Claude API, OpenAI-compatible APIs (Ollama, LM Studio)
- **Styling**: Custom CSS with elegant literary aesthetic
- **State Management**: React hooks

## 3. Feature List

### Core Features
1. **故事续写** - 基于已有内容 AI 续写故事
2. **创意生成** - 生成故事大纲、人物设定、场景描写
3. **对话生成** - 为角色生成自然对话
4. **文字润色** - 改善文笔和表达
5. **项目管理** - 创建、编辑、删除写作项目
6. **多模型支持** - 支持配置和使用多个 AI 模型

### UI Components
1. **项目列表页** - 展示所有写作项目
2. **编辑器页面** - 主要写作界面，支持富文本编辑
3. **侧边栏** - AI 功能菜单（续写、润色、生成等）
4. **设置页面** - 配置多个 AI 模型（Ollama、LM Studio）

## 4. Design Direction

- **Aesthetic**: 优雅的文学风格，深色主题，营造沉浸式写作氛围
- **Color Scheme**:
  - Primary: #8B5A2B (古铜棕)
  - Secondary: #D4A574 (暖金色)
  - Background: #1A1A2E (深蓝黑)
  - Text: #E8E8E8 (柔白)
  - Accent: #C9A227 (金色点缀)
- **Typography**: 使用衬线字体作为标题，无衬线字体作为正文
- **Layout**: 简洁的编辑器布局，左侧项目列表，右侧主编辑区

## 5. Project Structure

```
novel_assistant/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── data/
│       ├── projects.json
│       └── settings.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   │   ├── ProjectList.tsx
│   │   │   ├── ProjectEditor.tsx
│   │   │   └── Settings.tsx
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## 6. Multi-Model Support Architecture

### Model Configuration
Models are configured via the Settings page and stored in `backend/data/settings.json`:
```json
{
  "models": [
    {
      "id": "ollama_qwen2.5_123456",
      "name": "Ollama - Qwen2.5",
      "provider": "ollama",
      "base_url": "http://localhost:11434/v1",
      "model_name": "qwen2.5",
      "api_key": null
    }
  ],
  "active_model_id": "ollama_qwen2.5_123456"
}
```

### Supported Providers
- **Ollama** (port 11434) - Local AI models with OpenAI-compatible API
- **LM Studio** (port 1234) - Local AI models with OpenAI-compatible API
- **Anthropic** - Claude API (via ANTHROPIC_API_KEY environment variable)

### API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/settings/models` | List all configured models |
| POST | `/api/settings/models` | Add new model configuration |
| PUT | `/api/settings/models/{id}` | Update model configuration |
| DELETE | `/api/settings/models/{id}` | Delete model configuration |
| PUT | `/api/settings/active-model` | Set default model |
| GET | `/api/settings/active-model` | Get current active model |
| POST | `/api/ai/generate` | Generate content (accepts optional `model_id`) |
