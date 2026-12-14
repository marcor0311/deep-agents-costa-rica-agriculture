"""Translate a small set of LangChain tool calls to Codex CLI structured output."""

import asyncio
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
CHATGPT_ONLY = 'forced_login_method="chatgpt"'


def codex_environment():
    return {k: os.environ[k] for k in ("HOME", "PATH", "USER", "TMPDIR") if k in os.environ}


def chatgpt_connected():
    login = subprocess.run(["codex", "login", "status"], env=codex_environment(), capture_output=True,
                           text=True, timeout=10)
    return login.returncode == 0 and "Logged in using ChatGPT" in login.stderr + login.stdout


async def _read_chatgpt_email():
    process = await asyncio.create_subprocess_exec(
        "codex", "app-server", env=codex_environment(),
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
    )

    async def send(message):
        process.stdin.write((json.dumps(message) + "\n").encode())
        await process.stdin.drain()

    async def result(request_id):
        while line := await process.stdout.readline():
            message = json.loads(line)
            if message.get("id") == request_id:
                return message["result"]
        raise RuntimeError("Codex App Server stopped before replying.")

    try:
        async with asyncio.timeout(5):
            await send({"id": 1, "method": "initialize", "params": {
                "clientInfo": {"name": "harvest", "title": "Harvest", "version": "0.1.0"},
            }})
            await result(1)
            await send({"method": "initialized"})
            await send({"id": 2, "method": "account/read", "params": {"refreshToken": False}})
            account = (await result(2)).get("account") or {}
            if account.get("type") == "chatgpt" and isinstance(account.get("email"), str):
                return account["email"]
    finally:
        if process.returncode is None:
            try:
                process.kill()
            except ProcessLookupError:
                pass
        await process.wait()


def chatgpt_email():
    try:
        return asyncio.run(_read_chatgpt_email())
    except (OSError, RuntimeError, ValueError, KeyError):
        return None


def ask_luna(prompt, actions):
    if not chatgpt_connected():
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
            "--sandbox", "read-only", "-c", CHATGPT_ONLY,
            "-c", "features.shell_tool=false", "-m", MODEL,
            "--output-schema", "schema.json", "-o", "answer.json", "-",
        ]
        result = subprocess.run(command, cwd=folder, input=prompt, env=codex_environment(), text=True,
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
