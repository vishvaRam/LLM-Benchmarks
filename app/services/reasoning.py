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

    The budget must be a **top-level** request field: vLLM 0.33 reads
    `thinking_token_budget` from the request body and silently ignores the same key
    nested in `chat_template_kwargs`, so putting it in the kwargs leaves reasoning
    unbounded. Verified against a live Qwen3.5 endpoint — top-level 128 yields 127
    reasoning tokens, while the nested form ran past 1300.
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

    # Keep the budget at the top level only; the server ignores it inside the kwargs.
    if thinking_on and parameters.thinking_budget_tokens:
        extra_body["thinking_token_budget"] = parameters.thinking_budget_tokens
        chat_template_kwargs.pop("thinking_token_budget", None)

    extra_body["chat_template_kwargs"] = chat_template_kwargs
    return extra_body
