from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class InterviewSetupRequest(BaseModel):
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Intermediate"
    interview_type: Literal["Technical", "HR", "Behavioral", "Mixed"] = "Mixed"
    num_questions: Literal[5, 10, 15] = 10


class InterviewAnswerRequest(BaseModel):
    interview_id: str
    answer: str = Field(..., min_length=1, max_length=8000)
    elapsed_seconds: int = Field(default=0, ge=0)


class InterviewFinishRequest(BaseModel):
    interview_id: str
    elapsed_seconds: int = Field(default=0, ge=0)


class GenerateResumeRequest(BaseModel):
    report_id: Optional[str] = None
    accepted_suggestion_ids: List[str] = Field(default_factory=list)
    clarifications: Dict[str, str] = Field(default_factory=dict)
    custom_summary: Optional[str] = None
    additional_skills: List[str] = Field(default_factory=list)


class SettingsUpdateRequest(BaseModel):
    model: Optional[str] = None
    voice_auto_speak: Optional[bool] = None
    voice_input_enabled: Optional[bool] = None
