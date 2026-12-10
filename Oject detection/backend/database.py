from contextlib import contextmanager
from datetime import datetime, timezone
import json
import secrets
import sqlite3
from typing import Any, Dict, List, Optional

from .config import DB_PATH, GROQ_MODEL


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                resume_filename TEXT,
                resume_text TEXT,
                resume_meta_json TEXT,
                jd_filename TEXT,
                jd_text TEXT,
                jd_meta_json TEXT,
                profile_analysis_json TEXT,
                settings_json TEXT
            );

            CREATE TABLE IF NOT EXISTS reports (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                report_type TEXT NOT NULL,
                title TEXT NOT NULL,
                target_job_title TEXT,
                score REAL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS interviews (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                interview_type TEXT NOT NULL,
                num_questions INTEGER NOT NULL,
                current_index INTEGER NOT NULL,
                status TEXT NOT NULL,
                messages_json TEXT NOT NULL,
                evaluations_json TEXT NOT NULL,
                final_report_json TEXT,
                elapsed_seconds INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS generated_resumes (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                title TEXT NOT NULL,
                structured_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
            );
            """
        )


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def _default_settings() -> Dict[str, Any]:
    return {
        "model": GROQ_MODEL,
        "voice_auto_speak": False,
        "voice_input_enabled": True,
    }


def ensure_session(session_id: Optional[str] = None) -> Dict[str, Any]:
    now = _now_iso()
    with get_conn() as conn:
        if session_id:
            row = conn.execute(
                "SELECT * FROM sessions WHERE session_id = ?", (session_id,)
            ).fetchone()
            if row:
                return _row_to_session(row)

        new_id = session_id or secrets.token_urlsafe(24)
        settings = json.dumps(_default_settings())
        conn.execute(
            """
            INSERT INTO sessions (session_id, created_at, updated_at, settings_json)
            VALUES (?, ?, ?, ?)
            """,
            (new_id, now, now, settings),
        )
        row = conn.execute(
            "SELECT * FROM sessions WHERE session_id = ?", (new_id,)
        ).fetchone()
        return _row_to_session(row)


def _row_to_session(row: sqlite3.Row) -> Dict[str, Any]:
    def _loads(val: Optional[str], fallback: Any = None) -> Any:
        if not val:
            return fallback
        try:
            return json.loads(val)
        except Exception:
            return fallback

    settings = _default_settings()
    settings.update(_loads(row["settings_json"], {}) or {})
    return {
        "session_id": row["session_id"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "resume_filename": row["resume_filename"],
        "resume_text": row["resume_text"],
        "resume_meta": _loads(row["resume_meta_json"]),
        "jd_filename": row["jd_filename"],
        "jd_text": row["jd_text"],
        "jd_meta": _loads(row["jd_meta_json"]),
        "profile_analysis": _loads(row["profile_analysis_json"]),
        "settings": settings,
    }


def save_session_documents(
    session_id: str,
    resume_filename: str,
    resume_text: str,
    resume_meta: Dict[str, Any],
    jd_filename: str,
    jd_text: str,
    jd_meta: Dict[str, Any],
    profile_analysis: Dict[str, Any],
) -> None:
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            UPDATE sessions
            SET updated_at = ?,
                resume_filename = ?,
                resume_text = ?,
                resume_meta_json = ?,
                jd_filename = ?,
                jd_text = ?,
                jd_meta_json = ?,
                profile_analysis_json = ?
            WHERE session_id = ?
            """,
            (
                now,
                resume_filename,
                resume_text,
                json.dumps(resume_meta),
                jd_filename,
                jd_text,
                json.dumps(jd_meta),
                json.dumps(profile_analysis),
                session_id,
            ),
        )


def update_session_settings(session_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    session = ensure_session(session_id)
    settings = session["settings"]
    for k, v in updates.items():
        if v is not None:
            settings[k] = v
    with get_conn() as conn:
        conn.execute(
            "UPDATE sessions SET settings_json = ?, updated_at = ? WHERE session_id = ?",
            (json.dumps(settings), _now_iso(), session_id),
        )
    return settings


def delete_session_documents(session_id: str) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            UPDATE sessions
            SET updated_at = ?,
                resume_filename = NULL,
                resume_text = NULL,
                resume_meta_json = NULL,
                jd_filename = NULL,
                jd_text = NULL,
                jd_meta_json = NULL,
                profile_analysis_json = NULL
            WHERE session_id = ?
            """,
            (_now_iso(), session_id),
        )


def purge_session_all(session_id: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM reports WHERE session_id = ?", (session_id,))
        conn.execute("DELETE FROM interviews WHERE session_id = ?", (session_id,))
        conn.execute("DELETE FROM generated_resumes WHERE session_id = ?", (session_id,))
        conn.execute(
            """
            UPDATE sessions
            SET updated_at = ?,
                resume_filename = NULL,
                resume_text = NULL,
                resume_meta_json = NULL,
                jd_filename = NULL,
                jd_text = NULL,
                jd_meta_json = NULL,
                profile_analysis_json = NULL
            WHERE session_id = ?
            """,
            (_now_iso(), session_id),
        )


def save_report(
    session_id: str,
    report_type: str,
    title: str,
    target_job_title: str,
    score: Optional[float],
    payload: Dict[str, Any],
) -> Dict[str, Any]:
    report_id = f"{report_type}_{secrets.token_hex(6)}"
    created_at = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO reports (id, session_id, report_type, title, target_job_title, score, payload_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report_id,
                session_id,
                report_type,
                title,
                target_job_title,
                score,
                json.dumps(payload),
                created_at,
            ),
        )
    return {
        "id": report_id,
        "report_type": report_type,
        "title": title,
        "target_job_title": target_job_title,
        "score": score,
        "payload": payload,
        "created_at": created_at,
    }


def list_reports(session_id: str) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, report_type, title, target_job_title, score, payload_json, created_at
            FROM reports
            WHERE session_id = ?
            ORDER BY created_at DESC
            """,
            (session_id,),
        ).fetchall()
    results: List[Dict[str, Any]] = []
    for r in rows:
        results.append(
            {
                "id": r["id"],
                "report_type": r["report_type"],
                "title": r["title"],
                "target_job_title": r["target_job_title"],
                "score": r["score"],
                "payload": json.loads(r["payload_json"]),
                "created_at": r["created_at"],
            }
        )
    return results


def get_report(session_id: str, report_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        r = conn.execute(
            """
            SELECT id, report_type, title, target_job_title, score, payload_json, created_at
            FROM reports
            WHERE session_id = ? AND id = ?
            """,
            (session_id, report_id),
        ).fetchone()
    if not r:
        return None
    return {
        "id": r["id"],
        "report_type": r["report_type"],
        "title": r["title"],
        "target_job_title": r["target_job_title"],
        "score": r["score"],
        "payload": json.loads(r["payload_json"]),
        "created_at": r["created_at"],
    }


def delete_report(session_id: str, report_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM reports WHERE session_id = ? AND id = ?",
            (session_id, report_id),
        )
        return cur.rowcount > 0


def create_interview(
    session_id: str,
    difficulty: str,
    interview_type: str,
    num_questions: int,
    initial_messages: List[Dict[str, Any]],
) -> Dict[str, Any]:
    interview_id = f"int_{secrets.token_hex(6)}"
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO interviews (
                id, session_id, difficulty, interview_type, num_questions,
                current_index, status, messages_json, evaluations_json,
                final_report_json, elapsed_seconds, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, 1, 'active', ?, '[]', NULL, 0, ?, ?)
            """,
            (
                interview_id,
                session_id,
                difficulty,
                interview_type,
                num_questions,
                json.dumps(initial_messages),
                now,
                now,
            ),
        )
    return get_interview(session_id, interview_id)


def get_interview(session_id: str, interview_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        r = conn.execute(
            "SELECT * FROM interviews WHERE session_id = ? AND id = ?",
            (session_id, interview_id),
        ).fetchone()
    if not r:
        return None
    return _row_to_interview(r)


def get_latest_interview(session_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        r = conn.execute(
            "SELECT * FROM interviews WHERE session_id = ? ORDER BY created_at DESC LIMIT 1",
            (session_id,),
        ).fetchone()
    if not r:
        return None
    return _row_to_interview(r)


def _row_to_interview(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": r["id"],
        "session_id": r["session_id"],
        "difficulty": r["difficulty"],
        "interview_type": r["interview_type"],
        "num_questions": r["num_questions"],
        "current_index": r["current_index"],
        "status": r["status"],
        "messages": json.loads(r["messages_json"]),
        "evaluations": json.loads(r["evaluations_json"]),
        "final_report": json.loads(r["final_report_json"]) if r["final_report_json"] else None,
        "elapsed_seconds": r["elapsed_seconds"],
        "created_at": r["created_at"],
        "updated_at": r["updated_at"],
    }


def update_interview(
    session_id: str,
    interview_id: str,
    current_index: int,
    status: str,
    messages: List[Dict[str, Any]],
    evaluations: List[Dict[str, Any]],
    elapsed_seconds: int,
    final_report: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            UPDATE interviews
            SET current_index = ?,
                status = ?,
                messages_json = ?,
                evaluations_json = ?,
                final_report_json = ?,
                elapsed_seconds = ?,
                updated_at = ?
            WHERE session_id = ? AND id = ?
            """,
            (
                current_index,
                status,
                json.dumps(messages),
                json.dumps(evaluations),
                json.dumps(final_report) if final_report is not None else None,
                elapsed_seconds,
                now,
                session_id,
                interview_id,
            ),
        )
    return get_interview(session_id, interview_id)


def save_generated_resume(
    session_id: str, title: str, structured: Dict[str, Any]
) -> Dict[str, Any]:
    gen_id = f"res_{secrets.token_hex(6)}"
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO generated_resumes (id, session_id, title, structured_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (gen_id, session_id, title, json.dumps(structured), now),
        )
    return {
        "id": gen_id,
        "title": title,
        "structured": structured,
        "created_at": now,
    }


def get_generated_resume(session_id: str, gen_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        r = conn.execute(
            "SELECT * FROM generated_resumes WHERE session_id = ? AND id = ?",
            (session_id, gen_id),
        ).fetchone()
    if not r:
        return None
    return {
        "id": r["id"],
        "title": r["title"],
        "structured": json.loads(r["structured_json"]),
        "created_at": r["created_at"],
    }


def get_latest_generated_resume(session_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        r = conn.execute(
            "SELECT * FROM generated_resumes WHERE session_id = ? ORDER BY created_at DESC LIMIT 1",
            (session_id,),
        ).fetchone()
    if not r:
        return None
    return {
        "id": r["id"],
        "title": r["title"],
        "structured": json.loads(r["structured_json"]),
        "created_at": r["created_at"],
    }
