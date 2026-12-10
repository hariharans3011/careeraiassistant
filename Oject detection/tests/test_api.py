from io import BytesIO
import os
from pathlib import Path
from unittest.mock import AsyncMock, patch

from docx import Document
from fastapi.testclient import TestClient
import pytest

from app import app
from backend.document_parser import (
    DocumentParseError,
    compute_resume_diagnostics,
    extract_text_from_bytes,
)
from backend.resume_exporter import (
    apply_resume_upgrades,
    build_resume_docx,
    build_resume_pdf,
)


def _make_sample_docx_bytes(text_lines) -> bytes:
    doc = Document()
    for line in text_lines:
        doc.add_paragraph(line)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _make_sample_pdf_bytes() -> bytes:
    return build_resume_pdf(
        {
            "full_name": "Aarav Sharma",
            "contact": ["aarav@example.com", "+91-9876543210", "github.com/aarav"],
            "summary": "Computer Science undergraduate passionate about Python and web development.",
            "skills": ["Python", "JavaScript", "HTML", "CSS", "SQL"],
            "experience": [
                {
                    "role": "Web Development Intern",
                    "company": "Acme Tech",
                    "period": "May 2025 - Aug 2025",
                    "bullets": ["Worked on a website development project for internal dashboards."],
                }
            ],
            "projects": [
                {
                    "name": "Student Portal",
                    "technologies": "Python, Flask, SQLite",
                    "bullets": ["Built a portal for course registration and notes sharing."],
                }
            ],
            "education": [
                {
                    "degree": "B.Tech Computer Science",
                    "institution": "ABC Institute of Technology",
                    "period": "2022 - 2026",
                    "details": "CGPA: 8.6/10",
                }
            ],
            "certifications": ["Python Essentials"],
            "achievements": ["Finalist at Campus Hackathon 2025"],
        }
    )


def test_docx_and_pdf_extraction_and_errors():
    docx_bytes = _make_sample_docx_bytes(
        [
            "Priya Verma",
            "priya@example.com | +1-555-0102",
            "Summary: Aspiring Data Analyst with Python and SQL skills.",
            "Experience: Data Intern at FinCo (2025) - Built reporting spreadsheets.",
            "Education: B.Sc Computer Science, State University.",
        ]
    )
    txt = extract_text_from_bytes("resume.docx", docx_bytes, label="Resume")
    assert "Priya Verma" in txt
    diag = compute_resume_diagnostics(txt)
    assert diag["has_email"] is True
    assert diag["sections_detected"]["education"] is True

    pdf_bytes = _make_sample_pdf_bytes()
    pdf_txt = extract_text_from_bytes("resume.pdf", pdf_bytes, label="Resume")
    assert "Aarav Sharma" in pdf_txt

    with pytest.raises(DocumentParseError):
        extract_text_from_bytes("resume.txt", b"hello world", label="Resume")

    with pytest.raises(DocumentParseError):
        extract_text_from_bytes("empty.pdf", b"", label="Resume")

    with pytest.raises(DocumentParseError):
        extract_text_from_bytes("corrupt.pdf", b"not-a-pdf", label="Resume")


def test_resume_exporter_applies_upgrades_and_builds_files():
    base = {
        "full_name": "Aarav Sharma",
        "contact": ["aarav@example.com"],
        "summary": "CS student looking for a software role.",
        "skills": ["Python", "HTML"],
        "experience": [
            {
                "role": "Intern",
                "company": "Acme",
                "period": "2025",
                "bullets": ["Worked on a website development project."],
            }
        ],
        "projects": [],
        "education": [{"degree": "B.Tech CS", "institution": "ABC", "period": "2022-2026"}],
        "certifications": [],
        "achievements": [],
    }
    suggestions = [
        {
            "id": "sug_1",
            "section": "Work Experience",
            "original": "Worked on a website development project.",
            "improved": "Developed a responsive web application using HTML, CSS, and JavaScript, improving usability.",
        },
        {
            "id": "sug_2",
            "section": "Summary",
            "original": "CS student looking for a software role.",
            "improved": "Computer Science undergraduate with hands-on Python and responsive web development experience.",
        },
    ]
    upgraded = apply_resume_upgrades(
        base_resume=base,
        suggestions=suggestions,
        accepted_ids=["sug_1"],
        clarifications={},
        custom_summary="Tailored summary for Python Web Developer role.",
        additional_skills=["JavaScript"],
    )
    assert upgraded["applied_count"] == 1
    assert "Developed a responsive web application" in upgraded["experience"][0]["bullets"][0]
    assert "JavaScript" in upgraded["skills"]
    assert upgraded["summary"] == "Tailored summary for Python Web Developer role."

    pdf_out = build_resume_pdf(upgraded)
    assert pdf_out.startswith(b"%PDF")
    docx_out = build_resume_docx(upgraded)
    assert docx_out.startswith(b"PK")


