from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from app.schemas.benchmark import BenchmarkRequest
from app.services.benchmark_service import (
    BenchmarkService,
    pdf_page_count,
    pdf_to_base64_images,
)

router = APIRouter(prefix="/benchmark", tags=["Benchmark"])


@router.post("/run")
async def run_benchmark(request: BenchmarkRequest):
    return StreamingResponse(
        BenchmarkService.stream_benchmark(request),
        media_type="text/event-stream",
    )


@router.post("/process-pdf")
async def process_pdf(
    file: UploadFile = File(...),
    page_mode: str = Form("first"),
    page_limit: int = Form(1),
    dpi: int = Form(250),
    pages: str | None = Form(None),
    count_only: bool = Form(False),
):
    """Render selected PDF pages. `pages` is a comma-separated 1-based list, e.g. "3,1,7"."""
    content = await file.read()
    if count_only:
        return {"images": [], "page_numbers": [], "total_pages": pdf_page_count(content)}
    page_numbers = None
    if pages is not None:
        try:
            page_numbers = [int(p) for p in pages.split(",") if p.strip()]
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid 'pages' list.")

    images = pdf_to_base64_images(
        content,
        mode=page_mode,
        max_pages=page_limit,
        dpi=dpi,
        pages=page_numbers,
    )
    return {
        "images": images,
        "page_numbers": page_numbers or [],
        "total_pages": pdf_page_count(content),
        "total_processed": len(images),
    }