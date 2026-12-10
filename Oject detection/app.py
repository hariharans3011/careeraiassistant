from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Optional
import os

from fastapi import Cookie, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
import uvicorn

from backend.ai_service import (
    AIServiceError,
    analyze_career_profile,
    evaluate_answer_and_next,
    generate_final_interview_report,
    run_ats_analysis,
    run_resume_upgrader,
    start_mock_interview,
)
from backend.database import (
    create_interview,
    delete_report,
    delete_session_documents,
    ensure_session,
    get_generated_resume,
    get_interview,
    get_latest_generated_resume,
    get_latest_interview,
    get_report,
    init_db,
    list_reports,
    purge_session_all,
    save_generated_resume,
    save_report,
    save_session_documents,
    update_interview,
    update_session_settings,
)
from backend.document_parser import (
    DocumentParseError,
    compute_resume_diagnostics,
    extract_text_from_bytes,
)
from backend.models import (
    GenerateResumeRequest,
    InterviewAnswerRequest,
    InterviewFinishRequest,
    InterviewSetupRequest,
    SettingsUpdateRequest,
)
from backend.resume_exporter import (
    apply_resume_upgrades,
    build_resume_docx,
    build_resume_pdf,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
SESSION_COOKIE_NAME = "career_ai_sid"

ALLOWED_MODELS = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
]

init_db()

app = FastAPI(
    title="AI Career Assistant",
    description="Intelligent Career Preparation Platform",
    version="1.0.0",
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


def _get_or_create_session(request: Request, response: Response) -> dict:
    sid = request.cookies.get(SESSION_COOKIE_NAME) or request.headers.get("X-Session-Id")
    session = ensure_session(sid)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session["session_id"],
        httponly=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 14,
    )
    return session


def _require_documents(session: dict) -> None:
    if not session.get("resume_text") or not session.get("jd_text") or not session.get("profile_analysis"):
        raise HTTPException(
            status_code=400,
            detail="Please upload both your Resume and Job Description and click 'Analyze My Career Profile' first.",
        )


@app.get("/")
async def serve_index():
    index_path = STATIC_DIR / "index.html"
    if not index_path.exists():
        return JSONResponse({"status": "Backend running. Frontend not built yet."})
    return FileResponse(index_path)


@app.get("/api/health")
async def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.get("/api/session")
async def get_session_state(request: Request, response: Response):
    session = _get_or_create_session(request, response)
    sid = session["session_id"]
    reports = list_reports(sid)

    latest_ats = next((r for r in reports if r["report_type"] == "ats"), None)
    latest_upgrader = next((r for r in reports if r["report_type"] == "upgrader"), None)
    latest_interview_report = next((r for r in reports if r["report_type"] == "interview"), None)
    latest_interview = get_latest_interview(sid)
    latest_gen_resume = get_latest_generated_resume(sid)

    return {
        "session_id": sid,
        "has_documents": bool(session.get("resume_text") and session.get("jd_text") and session.get("profile_analysis")),
        "resume_filename": session.get("resume_filename"),
        "resume_meta": session.get("resume_meta"),
        "resume_text_preview": (session.get("resume_text") or "")[:1200],
        "jd_filename": session.get("jd_filename"),
        "jd_meta": session.get("jd_meta"),
        "jd_text_preview": (session.get("jd_text") or "")[:1200],
        "profile_analysis": session.get("profile_analysis"),
        "latest_ats": latest_ats,
        "latest_upgrader": latest_upgrader,
        "latest_interview_report": latest_interview_report,
        "latest_interview": latest_interview,
        "latest_generated_resume": latest_gen_resume,
        "reports_count": len(reports),
        "settings": session.get("settings"),
        "available_models": ALLOWED_MODELS,
    }


