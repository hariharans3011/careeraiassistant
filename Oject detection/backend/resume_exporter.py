from html import escape
from io import BytesIO
from typing import Any, Dict, List
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer


def apply_resume_upgrades(
    base_resume: Dict[str, Any],
    suggestions: List[Dict[str, Any]],
    accepted_ids: List[str],
    clarifications: Dict[str, str],
    custom_summary: str | None = None,
    additional_skills: List[str] | None = None,
) -> Dict[str, Any]:
    """
    Build a factual upgraded resume dictionary from the candidate's baseline
    resume and user-accepted suggestions without fabricating any information.
    """
    result = {
        "full_name": base_resume.get("full_name") or "Candidate Name",
        "contact": base_resume.get("contact") or [],
        "summary": base_resume.get("summary") or "",
        "skills": list(base_resume.get("skills") or []),
        "experience": [dict(e) for e in (base_resume.get("experience") or [])],
        "projects": [dict(p) for p in (base_resume.get("projects") or [])],
        "education": [dict(ed) for ed in (base_resume.get("education") or [])],
        "certifications": list(base_resume.get("certifications") or []),
        "achievements": list(base_resume.get("achievements") or []),
        "applied_count": 0,
    }

    if custom_summary and custom_summary.strip():
        result["summary"] = custom_summary.strip()

    accepted_set = set(accepted_ids)
    applied = 0

    def _replace_in_list(items: List[str], old_text: str, new_text: str) -> bool:
        old_norm = " ".join(old_text.lower().split())
        for idx, item in enumerate(items):
            cur_norm = " ".join(item.lower().split())
            if old_norm and (old_norm == cur_norm or old_norm in cur_norm or cur_norm in old_norm):
                items[idx] = new_text
                return True
        return False

    for sug in suggestions:
        sid = sug.get("id")
        if sid not in accepted_set:
            continue
        section = (sug.get("section") or "").lower()
        original = (sug.get("original") or "").strip()
        improved = (sug.get("improved") or "").strip()
        if not improved:
            continue

        clarification = (clarifications.get(sid) or "").strip()
        if clarification and "[" in improved and "]" in improved:
            # Replace placeholder brackets gently if user supplied missing factual detail
            improved = f"{improved} ({clarification})"

        applied += 1
        if "summary" in section or "objective" in section:
            if not custom_summary:
                result["summary"] = improved
        elif "skill" in section:
            for token in [t.strip() for t in improved.replace("•", ",").split(",") if t.strip()]:
                if token not in result["skills"]:
                    result["skills"].append(token)
        elif "experience" in section or "work" in section or "internship" in section:
            replaced = False
            for exp in result["experience"]:
                bullets = list(exp.get("bullets") or [])
                if _replace_in_list(bullets, original, improved):
                    exp["bullets"] = bullets
                    replaced = True
                    break
            if not replaced and result["experience"]:
                bullets = list(result["experience"][0].get("bullets") or [])
                bullets.append(improved)
                result["experience"][0]["bullets"] = bullets
        elif "project" in section:
            replaced = False
            for proj in result["projects"]:
                bullets = list(proj.get("bullets") or [])
                if _replace_in_list(bullets, original, improved):
                    proj["bullets"] = bullets
                    replaced = True
                    break
            if not replaced and result["projects"]:
                bullets = list(result["projects"][0].get("bullets") or [])
                bullets.append(improved)
                result["projects"][0]["bullets"] = bullets
        elif "achievement" in section or "award" in section:
            if not _replace_in_list(result["achievements"], original, improved):
                result["achievements"].append(improved)
        elif "certif" in section:
            if not _replace_in_list(result["certifications"], original, improved):
                result["certifications"].append(improved)

    if additional_skills:
        for s in additional_skills:
            s_clean = s.strip()
            if s_clean and s_clean not in result["skills"]:
                result["skills"].append(s_clean)

    result["applied_count"] = applied
    return result