def test_full_api_workflow_with_mocked_ai():
    client = TestClient(app)

    # 1. Initial session & privacy check
    sess_res = client.get("/api/session")
    assert sess_res.status_code == 200
    assert "GROQ_API_KEY" not in sess_res.text
    assert "gsk_" not in sess_res.text
    assert sess_res.json()["has_documents"] is False

    # 2. Analyze profile
    mock_profile = {
        "resume_profile": {
            "candidate_name": "Aarav Sharma",
            "headline": "Computer Science Undergraduate",
            "experience_level": "Student",
            "education_summary": "B.Tech Computer Science",
            "technical_skills": ["Python", "JavaScript", "HTML", "CSS", "SQL"],
            "soft_skills": ["Teamwork"],
            "key_projects_or_roles": ["Web Development Intern at Acme Tech"],
            "certifications": ["Python Essentials"],
        },
        "jd_profile": {
            "target_job_title": "Junior Full-Stack Developer",
            "company": "Target Employer",
            "seniority": "Entry-level",
            "required_experience": "0-1 years",
            "required_skills": ["Python", "JavaScript", "React", "SQL"],
            "preferred_skills": ["Docker"],
            "key_responsibilities": ["Build web applications"],
            "education_requirements": ["B.Tech/B.S. in CS"],
            "top_keywords": ["Python", "JavaScript", "REST API", "SQL"],
        },
        "initial_fit_summary": "Strong Python and web fundamentals matching core role needs.",
    }

    pdf_bytes = _make_sample_pdf_bytes()
    with patch("app.analyze_career_profile", new=AsyncMock(return_value=mock_profile)):
        resp = client.post(
            "/api/profile/analyze",
            files={"resume_file": ("Aarav_Resume.pdf", pdf_bytes, "application/pdf")},
            data={
                "jd_text": "We are hiring a Junior Full-Stack Developer skilled in Python, JavaScript, React, REST APIs, and SQL."
            },
        )
    assert resp.status_code == 200
    assert resp.json()["profile_analysis"]["jd_profile"]["target_job_title"] == "Junior Full-Stack Developer"

    # 3. ATS Check
    mock_ats = {
        "overall_score": 78,
        "compatibility_label": "Good Match",
        "overall_summary": "Solid Python and SQL alignment; React and REST API keywords are missing.",
        "categories": [{"name": "Keyword Matching", "score": 74, "status": "Moderate", "finding": "Python and SQL matched."}],
        "matching_keywords": ["Python", "SQL", "JavaScript"],
        "missing_keywords": ["React", "REST API"],
        "matching_technical_skills": ["Python", "JavaScript", "SQL"],
        "missing_technical_skills": ["React"],
        "relevant_experience_highlights": ["Web Development Intern at Acme Tech"],
        "formatting_issues": [],
        "resume_strengths": ["Clear sections"],
        "areas_requiring_improvement": ["Highlight API work"],
        "ai_recommendations": [
            {
                "title": "Surface REST API experience",
                "category": "Skill Visibility",
                "priority": "High",
                "action": "Describe backend routes built in your Flask Student Portal.",
                "why_it_matters": "ATS filters look for backend integration terms.",
            }
        ],
        "disclaimer": "AI-generated estimate, not a guaranteed employer ATS score.",
    }
    with patch("app.run_ats_analysis", new=AsyncMock(return_value=mock_ats)):
        ats_res = client.post("/api/ats/analyze")
    assert ats_res.status_code == 200
    assert ats_res.json()["score"] == 78

    # 4. Resume Upgrader + Generate + Download PDF/DOCX
    mock_upgrader = {
        "overall_readiness_note": "Good foundation.",
        "area_evaluations": [{"area": "Professional Summary", "rating": "Good", "notes": "Tailor to target JD."}],
        "current_analysis": {
            "strengths": ["Clean education"],
            "weak_descriptions": ["Worked on a website development project"],
            "missing_information": ["Project user count"],
            "irrelevant_or_low_value_content": [],
            "missing_job_keywords": ["REST API"],
            "improvement_areas": ["Action verbs"],
        },
        "improved_summary": "Computer Science undergraduate skilled in Python, SQL, and web development.",
        "skills_optimization": {
            "highlight_these_existing_skills": ["Python", "JavaScript", "SQL"],
            "suggested_skills_to_learn_or_verify": ["React"],
            "recommended_grouping": "Group by Languages & Web.",
        },
        "keyword_suggestions": [],
        "section_recommendations": [],
        "suggestions": [
            {
                "id": "sug_1",
                "section": "Work Experience",
                "original": "Worked on a website development project for internal dashboards.",
                "improved": "Developed responsive internal dashboard interfaces using HTML, CSS, and JavaScript.",
                "why_better": "Uses strong action verb and names exact technologies.",
                "jd_alignment": "Demonstrates frontend delivery required by the JD.",
                "missing_info_question": "",
            }
        ],
        "base_resume": {
            "full_name": "Aarav Sharma",
            "contact": ["aarav@example.com"],
            "summary": "CS student",
            "skills": ["Python", "JavaScript", "HTML", "CSS", "SQL"],
            "experience": [
                {
                    "role": "Web Development Intern",
                    "company": "Acme Tech",
                    "period": "May 2025 - Aug 2025",
                    "bullets": ["Worked on a website development project for internal dashboards."],
                }
            ],
            "projects": [],
            "education": [{"degree": "B.Tech CS", "institution": "ABC", "period": "2022 - 2026"}],
            "certifications": [],
            "achievements": [],
        },
    }
    with patch("app.run_resume_upgrader", new=AsyncMock(return_value=mock_upgrader)):
        upg_res = client.post("/api/upgrader/analyze")
    assert upg_res.status_code == 200
    upg_id = upg_res.json()["id"]

    gen_res = client.post(
        "/api/upgrader/generate",
        json={"report_id": upg_id, "accepted_suggestion_ids": ["sug_1"]},
    )
    assert gen_res.status_code == 200
    gen_id = gen_res.json()["id"]

    dl_pdf = client.get(f"/api/upgrader/download/{gen_id}/pdf")
    assert dl_pdf.status_code == 200
    assert dl_pdf.content.startswith(b"%PDF")

    dl_docx = client.get(f"/api/upgrader/download/{gen_id}/docx")
    assert dl_docx.status_code == 200
    assert dl_docx.content.startswith(b"PK")

    # 5. Mock Interview Flow
    with patch(
        "app.start_mock_interview",
        new=AsyncMock(
            return_value={
                "greeting": "Welcome Aarav!",
                "question": "Tell me about your Flask Student Portal project.",
                "question_focus": "Project Deep-Dive",
            }
        ),
    ):
        iv_start = client.post(
            "/api/interview/start",
            json={"difficulty": "Intermediate", "interview_type": "Mixed", "num_questions": 5},
        )
    assert iv_start.status_code == 200
    iv_id = iv_start.json()["id"]

    with patch(
        "app.evaluate_answer_and_next",
        new=AsyncMock(
            return_value={
                "evaluation": {
                    "question_number": 1,
                    "question": "Tell me about your Flask Student Portal project.",
                    "answer": "I built authentication and SQLite course tables.",
                    "score": 82,
                    "criteria": {"relevance": 85},
                    "strengths": ["Clear explanation"],
                    "improvements": ["Mention error handling"],
                    "constructive_feedback": "Good concrete overview of your database setup.",
                },
                "next_question": "How do you optimize SQL queries?",
                "next_question_focus": "Technical",
                "interviewer_transition": "Let's explore databases next.",
            }
        ),
    ):
        iv_ans = client.post(
            "/api/interview/answer",
            json={"interview_id": iv_id, "answer": "I built auth and SQLite tables.", "elapsed_seconds": 45},
        )
    assert iv_ans.status_code == 200
    assert iv_ans.json()["current_index"] == 2

    with patch(
        "app.generate_final_interview_report",
        new=AsyncMock(
            return_value={
                "overall_score": 82,
                "readiness_level": "Almost Ready",
                "technical_knowledge_score": 80,
                "communication_score": 85,
                "confidence_clarity_score": 82,
                "problem_solving_score": 80,
                "performance_summary": "Solid fundamentals.",
                "question_evaluations": [],
                "strong_answers": ["Q1"],
                "weak_answers": [],
                "suggested_improvements": ["Expand on edge cases"],
                "recommended_study_topics": [],
                "preparation_plan": [],
            }
        ),
    ):
        iv_fin = client.post("/api/interview/finish", json={"interview_id": iv_id, "elapsed_seconds": 60})
    assert iv_fin.status_code == 200
    assert iv_fin.json()["status"] == "completed"

    # 6. Reports list & purge
    reps = client.get("/api/reports").json()["reports"]
    assert len(reps) == 3

    purge = client.delete("/api/session/purge")
    assert purge.status_code == 200
    assert client.get("/api/session").json()["has_documents"] is False
    assert len(client.get("/api/reports").json()["reports"]) == 0
