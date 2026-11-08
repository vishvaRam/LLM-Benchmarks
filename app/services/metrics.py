import numpy as np

from app.schemas.benchmark import BenchmarkMetrics


class MetricsTracker:
    def __init__(self):
        self.ttft_ms: float = 0.0
        self.total_latency_ms: float = 0.0
        self.inter_token_latencies_ms: list[float] = []
        # Streamed chunk counts; only used when the server reports no usage.
        self.output_tokens: int = 0
        self.thinking_tokens: int = 0
        self.content_tokens: int = 0
        self.prompt_tokens: int = 0
        self.cached_tokens: int = 0
        self.server_completion_tokens: int | None = None
        self.server_reasoning_tokens: int | None = None
        self.token_source: str = "chunks"
        self.finish_reason: str | None = None

    def apply_usage(self, usage: dict[str, int] | None) -> None:
        """Adopt server-reported token counts, which supersede chunk counts."""
        if not usage:
            return
        completion = usage.get("completion_tokens", 0)
        if completion > 0:
            self.server_completion_tokens = completion
            self.token_source = "usage"
        reasoning = usage.get("reasoning_tokens", 0)
        if reasoning > 0:
            self.server_reasoning_tokens = reasoning
        self.prompt_tokens = usage.get("prompt_tokens", 0)
        self.cached_tokens = usage.get("cached_tokens", 0)

    def compute(self) -> BenchmarkMetrics:
        p50 = 0.0
        p95 = 0.0
        avg_itl = 0.0

        if self.inter_token_latencies_ms:
            avg_itl = float(np.mean(self.inter_token_latencies_ms))
            p50 = float(np.percentile(self.inter_token_latencies_ms, 50))
            p95 = float(np.percentile(self.inter_token_latencies_ms, 95))

        output_tokens = (
            self.server_completion_tokens
            if self.server_completion_tokens is not None
            else self.output_tokens
        )

        # Prefer the server's own reasoning count; only fall back to the streamed
        # estimate when the backend does not report one. Capping the estimate at the
        # total kept it plausible but wrong, which is what made the split look fine
        # mid-stream and then jump when usage arrived.
        if self.server_reasoning_tokens is not None:
            thinking_tokens = min(self.server_reasoning_tokens, output_tokens)
            reasoning_source = "usage"
        else:
            thinking_tokens = min(self.thinking_tokens, output_tokens)
            reasoning_source = "chunks"
        content_tokens = (
            max(output_tokens - thinking_tokens, 0)
            if self.server_completion_tokens is not None
            else self.content_tokens
        )

        decode_time_sec = max((self.total_latency_ms - self.ttft_ms) / 1000.0, 0.001)
        decode_tokens = max(output_tokens - 1, 1)
        throughput = decode_tokens / decode_time_sec if output_tokens > 1 else 0.0

        prefill_tps = 0.0
        if self.prompt_tokens > 0 and self.ttft_ms > 0:
            prefill_tps = self.prompt_tokens / (self.ttft_ms / 1000.0)

        return BenchmarkMetrics(
            ttft_ms=round(self.ttft_ms, 2),
            total_latency_ms=round(self.total_latency_ms, 2),
            inter_token_latency_avg_ms=round(avg_itl, 2),
            inter_token_latency_p50_ms=round(p50, 2),
            inter_token_latency_p95_ms=round(p95, 2),
            throughput_tokens_per_sec=round(throughput, 2),
            output_tokens=output_tokens,
            thinking_tokens=thinking_tokens,
            content_tokens=content_tokens,
            prompt_tokens=self.prompt_tokens,
            cached_tokens=self.cached_tokens,
            prefill_tokens_per_sec=round(prefill_tps, 2),
            token_source=self.token_source,
            reasoning_source=reasoning_source,
            finish_reason=self.finish_reason,
        )
