from collections.abc import Awaitable, Callable
from typing import Any

from app.schemas.benchmark import BenchmarkParameters


def build_stream_options(parameters: BenchmarkParameters) -> dict[str, Any] | None:
    """Request a final usage chunk for streaming calls, merging user overrides.

    Non-streaming calls already return usage, and some backends reject
    `stream_options` outright, so it is only attached when streaming.
    """
    if not parameters.stream:
        return None
    options = dict(parameters.stream_options or {})
    options["include_usage"] = True
    return options


def usage_from_chunk(chunk: Any) -> dict[str, int] | None:
    """Read a usage block from a stream chunk, if this chunk carries one."""
    usage = getattr(chunk, "usage", None)
    if usage is None:
        return None
    return _normalize_usage(usage)


def usage_from_response(response: Any) -> dict[str, int] | None:
    """Read a usage block from a non-streamed completion response."""
    usage = getattr(response, "usage", None)
    if usage is None:
        return None
    return _normalize_usage(usage)


def _normalize_usage(usage: Any) -> dict[str, int]:
    prompt_details = getattr(usage, "prompt_tokens_details", None)
    cached = getattr(prompt_details, "cached_tokens", None) if prompt_details else None
    # vLLM reports the reasoning share of the completion here; without it the
    # reasoning count has to be guessed from the stream and jumps at the end.
    completion_details = getattr(usage, "completion_tokens_details", None)
    reasoning = (
        getattr(completion_details, "reasoning_tokens", None)
        if completion_details
        else None
    )
    return {
        "prompt_tokens": int(getattr(usage, "prompt_tokens", 0) or 0),
        "completion_tokens": int(getattr(usage, "completion_tokens", 0) or 0),
        "total_tokens": int(getattr(usage, "total_tokens", 0) or 0),
        "cached_tokens": int(cached or 0),
        "reasoning_tokens": int(reasoning or 0),
    }


async def run_warmup(
    client: Any,
    kwargs: dict[str, Any],
    count: int,
    on_progress: Callable[[int, int], Awaitable[None]] | None = None,
) -> None:
    """Send throwaway requests so cold-start cost stays out of the measured run.

    The first request after a model loads pays for graph capture/compilation and
    warms the prompt cache. Failures are ignored: a warmup that errors only means
    the following measured request will report the real problem. `on_progress`
    receives (completed, total) after each request so callers can report it.
    """
    for done in range(1, count + 1):
        try:
            stream = await client.chat.completions.create(**kwargs)
            if kwargs.get("stream"):
                async for _chunk in stream:
                    pass
        except Exception:
            return
        if on_progress is not None:
            await on_progress(done, count)
