from __future__ import annotations

from typing import Annotated, Literal, cast
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.database import get_db
from app.models.audit import AuditEvent
from app.models.review import ReviewDecision
from app.schemas.review import ReviewDecisionRequest, ReviewDecisionResponse
from app.services.workspace import ensure_workspace_access

router = APIRouter(tags=["reviews"])


@router.post("/reviews/{audit_event_id}/decision", response_model=ReviewDecisionResponse)
def submit_review_decision(
    audit_event_id: str,
    payload: ReviewDecisionRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
) -> ReviewDecisionResponse:
    """Record a safe approve/reject decision for a review-pending audit event."""
    audit_event = db.get(AuditEvent, audit_event_id)
    if audit_event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit event not found.",
        )

    ensure_workspace_access(db, user_id=current_user.user_id, workspace_id=audit_event.workspace_id)

    if audit_event.decision != "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only events with decision 'review' can be reviewed.",
        )

    existing = db.scalar(
        select(ReviewDecision).where(ReviewDecision.audit_event_id == audit_event_id)
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A review decision has already been recorded for this event.",
        )

    review = ReviewDecision(
        id=f"rev_{uuid4().hex[:12]}",
        audit_event_id=audit_event.id,
        workspace_id=audit_event.workspace_id,
        reviewer_user_id=current_user.user_id,
        decision=payload.decision,
        comment=payload.comment.strip(),
        executed=False,
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    return ReviewDecisionResponse(
        review_id=review.id,
        audit_event_id=review.audit_event_id,
        workspace_id=review.workspace_id,
        decision=cast(Literal["approved", "rejected"], review.decision),
        comment=review.comment,
        reviewer_user_id=review.reviewer_user_id,
        executed=False,
        created_at=review.created_at,
    )
