import json
import re
from typing import Any, Dict, List, Optional
import httpx

from .config import GROQ_API_KEY, GROQ_API_URL, GROQ_MODEL


class AIServiceError(RuntimeError):
    """Raised when the AI provider returns an error or invalid response."""


CORE_RULES = """
CORE RULES (STRICT):
1. Always rely ONLY on the candidate's uploaded resume and the provided job description as primary sources.
2. NEVER fabricate work experience, skills, certifications, technologies, projects, or numerical metrics that are not present in the resume.
3. Clearly distinguish missing information (things the candidate may have done but didn't write clearly) from genuinely absent qualifications.
4. Provide personalized, document-specific recommendations—never generic filler.
5. Explain WHY every key recommendation matters in simple, student-friendly language.
6. Never claim guaranteed ATS success or guaranteed job offers.
7. Output VALID JSON ONLY matching the exact requested schema.
""".strip()


def _extract_json(raw_text: str) -> Dict[str, Any]:
    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group(0))
        raise


async def call_groq_json(
    system_prompt: str,
    user_prompt: str,
    model: Optional[str] = None,
    temperature: float = 0.25,
    max_tokens: int = 3800,
) -> Dict[str, Any]:
    if not GROQ_API_KEY:
        raise AIServiceError("Server AI key is not configured. Please check backend .env configuration.")

    chosen_model = (model or GROQ_MODEL or "openai/gpt-oss-120b").strip()
    fallback_chain = [chosen_model] + [
        m for m in ("openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b") if m != chosen_model
    ]
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    async with httpx.AsyncClient(timeout=75.0) as client:
        last_error: Optional[Exception] = None
        for active_model in fallback_chain:
            for attempt in range(2):
                payload = {
                    "model": active_model,
                    "messages": messages,
                    "temperature": temperature if attempt == 0 else 0.1,
                    "max_tokens": max_tokens,
                    "response_format": {"type": "json_object"},
                }
                try:
                    resp = await client.post(GROQ_API_URL, headers=headers, json=payload)
                    if resp.status_code == 400 and "response_format" in resp.text:
                        payload.pop("response_format", None)
                        resp = await client.post(GROQ_API_URL, headers=headers, json=payload)
                    if resp.status_code == 429:
                        last_error = AIServiceError(f"Rate limit on {active_model}")
                        break  # Try next fallback model immediately
                    if resp.status_code >= 400:
                        detail = resp.text[:400]
                        raise AIServiceError(f"AI service returned HTTP {resp.status_code}: {detail}")

                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    return _extract_json(content)
                except (json.JSONDecodeError, KeyError, IndexError) as exc:
                    last_error = exc
                    messages.append(
                        {
                            "role": "user",
                            "content": "Your previous output was not valid JSON. Return ONLY a strictly valid JSON object matching the schema.",
                        }
                    )
                except httpx.HTTPError as exc:
                    raise AIServiceError(f"Network error contacting AI service: {exc}") from exc

        raise AIServiceError(f"AI service temporarily busy or returned invalid JSON: {last_error}")


async def analyze_career_profile(
    resume_text: str,
    jd_text: str,
    resume_diagnostics: Dict[str, Any],
    model: Optional[str] = None,
) -> Dict[str, Any]:
    system_prompt = f"""
You are an expert career advisor and document intelligence parser.
{CORE_RULES}

Extract a factual structured profile from the Resume and the Job Description.
Return JSON with exact keys:
{{
  "resume_profile": {{
    "candidate_name": "string or 'Candidate'",
    "email": "string or ''",
    "phone": "string or ''",
    "location": "string or ''",
    "headline": "short factual title/status from resume",
    "experience_level": "Student / Fresher / Junior / Mid-level / Senior (inferred strictly from resume)",
    "education_summary": "concise summary of degrees/institutions",
    "technical_skills": ["skill1", "skill2"],
    "soft_skills": ["skill1"],
    "key_projects_or_roles": ["item1", "item2"],
    "certifications": ["cert1"]
  }},
  "jd_profile": {{
    "target_job_title": "job title extracted from JD",
    "company": "company name if mentioned, else 'Target Employer'",
    "seniority": "Entry-level / Junior / Mid / Senior / Intern",
    "required_experience": "string summarizing experience required",
    "required_skills": ["skill1", "skill2"],
    "preferred_skills": ["skill1"],
    "key_responsibilities": ["resp1", "resp2"],
    "education_requirements": ["req1"],
    "top_keywords": ["kw1", "kw2"]
  }},
  "initial_fit_summary": "2-3 sentence encouraging, realistic overview of how the candidate's current background connects to the target job."
}}
""".strip()

    user_prompt = f"""
RESUME TEXT:
\"\"\"{resume_text[:14000]}\"\"\"

RESUME STRUCTURAL DIAGNOSTICS:
{json.dumps(resume_diagnostics)}

JOB DESCRIPTION TEXT:
\"\"\"{jd_text[:10000]}\"\"\"
""".strip()

    return await call_groq_json(system_prompt, user_prompt, model=model, temperature=0.15)


