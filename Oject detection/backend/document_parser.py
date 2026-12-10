from io import BytesIO
from pathlib import Path
import re
from typing import Any, Dict, List
from docx import Document
from pypdf import PdfReader

from .config import ALLOWED_EXTENSIONS, MAX_UPLOAD_BYTES


class DocumentParseError(ValueError):
    """Raised when an uploaded document cannot be validated or extracted."""


def _clean_text(raw: str) -> str:
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in raw.splitlines()]
    cleaned_lines: List[str] = []
    blank_streak = 0
    for line in lines:
        if not line:
            blank_streak += 1
            if blank_streak <= 1:
                cleaned_lines.append("")
        else:
            blank_streak = 0
            cleaned_lines.append(line)
    return "\n".join(cleaned_lines).strip()


def extract_text_from_bytes(filename: str, content: bytes, label: str = "Document") -> str:
    """Validate and extract readable text from PDF or DOCX file bytes."""
    if not filename:
        raise DocumentParseError(f"{label} filename is missing. Please upload a PDF or DOCX file.")

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentParseError(
            f"Unsupported {label.lower()} format '{ext or 'unknown'}'. Please upload a PDF (.pdf) or Word (.docx) file."
        )

    if not content:
        raise DocumentParseError(f"The uploaded {label.lower()} '{filename}' is empty.")

    if len(content) > MAX_UPLOAD_BYTES:
        raise DocumentParseError(
            f"The uploaded {label.lower()} '{filename}' exceeds the 10 MB size limit."
        )

    try:
        if ext == ".pdf":
            reader = PdfReader(BytesIO(content))
            if reader.is_encrypted:
                try:
                    reader.decrypt("")
                except Exception as exc:
                    raise DocumentParseError(
                        f"'{filename}' is password-protected. Please upload an unlocked PDF or DOCX."
                    ) from exc
            pages_text: List[str] = []
            for page in reader.pages:
                txt = page.extract_text() or ""
                if txt.strip():
                    pages_text.append(txt)
            extracted = _clean_text("\n\n".join(pages_text))
        else:
            doc = Document(BytesIO(content))
            parts: List[str] = []
            for para in doc.paragraphs:
                if para.text.strip():
                    parts.append(para.text)
            for table in doc.tables:
                for row in table.rows:
                    row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_cells:
                        parts.append(" | ".join(dict.fromkeys(row_cells)))
            extracted = _clean_text("\n".join(parts))
    except DocumentParseError:
        raise
    except Exception as exc:
        raise DocumentParseError(
            f"Unable to read '{filename}'. The file may be corrupted or not a valid {ext.upper()} document. Please re-export and upload again."
        ) from exc

    if len(extracted) < 40:
        raise DocumentParseError(
            f"Could not extract enough readable text from '{filename}'. "
            "If this is a scanned image PDF, please upload a text-based PDF or DOCX file instead."
        )

    return extracted


def compute_resume_diagnostics(text: str) -> Dict[str, Any]:
    """Compute objective structural and formatting metrics on extracted resume text."""
    lower = text.lower()
    words = re.findall(r"\b\w+\b", text)
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    bullet_lines = [ln for ln in lines if re.match(r"^([•\-\*\u2022\u25cf]|\d+\.)\s+", ln)]

    has_email = bool(re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text))
    has_phone = bool(re.search(r"(\+?\d[\d\-\s\(\)]{7,}\d)", text))
    has_links = bool(re.search(r"(linkedin\.com|github\.com|https?://|portfolio)", lower))

    section_markers = {
        "summary": any(k in lower for k in ["summary", "objective", "profile", "about me"]),
        "experience": any(k in lower for k in ["experience", "employment", "work history", "internship"]),
        "education": any(k in lower for k in ["education", "university", "college", "b.tech", "bachelor", "master", "degree"]),
        "skills": any(k in lower for k in ["skills", "technologies", "tech stack", "competencies"]),
        "projects": any(k in lower for k in ["projects", "personal projects", "academic projects"]),
        "certifications": any(k in lower for k in ["certification", "certifications", "licenses", "courses"]),
        "achievements": any(k in lower for k in ["achievement", "achievements", "awards", "honors", "accomplishments"]),
    }

    quantified_metrics = len(re.findall(r"\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\s*(?:users|clients|projects|months|years|x)\b", lower))

    return {
        "word_count": len(words),
        "line_count": len(lines),
        "bullet_count": len(bullet_lines),
        "has_email": has_email,
        "has_phone": has_phone,
        "has_links": has_links,
        "sections_detected": section_markers,
        "quantified_metrics_count": quantified_metrics,
    }
