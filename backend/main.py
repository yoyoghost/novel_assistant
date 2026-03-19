"""
Novel Assistant Backend - AI 写作助手后端服务
"""
import os
import json
from datetime import datetime
from pathlib import Path
from typing import Optional, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import anthropic
from openai import OpenAI

# Initialize FastAPI app
app = FastAPI(title="Novel Assistant API", version="1.0.0")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data storage path
DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(exist_ok=True)
PROJECTS_FILE = DATA_DIR / "projects.json"
SETTINGS_FILE = DATA_DIR / "settings.json"


def load_projects() -> dict:
    """Load projects from JSON file"""
    if PROJECTS_FILE.exists():
        with open(PROJECTS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"projects": []}


def save_projects(data: dict):
    """Save projects to JSON file"""
    with open(PROJECTS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def load_settings() -> dict:
    """Load settings from JSON file"""
    if SETTINGS_FILE.exists():
        with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"models": [], "active_model_id": None}


def save_settings(data: dict):
    """Save settings to JSON file"""
    with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


# Pydantic models
class ProjectCreate(BaseModel):
    title: str
    description: str = ""


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None


class ChapterCreate(BaseModel):
    title: str
    content: str = ""


class AIRequest(BaseModel):
    prompt: str
    action: str  # continue, polish, generate, dialogue
    context: Optional[str] = None
    model_id: Optional[str] = None  # Optional: specific model to use


class ModelConfig(BaseModel):
    id: str
    name: str
    provider: str  # "ollama" or "lmstudio" or "anthropic"
    base_url: Optional[str] = None
    model_name: str
    api_key: Optional[str] = None


class ModelConfigCreate(BaseModel):
    name: str
    provider: str
    base_url: Optional[str] = None
    model_name: str
    api_key: Optional[str] = None


class ActiveModelUpdate(BaseModel):
    model_id: str


# Anthropic client
def get_claude_client():
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")
    return anthropic.Anthropic(api_key=api_key)


def get_openai_client(model_config: ModelConfig) -> OpenAI:
    """Get OpenAI-compatible client for local models"""
    if model_config.provider == "anthropic":
        raise HTTPException(status_code=400, detail="Cannot use OpenAI client for Anthropic models")

    base_url = model_config.base_url or f"http://localhost:{11434 if model_config.provider == 'ollama' else 1234}/v1"
    api_key = model_config.api_key or "not-needed"

    return OpenAI(base_url=base_url, api_key=api_key)


def get_model_config(model_id: Optional[str] = None) -> Optional[ModelConfig]:
    """Get model configuration by ID or return active model"""
    settings = load_settings()

    if model_id:
        for model in settings.get("models", []):
            if model["id"] == model_id:
                return ModelConfig(**model)
        return None

    # Return active model if no model_id specified
    active_id = settings.get("active_model_id")
    if active_id:
        for model in settings.get("models", []):
            if model["id"] == active_id:
                return ModelConfig(**model)

    return None


@app.get("/")
async def root():
    return {"message": "Novel Assistant API", "version": "1.0.0"}


# Project endpoints
@app.get("/api/projects")
async def list_projects():
    """List all projects"""
    data = load_projects()
    return data["projects"]


@app.post("/api/projects")
async def create_project(project: ProjectCreate):
    """Create a new project"""
    data = load_projects()

    new_project = {
        "id": str(datetime.now().timestamp()),
        "title": project.title,
        "description": project.description,
        "content": "",
        "chapters": [],
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat(),
    }

    data["projects"].insert(0, new_project)
    save_projects(data)

    return new_project


@app.get("/api/projects/{project_id}")
async def get_project(project_id: str):
    """Get a specific project"""
    data = load_projects()
    for project in data["projects"]:
        if project["id"] == project_id:
            return project
    raise HTTPException(status_code=404, detail="Project not found")


@app.put("/api/projects/{project_id}")
async def update_project(project_id: str, update: ProjectUpdate):
    """Update a project"""
    data = load_projects()
    for project in data["projects"]:
        if project["id"] == project_id:
            if update.title is not None:
                project["title"] = update.title
            if update.description is not None:
                project["description"] = update.description
            if update.content is not None:
                project["content"] = update.content
            project["updated_at"] = datetime.now().isoformat()
            save_projects(data)
            return project
    raise HTTPException(status_code=404, detail="Project not found")


@app.delete("/api/projects/{project_id}")
async def delete_project(project_id: str):
    """Delete a project"""
    data = load_projects()
    original_length = len(data["projects"])
    data["projects"] = [p for p in data["projects"] if p["id"] != project_id]

    if len(data["projects"]) == original_length:
        raise HTTPException(status_code=404, detail="Project not found")

    save_projects(data)
    return {"message": "Project deleted"}


# Chapter endpoints
@app.post("/api/projects/{project_id}/chapters")
async def create_chapter(project_id: str, chapter: ChapterCreate):
    """Add a chapter to a project"""
    data = load_projects()
    for project in data["projects"]:
        if project["id"] == project_id:
            new_chapter = {
                "id": str(datetime.now().timestamp()),
                "title": chapter.title,
                "content": chapter.content,
                "created_at": datetime.now().isoformat(),
            }
            project["chapters"].append(new_chapter)
            project["updated_at"] = datetime.now().isoformat()
            save_projects(data)
            return new_chapter
    raise HTTPException(status_code=404, detail="Project not found")


