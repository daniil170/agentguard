from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ReviewDecisionRequest(BaseModel):
    """Request payload for approving or rejecting a review-pending audit event."""

    model_config = ConfigDict(extra="forbid")

    decision: Literal["approved", "rejected"]
    comment: str = Field(default="", max_length=500)


class ReviewDecisionResponse(BaseModel):
    """Response payload for a recorded human review decision."""

    review_id: str
    audit_event_id: str
    workspace_id: str
    decision: Literal["approved", "rejected"]
    comment: str
    reviewer_user_id: str
    executed: Literal[False] = False
    created_at: datetime
