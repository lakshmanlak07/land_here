"""
Account management for the authenticated user.

Currently exposes account deletion ("right to deletion"). This endpoint is the
single place a user's account is destroyed, so it is intentionally strict:

  * Auth-gated   — requires a valid Bearer token (the current user).
  * Confirmation — requires re-entering the account password.
  * Complete     — removes ALL data tied to the user (see ACCOUNT_DELETION.md).

Data model note: every user-owned table (refresh_tokens, password_resets,
user_data) references `users` with ON DELETE CASCADE. Originally one table referenced `users` — `refresh_tokens.user_id`, added
later by migration d4e6f8a0b2c4 for replay-safe refresh rotation. It is declared
ON DELETE CASCADE, so deleting the `users` row removes that user's token rows
with it and leaves nothing orphaned; the cascade is the only thing doing this,
which is why it is covered by
tests/test_security.py::test_account_deletion_leaves_no_orphaned_refresh_tokens.
Everything else the User row touches is shared `countries` reference data, which
is never user-owned.

Deletion also invalidates the user's credentials immediately and from both
directions: `get_current_user` looks the user up by id on every request and
returns 401 once the row is gone, and POST /auth/refresh re-checks that the User
row still exists before minting a new pair, so an outstanding refresh token
cannot resurrect a deleted account.
"""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_pro
from app.core.rate_limit import enforce_limit, rate_limiter
from app.core.security import verify_password
from app.models.user import User
from app.models.user_data import UserData
from app.schemas.user import AccountDeleteRequest, UserDataIn, UserDataOut

router = APIRouter(prefix="/account", tags=["account"])

_delete_limit = rate_limiter("account_delete", limit=5, window_seconds=60)
# The app uploads when it goes to the background, at most every few minutes.
_data_limit = rate_limiter("account_data", limit=30, window_seconds=60)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(_delete_limit)])
def delete_account(
    body: AccountDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the CURRENT user's account and all associated data.

    Only the logged-in user can delete their own account (the row deleted is
    always `current_user`, derived from the token — never an id from the
    request). The password is re-verified as an explicit confirmation that this
    irreversible action is intended by the account owner.
    """
    # Per account as well as per IP: a stolen access token must not allow
    # unlimited password guessing from many addresses.
    enforce_limit(f"rl:account_delete_user:{current_user.id}", limit=10, window_seconds=3600)
    if not verify_password(body.password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password.",
        )

    # Deleting the User row cascades (ON DELETE CASCADE) to refresh_tokens,
    # purchases, password_resets and user_data. purchase_notifications hold no
    # user link and stay; a later Apple re-verify still sees any refund there. After commit the user's JWT is
    # dead (get_current_user can no longer resolve the id).
    db.delete(current_user)
    db.commit()
    return None


@router.get("/data", response_model=UserDataOut, dependencies=[Depends(_data_limit)])
def get_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The current user's saved copy of their on-phone data, if they made one."""
    row = db.get(UserData, current_user.id)
    if row is None:
        raise HTTPException(status_code=404, detail="No saved copy in your account yet.")
    return row


@router.put("/data", response_model=UserDataOut, dependencies=[Depends(_data_limit)])
def put_data(body: UserDataIn, current_user: User = Depends(require_pro), db: Session = Depends(get_db)):
    """Replace the current user's saved copy (LandHere Pro: storing it costs
    server space). Reading and deleting a copy stay free, so losing Pro never
    traps a student's data. Size and JSON shape only: the
    contents are the app's own backup format, checked by the app on restore."""
    try:
        parsed = json.loads(body.data)
    except ValueError:
        raise HTTPException(status_code=422, detail="Saved data must be JSON.")
    if not isinstance(parsed, dict) or parsed.get("app") != "landhere":
        raise HTTPException(status_code=422, detail="Saved data must be a LandHere backup.")
    row = db.get(UserData, current_user.id)
    now = datetime.now(timezone.utc)
    if row is None:
        row = UserData(user_id=current_user.id, data=body.data, updated_at=now)
        db.add(row)
    else:
        row.data = body.data
        row.updated_at = now
    db.commit()
    db.refresh(row)
    return row


@router.delete("/data", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(_data_limit)])
def delete_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Remove the saved copy (turning account backup off)."""
    db.query(UserData).filter(UserData.user_id == current_user.id).delete()
    db.commit()
    return None
