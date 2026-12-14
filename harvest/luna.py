"""Translate a small set of LangChain tool calls to Codex CLI structured output."""

import json
import os
from pathlib import Path
import subprocess
import tempfile
from uuid import uuid4

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatResult

MODEL = "gpt-6-luna"


def ask_luna(prompt, actions):
    # Use an isolated working directory and the existing ChatGPT login only.
    env = {k: os.environ[k] for k in ("HOME", "PATH", "USER", "TMPDIR") if k in os.environ}
    login = subprocess.run(["codex", "login", "status"], env=env, capture_output=True,
                           text=True, timeout=10)
    if login.returncode or "Logged in using ChatGPT" not in login.stderr + login.stdout:
        raise RuntimeError("Sign into Codex with ChatGPT. API keys are not supported.")
    schema = {
        "type": "object",
        "properties": {
            "action": {"type": "string", "enum": actions},
            "text": {"type": "string"},
        },
        "required": ["action", "text"],
        "additionalProperties": False,
    }
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder)
        (path / "schema.json").write_text(json.dumps(schema))
        command = [
            "codex", "exec", "--ignore-user-config", "--ephemeral", "--skip-git-repo-check",
            "--sandbox", "read-only", "-c", 'forced_login_method="chatgpt"',
            "-c", "features.shell_tool=false", "-m", MODEL,
            "--output-schema", "schema.json", "-o", "answer.json", "-",
        ]
        result = subprocess.run(command, cwd=folder, input=prompt, env=env, text=True,
                                capture_output=True, timeout=120)
        if result.returncode:
            raise RuntimeError("Codex failed. No fallback. " + result.stderr[-400:])
        return json.loads((path / "answer.json").read_text())


class Luna(BaseChatModel):
    role: str

    @property
    def _llm_type(self):
        return MODEL

    def bind_tools(self, tools, **kwargs):
        allowed = {"get_farm_status", "task"} if self.role == "manager" else set()
        return self.bind(actions=[t.name for t in tools if getattr(t, "name", None) in allowed])

    def _generate(self, messages, stop=None, run_manager=None, actions=(), **kwargs):
        history = []
        for msg in messages:
            if isinstance(msg, ToolMessage) and msg.status == "error":
                raise RuntimeError(f"Tool failed: {msg.name}")
            if msg.type != "system":
                history.append([msg.type, getattr(msg, "name", None), msg.content,
                                getattr(msg, "tool_calls", [])])
        # The SDK also supplies filesystem instructions. Expose only this exercise's tools.
        used = [m.name for m in messages if isinstance(m, ToolMessage)]
        actions = [a for a in actions if a not in used] + ["answer"]
        role = ("You manage Don Winston’s farm. " if self.role == "manager" else
                "You are the agronomist. Assess crop risks and priorities in three sentences. ")
        prompt = (
            role + "Respond in Spanish. Do not use CLI tools. Choose one action from the schema. "
            "get_farm_status reads the farm (empty text). task sends text as a complete "
            "brief to the agricultural specialist. answer returns your final text. "
            "Do not claim simulated actions or invent prices, yields or crop readiness. "
            "Conversation (role, name, content, calls): " + json.dumps(history, ensure_ascii=False)
        )
        choice = ask_luna(prompt, actions)
        action, text = choice["action"], choice["text"]
        if action not in actions or (action != "get_farm_status" and not text.strip()):
            raise ValueError("Invalid model response")
        calls = []
        if action != "answer":
            args = {} if action == "get_farm_status" else {
                "subagent_type": "general-purpose", "description": text,
            }
            calls.append({"id": uuid4().hex, "name": action, "args": args})
        message = AIMessage(content=text if not calls else "", tool_calls=calls)
        return ChatResult(generations=[ChatGeneration(message=message)])
