# Novel Assistant - AI 写作助手

AI 驱动的智能小说写作助手，帮助你激发创意、提升文笔、续写故事。

## 功能特点

- 📝 **项目管理** - 创建、编辑、删除写作项目
- 🔄 **故事续写** - 基于已有内容 AI 续写故事
- ✨ **文字润色** - 改善文笔和表达
- 💡 **创意生成** - 生成故事大纲、人物设定、场景描写
- 💬 **对话生成** - 为角色生成自然对话

## 技术栈

- **后端**: Python 3.11+ / FastAPI
- **前端**: React 18 / TypeScript / Vite
- **AI**: Anthropic Claude API
- **样式**: 自定义 CSS（深色文学风格）

## 快速开始

```bash
# 安装后端依赖
cd backend
pip install -r requirements.txt

# 安装前端依赖
cd ../frontend
npm install
```

## 配置 API Key

```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

## 启动服务

```bash
# 后端 (端口 8000)
cd backend
uvicorn main:app --reload

# 前端 (端口 5173)
cd frontend
npm run dev
```

访问 http://localhost:5173