async def run_ats_analysis(
    resume_text: str,
    jd_text: str,
    resume_diagnostics: Dict[str, Any],
    profile_analysis: Dict[str, Any],
    model: Optional[str] = None,
) -> Dict[str, Any]:
    system_prompt = f"""
You are an expert ATS (Applicant Tracking System) Specialist and Technical Recruiter.
{CORE_RULES}

Analyze the uploaded resume against the job description across ALL 10 required areas:
1. Keyword Matching
2. Technical Skills Matching
3. Soft Skills Matching
4. Educational Qualification Matching
5. Work Experience Relevance
6. Job Title Relevance
7. Resume Formatting and Readability
8. Missing Skills and Keywords
9. Section Completeness
10. Relevant Achievements

Scoring guidance: Be realistic, objective, and transparent. Base formatting/readability on actual resume structure and diagnostics (word count, bullet usage, contact info, clear sections, quantified achievements).

Return JSON with exact schema:
{{
  "overall_score": 0-100 integer,
  "compatibility_label": "Strong Match | Good Match | Moderate Match | Needs Improvement",
  "overall_summary": "2-3 sentence clear summary grounded in both documents.",
  "categories": [
    {{
      "name": "Keyword Matching",
      "score": 0-100 integer,
      "status": "Strong | Moderate | Weak",
      "finding": "Specific explanation citing actual terms from resume and JD."
    }},
    {{ "name": "Technical Skills Matching", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Soft Skills Matching", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Educational Qualification Matching", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Work Experience Relevance", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Job Title Relevance", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Resume Formatting and Readability", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Missing Skills and Keywords", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Section Completeness", "score": 0, "status": "", "finding": "" }},
    {{ "name": "Relevant Achievements", "score": 0, "status": "", "finding": "" }}
  ],
  "matching_keywords": ["keyword"],
  "missing_keywords": ["keyword"],
  "matching_technical_skills": ["skill"],
  "missing_technical_skills": ["skill"],
  "relevant_experience_highlights": ["specific highlight from resume"],
  "formatting_issues": ["specific formatting or readability issue observed, or empty if none"],
  "resume_strengths": ["specific strength"],
  "areas_requiring_improvement": ["specific gap"],
  "ai_recommendations": [
    {{
      "title": "Actionable recommendation title",
      "category": "Missing Keywords | Skill Visibility | Section Improvement | Formatting | Experience Alignment",
      "priority": "High | Medium | Low",
      "action": "Concrete step referencing specific resume content and JD requirement.",
      "why_it_matters": "Clear student-friendly explanation of why this improves ATS compatibility."
    }}
  ],
  "disclaimer": "This ATS score is an AI-generated estimate based on the provided job description and resume text, not a guaranteed score from an employer's proprietary ATS software."
}}
""".strip()

    user_prompt = f"""
CANDIDATE PROFILE SUMMARY:
{json.dumps(profile_analysis.get("resume_profile", {}))}

JOB DESCRIPTION SUMMARY:
{json.dumps(profile_analysis.get("jd_profile", {}))}

RESUME STRUCTURAL DIAGNOSTICS:
{json.dumps(resume_diagnostics)}

FULL RESUME TEXT:
\"\"\"{resume_text[:14000]}\"\"\"

FULL JOB DESCRIPTION:
\"\"\"{jd_text[:10000]}\"\"\"
""".strip()

    data = await call_groq_json(system_prompt, user_prompt, model=model, temperature=0.2)
    data["overall_score"] = max(0, min(100, int(round(float(data.get("overall_score", 0))))))
    if not data.get("disclaimer"):
        data["disclaimer"] = (
            "This ATS score is an AI-generated estimate based on the provided job description, "
            "not a guaranteed score from an actual employer's ATS software."
        )
    return data


