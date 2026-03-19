"""
Novel Assistant Backend - AI 写作助手后端服务
"""
import os
import json
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import anthropic

app = FastAPI(title="Novel Assistant API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(exist_ok=True)
PROJECTS_FILE = DATA_DIR / "projects.json"


def load_projects() -> dict:
    if PROJECTS_FILE.exists():
        with open(PROJECTS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"projects": []}


def save_projects(data: dict):
    with open(PROJECTS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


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
    action: str
    context: Optional[str] = None


def get_claude_client():
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")
    return anthropic.Anthropic(api_key=api_key)


@app.get("/")
async def root():
    return {"message": "Novel Assistant API", "version": "1.0.0"}


@app.get("/api/projects")
async def list_projects():
    data = load_projects()
    return data["projects"]


@app.post("/api/projects")
async def create_project(project: ProjectCreate):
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
    data = load_projects()
    for project in data["projects"]:
        if project["id"] == project_id:
            return project
    raise HTTPException(status_code=404, detail="Project not found")


@app.put("/api/projects/{project_id}")
async def update_project(project_id: str, update: ProjectUpdate):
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
    data = load_projects()
    original_length = len(data["projects"])
    data["projects"] = [p for p in data["projects"] if p["id"] != project_id]
    if len(data["projects"]) == original_length:
        raise HTTPException(status_code=404, detail="Project not found")
    save_projects(data)
    return {"message": "Project deleted"}


@app.post("/api/projects/{project_id}/chapters")
async def create_chapter(project_id: str, chapter: ChapterCreate):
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


@app.post("/api/ai/generate")
async def generate_content(request: AIRequest):
    try:
        client = get_claude_client()
        system_prompts = {
            "continue": "你是一位专业的小说作家，擅长续写故事。请根据用户提供的上下文，续写一段引人入胜的内容。",
            "polish": "你是一位文字润色专家，擅长提升文字质量。请改进用户提供的文字。",
            "generate": "你是一位充满创意的故事作家。请根据用户的提示，生成故事内容。",
            "dialogue": "你是一位对话写作专家，擅长创作自然、性格鲜明的角色对话。",
        }
        system_prompt = system_prompts.get(request.action, "你是一位专业的小说写作助手。")
        full_prompt = request.prompt
        if request.context:
            full_prompt = f"上下文：\n{request.context}\n\n---\n\n请求：{request.prompt}"
        response = client.messages.create(
            model="claude-sonnet-4-6-20251107",
            max_tokens=2048,
            system=system_prompt,
            messages=[{"role": "user", "content": full_prompt}],
        )
        return {"content": response.content[0].text}
    except anthropic.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid API key")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