def build_resume_pdf(resume_data: Dict[str, Any]) -> bytes:
    """Render an ATS-friendly professional PDF from structured resume data."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
    )
    styles = getSampleStyleSheet()
    name_style = ParagraphStyle(
        "ResumeName",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#111827"),
        spaceAfter=4,
    )
    contact_style = ParagraphStyle(
        "ResumeContact",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#4B5563"),
        spaceAfter=10,
    )
    section_style = ParagraphStyle(
        "SectionTitle",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        leading=15,
        textColor=colors.HexColor("#3025B8"),
        spaceBefore=10,
        spaceAfter=4,
    )
    subhead_style = ParagraphStyle(
        "SubHead",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#111827"),
        spaceBefore=5,
        spaceAfter=2,
    )
    meta_style = ParagraphStyle(
        "MetaLine",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=9.5,
        leading=12,
        textColor=colors.HexColor("#4B5563"),
        spaceAfter=3,
    )
    body_style = ParagraphStyle(
        "Body",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#1F2937"),
        spaceAfter=3,
    )
    bullet_style = ParagraphStyle(
        "Bullet",
        parent=body_style,
        leftIndent=14,
        firstLineIndent=-8,
        spaceAfter=2.5,
    )

    story = []
    story.append(Paragraph(escape(resume_data.get("full_name") or "Candidate"), name_style))
    contact_items = [escape(str(c)) for c in (resume_data.get("contact") or []) if str(c).strip()]
    if contact_items:
        story.append(Paragraph("  |  ".join(contact_items), contact_style))

    def _add_section_header(title: str) -> None:
        story.append(Paragraph(escape(title.upper()), section_style))
        story.append(HRFlowable(width="100%", thickness=0.75, color=colors.HexColor("#C7D2FE"), spaceAfter=5))

    if resume_data.get("summary"):
        _add_section_header("Professional Summary")
        story.append(Paragraph(escape(resume_data["summary"]), body_style))

    if resume_data.get("skills"):
        _add_section_header("Technical & Core Skills")
        skills_text = ", ".join(escape(str(s)) for s in resume_data["skills"])
        story.append(Paragraph(skills_text, body_style))

    if resume_data.get("experience"):
        _add_section_header("Work Experience")
        for exp in resume_data["experience"]:
            role = exp.get("role") or ""
            company = exp.get("company") or ""
            period = exp.get("period") or ""
            header = " — ".join([p for p in [role, company] if p])
            if header:
                story.append(Paragraph(escape(header), subhead_style))
            if period:
                story.append(Paragraph(escape(period), meta_style))
            for b in exp.get("bullets") or []:
                story.append(Paragraph(f"• {escape(str(b))}", bullet_style))
            story.append(Spacer(1, 3))

    if resume_data.get("projects"):
        _add_section_header("Projects")
        for proj in resume_data["projects"]:
            title = proj.get("name") or "Project"
            tech = proj.get("technologies") or ""
            story.append(Paragraph(escape(title), subhead_style))
            if tech:
                story.append(Paragraph(f"Technologies: {escape(str(tech))}", meta_style))
            for b in proj.get("bullets") or []:
                story.append(Paragraph(f"• {escape(str(b))}", bullet_style))
            story.append(Spacer(1, 3))

    if resume_data.get("education"):
        _add_section_header("Education")
        for ed in resume_data["education"]:
            deg = ed.get("degree") or ""
            inst = ed.get("institution") or ""
            year = ed.get("period") or ""
            line = " — ".join([p for p in [deg, inst] if p])
            if line:
                story.append(Paragraph(escape(line), subhead_style))
            if year:
                story.append(Paragraph(escape(year), meta_style))
            if ed.get("details"):
                story.append(Paragraph(escape(str(ed["details"])), body_style))

    if resume_data.get("certifications"):
        _add_section_header("Certifications")
        for cert in resume_data["certifications"]:
            story.append(Paragraph(f"• {escape(str(cert))}", bullet_style))

    if resume_data.get("achievements"):
        _add_section_header("Achievements")
        for ach in resume_data["achievements"]:
            story.append(Paragraph(f"• {escape(str(ach))}", bullet_style))

    doc.build(story)
    return buffer.getvalue()


def build_resume_docx(resume_data: Dict[str, Any]) -> bytes:
    """Render an ATS-friendly professional DOCX from structured resume data."""
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.6)
        section.bottom_margin = Inches(0.6)
        section.left_margin = Inches(0.65)
        section.right_margin = Inches(0.65)

    name_para = doc.add_paragraph()
    name_para.paragraph_format.space_after = Pt(2)
    name_run = name_para.add_run(resume_data.get("full_name") or "Candidate")
    name_run.bold = True
    name_run.font.size = Pt(18)
    name_run.font.color.rgb = RGBColor(17, 24, 39)

    contact_items = [str(c).strip() for c in (resume_data.get("contact") or []) if str(c).strip()]
    if contact_items:
        c_para = doc.add_paragraph("  |  ".join(contact_items))
        c_para.paragraph_format.space_after = Pt(8)
        for run in c_para.runs:
            run.font.size = Pt(9.5)
            run.font.color.rgb = RGBColor(75, 85, 99)

    def _add_heading(text: str) -> None:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(text.upper())
        r.bold = True
        r.font.size = Pt(11)
        r.font.color.rgb = RGBColor(48, 37, 184)

    if resume_data.get("summary"):
        _add_heading("Professional Summary")
        p = doc.add_paragraph(resume_data["summary"])
        p.paragraph_format.space_after = Pt(4)
        for r in p.runs:
            r.font.size = Pt(10)

    if resume_data.get("skills"):
        _add_heading("Technical & Core Skills")
        p = doc.add_paragraph(", ".join(str(s) for s in resume_data["skills"]))
        p.paragraph_format.space_after = Pt(4)
        for r in p.runs:
            r.font.size = Pt(10)

    if resume_data.get("experience"):
        _add_heading("Work Experience")
        for exp in resume_data["experience"]:
            header = " — ".join([p for p in [exp.get("role") or "", exp.get("company") or ""] if p])
            if header:
                hp = doc.add_paragraph()
                hp.paragraph_format.space_before = Pt(4)
                hp.paragraph_format.space_after = Pt(1)
                hr = hp.add_run(header)
                hr.bold = True
                hr.font.size = Pt(10.5)
            if exp.get("period"):
                mp = doc.add_paragraph()
                mp.paragraph_format.space_after = Pt(2)
                mr = mp.add_run(exp["period"])
                mr.italic = True
                mr.font.size = Pt(9.5)
                mr.font.color.rgb = RGBColor(75, 85, 99)
            for b in exp.get("bullets") or []:
                bp = doc.add_paragraph(str(b), style="List Bullet")
                bp.paragraph_format.space_after = Pt(2)
                for r in bp.runs:
                    r.font.size = Pt(10)

    if resume_data.get("projects"):
        _add_heading("Projects")
        for proj in resume_data["projects"]:
            hp = doc.add_paragraph()
            hp.paragraph_format.space_before = Pt(4)
            hp.paragraph_format.space_after = Pt(1)
            hr = hp.add_run(proj.get("name") or "Project")
            hr.bold = True
            hr.font.size = Pt(10.5)
            if proj.get("technologies"):
                mp = doc.add_paragraph()
                mp.paragraph_format.space_after = Pt(2)
                mr = mp.add_run(f"Technologies: {proj['technologies']}")
                mr.italic = True
                mr.font.size = Pt(9.5)
                mr.font.color.rgb = RGBColor(75, 85, 99)
            for b in proj.get("bullets") or []:
                bp = doc.add_paragraph(str(b), style="List Bullet")
                bp.paragraph_format.space_after = Pt(2)
                for r in bp.runs:
                    r.font.size = Pt(10)

    if resume_data.get("education"):
        _add_heading("Education")
        for ed in resume_data["education"]:
            line = " — ".join([p for p in [ed.get("degree") or "", ed.get("institution") or ""] if p])
            if line:
                ep = doc.add_paragraph()
                ep.paragraph_format.space_before = Pt(3)
                ep.paragraph_format.space_after = Pt(1)
                er = ep.add_run(line)
                er.bold = True
                er.font.size = Pt(10.5)
            if ed.get("period"):
                yp = doc.add_paragraph()
                yp.paragraph_format.space_after = Pt(2)
                yr = yp.add_run(ed["period"])
                yr.italic = True
                yr.font.size = Pt(9.5)
            if ed.get("details"):
                dp = doc.add_paragraph(str(ed["details"]))
                dp.paragraph_format.space_after = Pt(2)

    if resume_data.get("certifications"):
        _add_heading("Certifications")
        for cert in resume_data["certifications"]:
            bp = doc.add_paragraph(str(cert), style="List Bullet")
            bp.paragraph_format.space_after = Pt(2)

    if resume_data.get("achievements"):
        _add_heading("Achievements")
        for ach in resume_data["achievements"]:
            bp = doc.add_paragraph(str(ach), style="List Bullet")
            bp.paragraph_format.space_after = Pt(2)

    out = BytesIO()
    doc.save(out)
    return out.getvalue()