async def run_resume_upgrader(
    resume_text: str,
    jd_text: str,
    profile_analysis: Dict[str, Any],
    model: Optional[str] = None,
) -> Dict[str, Any]:
    system_prompt = f"""
You are a Senior Career Advisor and Resume Editor.
{CORE_RULES}

CRITICAL ANTI-FABRICATION RULE:
- Improve wording, action verbs, clarity, structure, and alignment with the Job Description using ONLY technologies, projects, roles, and facts actually present in the resume.
- If a metric (like %, user count, latency reduction) or detail is missing from the resume, DO NOT invent a fake number! Either keep it truthful without fake metrics or include a clarifying `missing_info_question` asking the student if they have that detail.

Evaluate ALL 10 areas:
1. Professional Summary
2. Technical Skills
3. Soft Skills
4. Work Experience
5. Projects
6. Educational Background
7. Certifications
8. Achievements
9. Action Verbs
10. Job Description Keyword Alignment

Return JSON with exact schema:
{{
  "overall_readiness_note": "Concise encouraging note explaining the upgrade plan.",
  "area_evaluations": [
    {{
      "area": "Professional Summary",
      "rating": "Strong | Good | Needs Work | Missing",
      "notes": "Specific observation from the resume."
    }}
  ],
  "current_analysis": {{
    "strengths": ["specific strength in resume"],
    "weak_descriptions": ["quote or description of weak phrasing found"],
    "missing_information": ["factual detail that is missing or unclear in resume (distinguish from absent experience)"],
    "irrelevant_or_low_value_content": ["item that adds little value for this JD, or empty if none"],
    "missing_job_keywords": ["JD keyword not currently visible in resume"],
    "improvement_areas": ["section/topic needing enhancement"]
  }},
  "improved_summary": "A rewritten, tailored, truthful professional summary for the target JD.",
  "skills_optimization": {{
    "highlight_these_existing_skills": ["skills candidate HAS that match JD"],
    "suggested_skills_to_learn_or_verify": ["JD skills NOT in resume—advise student only to add if they genuinely know them"],
    "recommended_grouping": "Brief advice on how to organize skills section"
  }},
  "keyword_suggestions": [
    {{
      "keyword": "term from JD",
      "where_to_add": "Summary | Skills | Experience | Projects",
      "reason": "Why it helps and only add if truthfully applicable"
    }}
  ],
  "section_recommendations": [
    {{
      "section": "Summary | Experience | Projects | Skills | Education | Certifications | Achievements",
      "recommendation": "Specific actionable advice for this section."
    }}
  ],
  "suggestions": [
    {{
      "id": "sug_1",
      "section": "Professional Summary | Work Experience | Projects | Skills | Achievements",
      "original": "Exact or faithful original line/bullet from the resume",
      "improved": "Stronger, action-verb-driven, JD-aligned rewrite using ONLY factual candidate info",
      "why_better": "Why the rewrite is clearer and more impactful",
      "jd_alignment": "How this connects directly to the target JD",
      "missing_info_question": "Optional question asking student for factual metrics/details if helpful, else ''"
    }}
  ],
  "base_resume": {{
    "full_name": "Candidate full name from resume",
    "contact": ["email", "phone", "location/links present in resume"],
    "summary": "Original summary from resume (or brief factual one)",
    "skills": ["factual skills present in resume"],
    "experience": [
      {{
        "role": "Job/Internship title",
        "company": "Organization",
        "period": "Dates",
        "bullets": ["Original bullet 1", "Original bullet 2"]
      }}
    ],
    "projects": [
      {{
        "name": "Project title",
        "technologies": "Tech used",
        "bullets": ["Original bullet 1"]
      }}
    ],
    "education": [
      {{
        "degree": "Degree/Program",
        "institution": "School/University",
        "period": "Dates",
        "details": "GPA/coursework if stated"
      }}
    ],
    "certifications": ["cert1"],
    "achievements": ["achievement1"]
  }}
}}
Include at least 5-8 high-value items in `suggestions` covering Summary, Experience/Projects bullets, and Skills/Achievements where present.
""".strip()

    user_prompt = f"""
CANDIDATE PROFILE:
{json.dumps(profile_analysis.get("resume_profile", {}))}

TARGET JOB DESCRIPTION SUMMARY:
{json.dumps(profile_analysis.get("jd_profile", {}))}

FULL RESUME TEXT:
\"\"\"{resume_text[:14000]}\"\"\"

FULL JOB DESCRIPTION:
\"\"\"{jd_text[:10000]}\"\"\"
""".strip()

    data = await call_groq_json(system_prompt, user_prompt, model=model, temperature=0.25, max_tokens=4096)
    for idx, sug in enumerate(data.get("suggestions", []), start=1):
        if not sug.get("id"):
            sug["id"] = f"sug_{idx}"
    return data