# Settings/Model endpoints
@app.get("/api/settings/models")
async def list_models():
    """List all configured models"""
    settings = load_settings()
    return settings.get("models", [])


@app.post("/api/settings/models")
async def create_model(model: ModelConfigCreate):
    """Add a new model configuration"""
    settings = load_settings()

    # Generate unique ID
    model_id = f"{model.provider}_{model.model_name}_{datetime.now().timestamp()}"

    new_model = {
        "id": model_id,
        "name": model.name,
        "provider": model.provider,
        "base_url": model.base_url,
        "model_name": model.model_name,
        "api_key": model.api_key,
    }

    settings.setdefault("models", []).append(new_model)

    # If this is the first model, set it as active
    if len(settings["models"]) == 1:
        settings["active_model_id"] = model_id

    save_settings(settings)
    return new_model


@app.put("/api/settings/models/{model_id}")
async def update_model(model_id: str, model: ModelConfigCreate):
    """Update a model configuration"""
    settings = load_settings()

    for i, m in enumerate(settings.get("models", [])):
        if m["id"] == model_id:
            settings["models"][i] = {
                "id": model_id,
                "name": model.name,
                "provider": model.provider,
                "base_url": model.base_url,
                "model_name": model.model_name,
                "api_key": model.api_key,
            }
            save_settings(settings)
            return settings["models"][i]

    raise HTTPException(status_code=404, detail="Model not found")


@app.delete("/api/settings/models/{model_id}")
async def delete_model(model_id: str):
    """Delete a model configuration"""
    settings = load_settings()

    original_length = len(settings.get("models", []))
    settings["models"] = [m for m in settings.get("models", []) if m["id"] != model_id]

    if len(settings["models"]) == original_length:
        raise HTTPException(status_code=404, detail="Model not found")

    # If deleted model was active, clear active_model_id
    if settings.get("active_model_id") == model_id:
        settings["active_model_id"] = None
        # Set first remaining model as active if available
        if settings["models"]:
            settings["active_model_id"] = settings["models"][0]["id"]

    save_settings(settings)
    return {"message": "Model deleted"}


@app.put("/api/settings/active-model")
async def set_active_model(update: ActiveModelUpdate):
    """Set the default/active model"""
    settings = load_settings()

    # Verify model exists
    model_exists = any(m["id"] == update.model_id for m in settings.get("models", []))
    if not model_exists:
        raise HTTPException(status_code=404, detail="Model not found")

    settings["active_model_id"] = update.model_id
    save_settings(settings)
    return {"active_model_id": update.model_id}


@app.get("/api/settings/active-model")
async def get_active_model():
    """Get the currently active model"""
    settings = load_settings()
    active_id = settings.get("active_model_id")

    if not active_id:
        return {"active_model": None}

    for model in settings.get("models", []):
        if model["id"] == active_id:
            return {"active_model": model}

    return {"active_model": None}


# AI endpoints
@app.post("/api/ai/generate")
async def generate_content(request: AIRequest):
    """Generate content using AI"""
    try:
        # Get model configuration
        model_config = get_model_config(request.model_id)

        if not model_config:
            # Fall back to Anthropic if no local model configured
            client = get_claude_client()
            use_anthropic = True
        else:
            use_anthropic = model_config.provider == "anthropic"

        system_prompts = {
            "continue": "你是一位专业的小说作家，擅长续写故事。请根据用户提供的上下文，续写一段引人入胜的内容。保持原有的风格和语调。",
            "polish": "你是一位文字润色专家，擅长提升文字质量。请改进用户提供的文字，使其更加流畅、生动、有感染力。",
            "generate": "你是一位充满创意的故事作家。请根据用户的提示，生成富有想象力的故事内容。",
            "dialogue": "你是一位对话写作专家，擅长创作自然、性格鲜明的角色对话。请根据场景和人物设定生成对话。",
        }

        system_prompt = system_prompts.get(request.action, "你是一位专业的小说写作助手。")

        full_prompt = request.prompt
        if request.context:
            full_prompt = f"上下文：\n{request.context}\n\n---\n\n请求：{request.prompt}"

        if use_anthropic:
            # Use Anthropic Claude
            client = get_claude_client()
            response = client.messages.create(
                model="claude-sonnet-4-6-20251107",
                max_tokens=2048,
                system=system_prompt,
                messages=[{"role": "user", "content": full_prompt}],
            )
            return {"content": response.content[0].text}
        else:
            # Use OpenAI-compatible API (Ollama or LM Studio)
            openai_client = get_openai_client(model_config)

            # Build messages array with system prompt
            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": full_prompt},
            ]

            response = openai_client.chat.completions.create(
                model=model_config.model_name,
                messages=messages,
                max_tokens=2048,
            )

            return {"content": response.choices[0].message.content}

    except anthropic.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid API key")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
