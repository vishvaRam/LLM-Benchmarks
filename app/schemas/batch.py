from pydantic import BaseModel, Field

from app.schemas.benchmark import BenchmarkParameters, ReasoningEffort


class DatasetSourceConfig(BaseModel):
    # Using Hugging Face dataset name or popular aliases
    dataset_name: str = Field(default="openai/gsm8k", example="openai/gsm8k")
    split: str = Field(default="test", example="test")
    config: str = Field(default="main", example="main")
    num_samples: int = Field(default=10, ge=1, le=200)
    prompt_column: str = Field(default="question", example="question")
    system_prompt: str | None = None
    shuffle: bool = Field(default=True, description="Randomize dataset samples on each batch run")
    seed: int | None = Field(default=None, description="Optional seed for deterministic sampling")


class BatchBenchmarkRequest(BaseModel):
    endpoint_id: str
    parameters: BenchmarkParameters
    concurrency_limit: int = Field(default=3, ge=1, le=32)
    dataset: DatasetSourceConfig
    reasoning_effort: ReasoningEffort | None = None


class SampleResult(BaseModel):
    index: int
    prompt: str
    output: str
    thinking_trace: str | None = None
    ttft_ms: float
    throughput_tokens_per_sec: float
    total_latency_ms: float
    output_tokens: int
    thinking_tokens: int
    prompt_tokens: int = 0
    cached_tokens: int = 0
    reasoning_tokens: int = 0
    token_source: str = "chunks"
    finish_reason: str | None = None
    note: str | None = None
    status: str  # "success" | "error"
    error_message: str | None = None


class BatchAggregateSummary(BaseModel):
    total_samples: int
    successful_samples: int
    failed_samples: int
    avg_ttft_ms: float
    avg_throughput_tok_per_sec: float
    total_tokens_generated: int
    total_elapsed_sec: float
    overall_throughput_tok_per_sec: float
    total_prompt_tokens: int = 0
    total_cached_tokens: int = 0
    p50_ttft_ms: float = 0.0
    p95_ttft_ms: float = 0.0
    warmup_requests: int = 0
    empty_outputs: int = 0