async def start_mock_interview(
    resume_text: str,
    jd_text: str,
    profile_analysis: Dict[str, Any],
    difficulty: str,
    interview_type: str,
    num_questions: int,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    target_role = profile_analysis.get("jd_profile", {}).get("target_job_title") or "this role"
    candidate_name = profile_analysis.get("resume_profile", {}).get("candidate_name") or "there"

    system_prompt = f"""
You are a professional, warm, realistic job interviewer conducting a {difficulty}-level {interview_type} interview ({num_questions} questions total) for the role of {target_role}.
{CORE_RULES}

INTERVIEWER RULES:
1. Ask ONE clear, well-focused question at a time.
2. Tailor Question 1 to the candidate's actual resume and the job description.
3. Do NOT reveal expected/ideal answers.
4. Keep the tone realistic, encouraging, and professional.

Return JSON:
{{
  "greeting": "Brief warm welcome addressing {candidate_name} and setting expectations for the {num_questions}-question {interview_type} interview.",
  "question": "Question 1 text",
  "question_focus": "Brief tag e.g. Technical Fundamentals | Project Deep-Dive | Behavioral | Role Alignment"
}}
""".strip()

    user_prompt = f"""
RESUME SUMMARY:
{json.dumps(profile_analysis.get("resume_profile", {}))}

JOB DESCRIPTION SUMMARY:
{json.dumps(profile_analysis.get("jd_profile", {}))}

RESUME EXCERPT:
\"\"\"{resume_text[:8000]}\"\"\"

JD EXCERPT:
\"\"\"{jd_text[:6000]}\"\"\"
""".strip()

    return await call_groq_json(system_prompt, user_prompt, model=model, temperature=0.35, max_tokens=1200)


async def evaluate_answer_and_next(
    resume_text: str,
    jd_text: str,
    profile_analysis: Dict[str, Any],
    difficulty: str,
    interview_type: str,
    num_questions: int,
    current_index: int,
    messages: List[Dict[str, Any]],
    current_answer: str,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    is_last = current_index >= num_questions
    last_question = ""
    for msg in reversed(messages):
        if msg.get("role") == "interviewer":
            last_question = msg.get("question") or msg.get("content") or ""
            break

    system_prompt = f"""
You are a professional job interviewer conducting a {difficulty} {interview_type} interview.
You are evaluating Question {current_index} of {num_questions}.
{CORE_RULES}

Evaluate the candidate's answer across 6 criteria (each 0-100):
1. Relevance to the question
2. Technical knowledge
3. Communication skills
4. Clarity and structure
5. Problem-solving ability
6. Practical understanding

IMPORTANT:
- Give constructive, encouraging, honest feedback on the candidate's response.
- Do NOT reveal a full "ideal model answer" right now during the active interview—focus on what they did well and what could be sharper (like adding structure, depth, or a concrete example from their resume).
- {"Since this was the final question, set next_question to null and provide a warm closing note." if is_last else f"Generate Question {current_index + 1} of {num_questions}, adapting naturally to the conversation, the JD, and the candidate's resume without repeating earlier questions."}

Return JSON:
{{
  "evaluation": {{
    "question_number": {current_index},
    "question": "The question that was asked",
    "answer": "Summary or verbatim answer",
    "score": 0-100 integer,
    "criteria": {{
      "relevance": 0-100,
      "technical_knowledge": 0-100,
      "communication": 0-100,
      "clarity_structure": 0-100,
      "problem_solving": 0-100,
      "practical_understanding": 0-100
    }},
    "strengths": ["what was good"],
    "improvements": ["what could be improved without spoiling the full model answer"],
    "constructive_feedback": "2-3 sentence conversational interviewer feedback to show the student right now."
  }},
  "next_question": { "null" if is_last else '"Next single interview question"' },
  "next_question_focus": { "null" if is_last else '"Skill or topic focus tag"' },
  "interviewer_transition": "Short natural conversational bridge before the next question (or closing remark if final question)."
}}
""".strip()

    transcript_snippet = "\n".join(
        f"[{m.get('role', '').upper()}]: {m.get('content', '')}" for m in messages[-8:]
    )

    user_prompt = f"""
CANDIDATE PROFILE:
{json.dumps(profile_analysis.get("resume_profile", {}))}

TARGET JD PROFILE:
{json.dumps(profile_analysis.get("jd_profile", {}))}

RECENT INTERVIEW TRANSCRIPT:
{transcript_snippet}

CURRENT QUESTION (#{current_index}):
{last_question}

CANDIDATE'S ANSWER:
{current_answer}

RESUME EXCERPT:
\"\"\"{resume_text[:5000]}\"\"\"

JD EXCERPT:
\"\"\"{jd_text[:4000]}\"\"\"
""".strip()

    return await call_groq_json(system_prompt, user_prompt, model=model, temperature=0.3, max_tokens=2200)


async def generate_final_interview_report(
    resume_text: str,
    jd_text: str,
    profile_analysis: Dict[str, Any],
    difficulty: str,
    interview_type: str,
    num_questions: int,
    evaluations: List[Dict[str, Any]],
    elapsed_seconds: int,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    system_prompt = f"""
You are a Senior Hiring Manager and Interview Coach writing a comprehensive post-interview evaluation report.
{CORE_RULES}

Synthesize the candidate's actual question-by-question evaluations into a detailed, realistic report.
Return JSON with exact schema:
{{
  "overall_score": 0-100 integer,
  "readiness_level": "Interview Ready | Almost Ready | Developing | Needs Practice",
  "technical_knowledge_score": 0-100 integer,
  "communication_score": 0-100 integer,
  "confidence_clarity_score": 0-100 integer,
  "problem_solving_score": 0-100 integer,
  "performance_summary": "3-4 sentence personalized summary referencing their actual answers, strengths, and target job.",
  "question_evaluations": [
    {{
      "question_number": 1,
      "question": "question text",
      "answer_excerpt": "brief summary of candidate answer",
      "score": 0-100,
      "verdict": "Strong | Solid | Needs Improvement",
      "feedback": "Specific evaluation and how to answer even better next time."
    }}
  ],
  "strong_answers": ["Highlight of strong answer(s)"],
  "weak_answers": ["Highlight of weaker answer(s) or unanswered gaps"],
  "suggested_improvements": ["Actionable improvement 1", "Actionable improvement 2"],
  "recommended_study_topics": [
    {{
      "topic": "Topic name grounded in JD + gaps",
      "reason": "Why this matters for the target role"
    }}
  ],
  "preparation_plan": [
    {{
      "step": "Phase/Day e.g. Days 1-2",
      "focus": "Concrete practice action tailored to the candidate"
    }}
  ]
}}
""".strip()

    user_prompt = f"""
INTERVIEW CONFIG:
Difficulty: {difficulty}, Type: {interview_type}, Questions Planned: {num_questions}, Questions Answered: {len(evaluations)}, Duration: {elapsed_seconds}s

CANDIDATE PROFILE:
{json.dumps(profile_analysis.get("resume_profile", {}))}

TARGET JD PROFILE:
{json.dumps(profile_analysis.get("jd_profile", {}))}

QUESTION-BY-QUESTION EVALUATIONS:
{json.dumps(evaluations)}

JD EXCERPT:
\"\"\"{jd_text[:4000]}\"\"\"
""".strip()

    data = await call_groq_json(system_prompt, user_prompt, model=model, temperature=0.25, max_tokens=3200)
    for key in [
        "overall_score",
        "technical_knowledge_score",
        "communication_score",
        "confidence_clarity_score",
        "problem_solving_score",
    ]:
        data[key] = max(0, min(100, int(round(float(data.get(key, 0))))))
    return data
