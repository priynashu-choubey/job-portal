"""PDF text extraction using PyMuPDF, pdfplumber, and Tesseract OCR fallback."""

from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Callable, Optional

import fitz
import pdfplumber
import pytesseract
from PIL import Image

from backend.logger import get_logger

logger = get_logger("govit.pdf")


@dataclass
class PdfExtractionResult:
    text: str
    page_count: int
    method: str
    is_scanned: bool


def extract_text_pymupdf(pdf_bytes: bytes) -> tuple[str, int]:
    """Extract embedded text and page count from PDF bytes via PyMuPDF."""
    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        pages = [page.get_text("text") for page in doc]
        return "\n".join(pages).strip(), len(doc)


def extract_text_pdfplumber(pdf_bytes: bytes) -> tuple[str, int]:
    """Extract embedded text and page count from PDF bytes via pdfplumber."""
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        pages = [(page.extract_text() or "") for page in pdf.pages]
        return "\n".join(pages).strip(), len(pdf.pages)


def is_scanned_pdf(text: str, page_count: int, min_chars_per_page: int = 25) -> bool:
    """Return True when extracted text is too sparse, indicating a scanned PDF."""
    if page_count <= 0:
        return False
    avg_chars = len(text.strip()) / page_count
    return avg_chars < min_chars_per_page


def extract_text_with_ocr(
    pdf_bytes: bytes,
    ocr_fn: Optional[Callable[[Image.Image], str]] = None,
    dpi: int = 200,
) -> str:
    """Render PDF pages to images and run local Tesseract OCR."""
    recognizer = ocr_fn or pytesseract.image_to_string
    chunks: list[str] = []
    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        for page in doc:
            pix = page.get_pixmap(dpi=dpi)
            img = Image.open(io.BytesIO(pix.tobytes("png")))
            chunks.append(recognizer(img).strip())
    return "\n".join(chunks).strip()


def extract_document_text(
    pdf_bytes: bytes,
    prefer_pdfplumber: bool = False,
    ocr_fn: Optional[Callable[[Image.Image], str]] = None,
) -> PdfExtractionResult:
    """Extract text from a PDF, falling back to OCR when scanned."""
    if prefer_pdfplumber:
        text, pages = extract_text_pdfplumber(pdf_bytes)
        method = "pdfplumber"
    else:
        text, pages = extract_text_pymupdf(pdf_bytes)
        method = "pymupdf"

    if not text and not prefer_pdfplumber:
        text, pages = extract_text_pdfplumber(pdf_bytes)
        method = "pdfplumber"

    scanned = is_scanned_pdf(text, pages)
    if scanned:
        try:
            ocr_text = extract_text_with_ocr(pdf_bytes, ocr_fn=ocr_fn)
            if ocr_text:
                return PdfExtractionResult(
                    text=ocr_text, page_count=pages, method="ocr", is_scanned=True
                )
        except pytesseract.TesseractNotFoundError:
            logger.warning("Tesseract binary not installed; returning sparse text.")
        except Exception as exc:
            logger.warning("OCR fallback failed: %s", exc)

    return PdfExtractionResult(
        text=text, page_count=pages, method=method, is_scanned=scanned
    )
