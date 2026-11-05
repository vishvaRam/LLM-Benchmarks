"""Shared construction of reasoning/thinking flags for OpenAI-compatible backends."""

from typing import Any

from app.schemas.benchmark import BenchmarkParameters

DEFAULT_REASONING_EFFORT = "low"


def _set_effort(target: dict[str, Any], effort: str | None) -> None:
    target["reasoning_effort"] = effort or DEFAULT_REASONING_EFFORT


def build_reasoning_extra_body(
    parameters: BenchmarkParameters,
    *,
    enable_thinking: bool | None = None,
    reasoning_effort: str | None = None,
) -> dict[str, Any]:
    """Build the `extra_body` payload understood by vLLM/SGLang chat templates.

    Precedence for effort: request-level argument, then parameters, then "low".
    A caller may force thinking on/off; otherwise parameters.enable_thinking decides.
    """
    thinking_on = (
        parameters.enable_thinking if enable_thinking is None else enable_thinking
    )
    effort = reasoning_effort or parameters.reasoning_effort

    extra_body = dict(parameters.extra_body or {})
    chat_template_kwargs = dict(extra_body.get("chat_template_kwargs") or {})

    chat_template_kwargs["enable_thinking"] = bool(thinking_on)
    extra_body["enable_thinking"] = bool(thinking_on)
    _set_effort(chat_template_kwargs, effort)
    _set_effort(extra_body, effort)

    if thinking_on and parameters.thinking_budget_tokens:
        extra_body["max_reasoning_tokens"] = parameters.thinking_budget_tokens
        chat_template_kwargs["max_reasoning_tokens"] = (
            parameters.thinking_budget_tokens
        )

    extra_body["chat_template_kwargs"] = chat_template_kwargs
    return extra_body