@app.post("/api/profile/analyze")
async def analyze_profile_endpoint(
    request: Request,
    response: Response,
    resume_file: UploadFile = File(...),
    jd_file: Optional[UploadFile] = File(None),
    jd_text: Optional[str] = Form(None),
):
    session = _get_or_create_session(request, response)
    sid = session["session_id"]

    try:
        resume_bytes = await resume_file.read()
        extracted_resume = extract_text_from_bytes(resume_file.filename or "", resume_bytes, label="Resume")
    except DocumentParseError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    jd_filename = "Pasted Job Description"
    extracted_jd = ""
    if jd_file and jd_file.filename:
        try:
            jd_bytes = await jd_file.read()
            extracted_jd = extract_text_from_bytes(jd_file.filename, jd_bytes, label="Job Description")
            jd_filename = jd_file.filename
        except DocumentParseError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
    elif jd_text and jd_text.strip():
        cleaned_jd = jd_text.strip()
        if len(cleaned_jd) < 40:
            raise HTTPException(
                status_code=400,
                detail="The Job Description text is too short. Please paste the full job description (at least 40 characters).",
            )
        extracted_jd = cleaned_jd
    else:
        raise HTTPException(
            status_code=400,
            detail="Please provide a Job Description by uploading a PDF/DOCX file or pasting the description text.",
        )

    diagnostics = compute_resume_diagnostics(extracted_resume)
    jd_meta = {
        "word_count": len(extracted_jd.split()),
        "source": "file" if (jd_file and jd_file.filename) else "pasted_text",
    }

    try:
        profile_analysis = await analyze_career_profile(
            extracted_resume,
            extracted_jd,
            diagnostics,
            model=session["settings"].get("model"),
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    save_session_documents(
        session_id=sid,
        resume_filename=resume_file.filename or "resume",
        resume_text=extracted_resume,
        resume_meta=diagnostics,
        jd_filename=jd_filename,
        jd_text=extracted_jd,
        jd_meta=jd_meta,
        profile_analysis=profile_analysis,
    )

    return {
        "status": "analyzed",
        "resume_filename": resume_file.filename,
        "resume_meta": diagnostics,
        "jd_filename": jd_filename,
        "jd_meta": jd_meta,
        "profile_analysis": profile_analysis,
    }


@app.delete("/api/profile/documents")
async def remove_documents_endpoint(request: Request, response: Response):
    session = _get_or_create_session(request, response)
    delete_session_documents(session["session_id"])
    return {"status": "deleted"}


@app.post("/api/ats/analyze")
async def ats_analyze_endpoint(request: Request, response: Response):
    session = _get_or_create_session(request, response)
    _require_documents(session)

    try:
        ats_result = await run_ats_analysis(
            resume_text=session["resume_text"],
            jd_text=session["jd_text"],
            resume_diagnostics=session["resume_meta"] or {},
            profile_analysis=session["profile_analysis"] or {},
            model=session["settings"].get("model"),
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    target_job = (
        (session.get("profile_analysis") or {})
        .get("jd_profile", {})
        .get("target_job_title", "Target Role")
    )
    saved = save_report(
        session_id=session["session_id"],
        report_type="ats",
        title=f"ATS Analysis — {target_job}",
        target_job_title=target_job,
        score=ats_result.get("overall_score"),
        payload=ats_result,
    )
    return saved


@app.post("/api/upgrader/analyze")
async def upgrader_analyze_endpoint(request: Request, response: Response):
    session = _get_or_create_session(request, response)
    _require_documents(session)

    try:
        upgrade_result = await run_resume_upgrader(
            resume_text=session["resume_text"],
            jd_text=session["jd_text"],
            profile_analysis=session["profile_analysis"] or {},
            model=session["settings"].get("model"),
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    target_job = (
        (session.get("profile_analysis") or {})
        .get("jd_profile", {})
        .get("target_job_title", "Target Role")
    )
    saved = save_report(
        session_id=session["session_id"],
        report_type="upgrader",
        title=f"Resume Upgrade Plan — {target_job}",
        target_job_title=target_job,
        score=None,
        payload=upgrade_result,
    )
    return saved


@app.post("/api/upgrader/generate")
async def upgrader_generate_endpoint(
    payload: GenerateResumeRequest,
    request: Request,
    response: Response,
):
    session = _get_or_create_session(request, response)
    _require_documents(session)
    sid = session["session_id"]

    report = None
    if payload.report_id:
        report = get_report(sid, payload.report_id)
    else:
        reports = list_reports(sid)
        report = next((r for r in reports if r["report_type"] == "upgrader"), None)

    if not report:
        raise HTTPException(
            status_code=404,
            detail="No Resume Upgrader analysis found. Please run Resume Upgrader first.",
        )

    upgrader_data = report["payload"]
    base_resume = upgrader_data.get("base_resume") or {}
    suggestions = upgrader_data.get("suggestions") or []

    upgraded_structured = apply_resume_upgrades(
        base_resume=base_resume,
        suggestions=suggestions,
        accepted_ids=payload.accepted_suggestion_ids,
        clarifications=payload.clarifications,
        custom_summary=payload.custom_summary,
        additional_skills=payload.additional_skills,
    )

    target_job = report.get("target_job_title") or "Target Role"
    saved_gen = save_generated_resume(
        session_id=sid,
        title=f"Improved Resume ({target_job})",
        structured=upgraded_structured,
    )
    return saved_gen


@app.get("/api/upgrader/download/{gen_id}/{fmt}")
async def download_generated_resume(
    gen_id: str,
    fmt: str,
    request: Request,
    response: Response,
):
    session = _get_or_create_session(request, response)
    gen = get_generated_resume(session["session_id"], gen_id)
    if not gen:
        raise HTTPException(status_code=404, detail="Generated resume not found.")

    fmt_clean = fmt.lower().strip()
    structured = gen["structured"]
    safe_name = (structured.get("full_name") or "Improved_Resume").strip().replace(" ", "_")
    safe_name = "".join(c for c in safe_name if c.isalnum() or c in ("_", "-")) or "Improved_Resume"

    if fmt_clean == "pdf":
        data = build_resume_pdf(structured)
        return StreamingResponse(
            BytesIO(data),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{safe_name}_Improved.pdf"'},
        )
    elif fmt_clean == "docx":
        data = build_resume_docx(structured)
        return StreamingResponse(
            BytesIO(data),
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f'attachment; filename="{safe_name}_Improved.docx"'},
        )
    else:
        raise HTTPException(status_code=400, detail="Format must be 'pdf' or 'docx'.")


@app.post("/api/interview/start")
async def interview_start_endpoint(
    setup: InterviewSetupRequest,
    request: Request,
    response: Response,
):
    session = _get_or_create_session(request, response)
    _require_documents(session)

    try:
        opening = await start_mock_interview(
            resume_text=session["resume_text"],
            jd_text=session["jd_text"],
            profile_analysis=session["profile_analysis"] or {},
            difficulty=setup.difficulty,
            interview_type=setup.interview_type,
            num_questions=setup.num_questions,
            model=session["settings"].get("model"),
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    initial_messages = [
        {
            "role": "interviewer",
            "content": opening.get("greeting", "Welcome to your mock interview."),
            "question": opening.get("question", ""),
            "question_number": 1,
            "question_focus": opening.get("question_focus", setup.interview_type),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    ]

    interview = create_interview(
        session_id=session["session_id"],
        difficulty=setup.difficulty,
        interview_type=setup.interview_type,
        num_questions=setup.num_questions,
        initial_messages=initial_messages,
    )
    return interview


@app.post("/api/interview/answer")
async def interview_answer_endpoint(
    payload: InterviewAnswerRequest,
    request: Request,
    response: Response,
):
    session = _get_or_create_session(request, response)
    _require_documents(session)
    sid = session["session_id"]

    interview = get_interview(sid, payload.interview_id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if interview["status"] != "active":
        raise HTTPException(status_code=400, detail="This interview is already completed.")

    messages = list(interview["messages"])
    evaluations = list(interview["evaluations"])
    current_index = interview["current_index"]
    num_questions = interview["num_questions"]

    messages.append(
        {
            "role": "candidate",
            "content": payload.answer.strip(),
            "question_number": current_index,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )

    try:
        step = await evaluate_answer_and_next(
            resume_text=session["resume_text"],
            jd_text=session["jd_text"],
            profile_analysis=session["profile_analysis"] or {},
            difficulty=interview["difficulty"],
            interview_type=interview["interview_type"],
            num_questions=num_questions,
            current_index=current_index,
            messages=messages,
            current_answer=payload.answer.strip(),
            model=session["settings"].get("model"),
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    evaluation = step.get("evaluation") or {}
    evaluation["question_number"] = current_index
    evaluations.append(evaluation)

    is_done = current_index >= num_questions or not step.get("next_question")
    feedback_text = evaluation.get("constructive_feedback", "Thank you for your response.")
    transition_text = step.get("interviewer_transition", "")

    if is_done:
        messages.append(
            {
                "role": "interviewer",
                "content": f"{feedback_text}\n\n{transition_text}".strip(),
                "feedback": evaluation,
                "is_closing": True,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        )
        try:
            final_report = await generate_final_interview_report(
                resume_text=session["resume_text"],
                jd_text=session["jd_text"],
                profile_analysis=session["profile_analysis"] or {},
                difficulty=interview["difficulty"],
                interview_type=interview["interview_type"],
                num_questions=num_questions,
                evaluations=evaluations,
                elapsed_seconds=payload.elapsed_seconds,
                model=session["settings"].get("model"),
            )
        except AIServiceError as exc:
            raise HTTPException(status_code=502, detail=str(exc))

        updated = update_interview(
            session_id=sid,
            interview_id=interview["id"],
            current_index=current_index,
            status="completed",
            messages=messages,
            evaluations=evaluations,
            elapsed_seconds=payload.elapsed_seconds,
            final_report=final_report,
        )
        target_job = (
            (session.get("profile_analysis") or {})
            .get("jd_profile", {})
            .get("target_job_title", "Target Role")
        )
        save_report(
            session_id=sid,
            report_type="interview",
            title=f"Mock Interview ({interview['difficulty']} · {interview['interview_type']}) — {target_job}",
            target_job_title=target_job,
            score=final_report.get("overall_score"),
            payload={
                "setup": {
                    "difficulty": interview["difficulty"],
                    "interview_type": interview["interview_type"],
                    "num_questions": num_questions,
                    "answered": len(evaluations),
                    "elapsed_seconds": payload.elapsed_seconds,
                },
                "report": final_report,
            },
        )
        return updated

    next_idx = current_index + 1
    messages.append(
        {
            "role": "interviewer",
            "content": f"{feedback_text} {transition_text}".strip(),
            "feedback": evaluation,
            "question": step.get("next_question"),
            "question_number": next_idx,
            "question_focus": step.get("next_question_focus", interview["interview_type"]),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )

    updated = update_interview(
        session_id=sid,
        interview_id=interview["id"],
        current_index=next_idx,
        status="active",
        messages=messages,
        evaluations=evaluations,
        elapsed_seconds=payload.elapsed_seconds,
    )
    return updated


@app.post("/api/interview/finish")
async def interview_finish_endpoint(
    payload: InterviewFinishRequest,
    request: Request,
    response: Response,
):
    session = _get_or_create_session(request, response)
    _require_documents(session)
    sid = session["session_id"]

    interview = get_interview(sid, payload.interview_id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if interview["status"] == "completed" and interview.get("final_report"):
        return interview
    if not interview.get("evaluations"):
        raise HTTPException(
            status_code=400,
            detail="Please answer at least one question before generating an interview evaluation report.",
        )

    try:
        final_report = await generate_final_interview_report(
            resume_text=session["resume_text"],
            jd_text=session["jd_text"],
            profile_analysis=session["profile_analysis"] or {},
            difficulty=interview["difficulty"],
            interview_type=interview["interview_type"],
            num_questions=interview["num_questions"],
            evaluations=interview["evaluations"],
            elapsed_seconds=payload.elapsed_seconds,
            model=session["settings"].get("model"),
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    updated = update_interview(
        session_id=sid,
        interview_id=interview["id"],
        current_index=interview["current_index"],
        status="completed",
        messages=interview["messages"],
        evaluations=interview["evaluations"],
        elapsed_seconds=payload.elapsed_seconds,
        final_report=final_report,
    )

    target_job = (
        (session.get("profile_analysis") or {})
        .get("jd_profile", {})
        .get("target_job_title", "Target Role")
    )
    save_report(
        session_id=sid,
        report_type="interview",
        title=f"Mock Interview ({interview['difficulty']} · {interview['interview_type']}) — {target_job}",
        target_job_title=target_job,
        score=final_report.get("overall_score"),
        payload={
            "setup": {
                "difficulty": interview["difficulty"],
                "interview_type": interview["interview_type"],
                "num_questions": interview["num_questions"],
                "answered": len(interview["evaluations"]),
                "elapsed_seconds": payload.elapsed_seconds,
            },
            "report": final_report,
        },
    )
    return updated


@app.get("/api/reports")
async def list_reports_endpoint(request: Request, response: Response):
    session = _get_or_create_session(request, response)
    return {"reports": list_reports(session["session_id"])}


@app.get("/api/reports/{report_id}")
async def get_report_endpoint(report_id: str, request: Request, response: Response):
    session = _get_or_create_session(request, response)
    report = get_report(session["session_id"], report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    return report


@app.delete("/api/reports/{report_id}")
async def delete_report_endpoint(report_id: str, request: Request, response: Response):
    session = _get_or_create_session(request, response)
    deleted = delete_report(session["session_id"], report_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Report not found.")
    return {"status": "deleted", "id": report_id}


@app.put("/api/settings")
async def update_settings_endpoint(
    payload: SettingsUpdateRequest,
    request: Request,
    response: Response,
):
    session = _get_or_create_session(request, response)
    updates = payload.model_dump(exclude_none=True)
    if "model" in updates and updates["model"] not in ALLOWED_MODELS:
        raise HTTPException(status_code=400, detail="Unsupported AI model selected.")
    settings = update_session_settings(session["session_id"], updates)
    return {"settings": settings}


@app.delete("/api/session/purge")
async def purge_session_endpoint(request: Request, response: Response):
    session = _get_or_create_session(request, response)
    purge_session_all(session["session_id"])
    return {"status": "purged"}


if __name__ == "__main__":
    host = os.getenv("APP_HOST", "127.0.0.1")
    port = int(os.getenv("APP_PORT", "8000"))
    uvicorn.run("app:app", host=host, port=port, reload=False)
