import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user, parse_subject_uuid
from app.core.rate_limit import _client_ip as client_ip, enforce_limit, rate_limiter
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_refresh_claims,
)
from app.core.mailer import send_mail
from app.models.password_reset import PasswordReset
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.user import (
    UserRegister,
    UserLogin,
    UserOut,
    UserOnboarding,
    TokenOut,
    RefreshRequest,
    PasswordForgotRequest,
    PasswordResetRequest,
)

router = APIRouter(prefix="/auth", tags=["auth"])

# Generous per-IP limits: well above any human-driven flow, low enough to
# blunt automated brute-force / credential stuffing. Fails CLOSED: a limiter
# error rejects the request with 429 rather than allowing it (see rate_limit).
_register_limit   = rate_limiter("auth_register",   limit=15,  window_seconds=60)
_login_limit      = rate_limiter("auth_login",      limit=30,  window_seconds=60)
# Refresh fires roughly once per access-token lifetime per device.
_refresh_limit    = rate_limiter("auth_refresh",    limit=60,  window_seconds=60)
# Profile updates: onboarding sends one PATCH per question answered.
_update_me_limit  = rate_limiter("auth_update_me",  limit=60,  window_seconds=60)
# Password reset: each request can send an email, so keep it tight.
_forgot_limit     = rate_limiter("auth_pw_forgot",  limit=5,   window_seconds=60)
_reset_limit      = rate_limiter("auth_pw_reset",   limit=10,  window_seconds=60)
# Account deletion is irreversible — be very conservative.
_delete_limit     = rate_limiter("auth_delete",     limit=5,   window_seconds=60)


def _token_pair(user: User, db: Session, *, family_id: uuid.UUID | None = None) -> TokenOut:
    """Issue an access + refresh token pair and record the refresh token's id.

    `family_id` continues an existing session lineage (rotation); omitting it
    starts a new one (fresh login). The row is what makes replay detectable —
    see app/models/refresh_token.py.
    """
    user_id = user.id
    jti = uuid.uuid4()
    refresh_token, expires_at = create_refresh_token(user_id, jti=str(jti))
    db.add(
        RefreshToken(
            id=jti,
            user_id=user_id,
            family_id=family_id or jti,
            expires_at=expires_at,
        )
    )
    db.commit()
    return TokenOut(
        access_token=create_access_token(user_id, user.token_version or 0),
        refresh_token=refresh_token,
    )


def _revoke_family(db: Session, family_id: uuid.UUID) -> None:
    """Kill every live token in one session lineage. Called on replay detection
    and on logout."""
    now = datetime.now(timezone.utc)
    db.query(RefreshToken).filter(
        RefreshToken.family_id == family_id,
        RefreshToken.revoked_at.is_(None),
    ).update({"revoked_at": now}, synchronize_session=False)
    db.commit()


_INVALID_REFRESH = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Invalid or expired refresh token",
    headers={"WWW-Authenticate": "Bearer"},
)

# A valid bcrypt hash of a random throwaway value, computed once at import. Login
# verifies against this when the email doesn't exist so the request does the same
# bcrypt work whether or not the account is real — closing the timing side channel
# that would otherwise let an attacker enumerate registered emails. It never
# matches any real password and is not a secret.
_DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))

# Registration failure message. Deliberately generic and identical for a
# duplicate email and for other rejected-registration cases, so a scripted
# caller can't read "this email exists" straight off the response body.
#
# This REDUCES obvious disclosure; it does not eliminate email enumeration. Any
# register endpoint that refuses a duplicate is still an oracle (via status code,
# timing, or simply the fact that registration failed). The real fix is an
# email-verification flow where both the new-account and existing-account paths
# return the same "check your inbox" response and no token — tracked as a
# post-launch item.
_REGISTER_REJECTED = "Unable to register with these details."


@router.post(
    "/register",
    response_model=TokenOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(_register_limit)],
)
def register(body: UserRegister, db: Session = Depends(get_db)):
    # body.email is already normalized (trimmed + lower-cased) by the schema, so
    # this pre-check and the unique constraint both compare the canonical form.
    if db.query(User).filter(User.email == body.email).first():
        # Spend the same bcrypt time as a real signup, so response time does
        # not reveal which emails already have an account.
        verify_password(body.password, _DUMMY_PASSWORD_HASH)
        raise HTTPException(status_code=400, detail=_REGISTER_REJECTED)
    user = User(
        email=body.email,
        hashed_password=hash_password(body.password),
        full_name=body.full_name,
        origin_country_code=body.origin_country_code,
        destination_country_code=body.destination_country_code,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # Two concurrent signups can both pass the pre-check above; the DB unique
        # constraint on users.email is the real guard. Convert the loser's
        # constraint violation into the same clean 400 instead of a 500.
        db.rollback()
        raise HTTPException(status_code=400, detail=_REGISTER_REJECTED)
    db.refresh(user)
    return _token_pair(user, db)


@router.post(
    "/login",
    response_model=TokenOut,
    dependencies=[Depends(_login_limit)],
)
def login(body: UserLogin, request: Request, db: Session = Depends(get_db)):
    # Per-account bucket on top of the per-IP limit: blunts distributed
    # credential stuffing against one account. Applied before the password check
    # and regardless of whether the account exists, so the 429 itself can't be
    # used to enumerate accounts. Window is short (15 min) to keep lockout-abuse
    # (attacker deliberately exhausting someone's bucket) an annoyance, not a
    # durable denial of access.
    # Two buckets. Per email+IP (tight) stops guessing from one place. Per email
    # (loose) still caps distributed stuffing against one account, but needs
    # ~100 failures an hour, so an attacker can no longer lock a victim out
    # with 10 wrong passwords.
    enforce_limit(f"rl:auth_login_email_ip:{body.email}:{client_ip(request)}", limit=10, window_seconds=900)
    enforce_limit(f"rl:auth_login_email:{body.email}", limit=100, window_seconds=3600)

    user = db.query(User).filter(User.email == body.email).first()
    # Always run exactly one password verification — against the real hash when
    # the account exists, otherwise a dummy hash — so a non-existent email and a
    # wrong password are indistinguishable in time (no user enumeration).
    hashed = user.hashed_password if user else _DUMMY_PASSWORD_HASH
    password_ok = verify_password(body.password, hashed)
    if not user or not password_ok:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return _token_pair(user, db)


@router.post(
    "/refresh",
    response_model=TokenOut,
    dependencies=[Depends(_refresh_limit)],
)
def refresh(body: RefreshRequest, db: Session = Depends(get_db)):
    """Exchange a valid refresh token for a fresh access + refresh token pair.

    Rotation is replay-safe: each refresh token is recorded by id, and using one
    marks it revoked. Presenting an already-rotated token is treated as theft —
    the entire family is revoked, so the attacker AND the legitimate device are
    logged out rather than the attacker keeping a live session. That is the
    intended trade: a forced re-login beats a silent account takeover.
    """
    claims = decode_refresh_claims(body.refresh_token)
    if claims is None:
        raise _INVALID_REFRESH
    user_id = parse_subject_uuid(claims.get("sub"))
    jti = parse_subject_uuid(claims.get("jti"))
    if user_id is None or jti is None:
        raise _INVALID_REFRESH

    record = db.query(RefreshToken).filter(RefreshToken.id == jti).first()
    if record is None or record.user_id != user_id:
        # Signed, unexpired, but unknown to us (e.g. issued before this table
        # existed, or the account was deleted) — refuse rather than trust it.
        raise _INVALID_REFRESH

    if record.revoked_at is not None:
        # Replay: this token was already rotated away or explicitly revoked.
        _revoke_family(db, record.family_id)
        raise _INVALID_REFRESH

    # Re-check the user still exists so a deleted account's outstanding refresh
    # token can no longer mint access tokens.
    # FOR UPDATE: a password reset bumps users.token_version and revokes every
    # refresh token. Locking the user row serializes this rotation with it, so a
    # reset can never land between the claim below and the new token's insert
    # (which would leave one refresh token alive after the reset).
    user = db.query(User).filter(User.id == user_id).with_for_update().first()
    if user is None:
        raise _INVALID_REFRESH

    # Claim the token with a CONDITIONAL update rather than a read-then-write.
    #
    # The check above and this revocation used to be separate statements, so two
    # requests carrying the same refresh token could both observe
    # `revoked_at IS NULL`, both write, and both be issued a valid pair — a
    # stolen token used at the same instant as the legitimate device produced
    # two live sessions and reuse detection never fired. Racing it defeated the
    # control that rotation exists to provide.
    #
    # `UPDATE ... WHERE id = :jti AND revoked_at IS NULL` makes the database
    # pick exactly one winner: the row count is 1 for the first writer and 0 for
    # every other, whatever the interleaving.
    claimed = (
        db.query(RefreshToken)
        .filter(RefreshToken.id == jti, RefreshToken.revoked_at.is_(None))
        .update({"revoked_at": datetime.now(timezone.utc)}, synchronize_session=False)
    )
    db.commit()
    if claimed == 0:
        # Someone else rotated this token first. Indistinguishable from replay,
        # and treated as replay on purpose: failing closed on a security control
        # is right, and a legitimate client already serialises its own refreshes.
        _revoke_family(db, record.family_id)
        raise _INVALID_REFRESH

    return _token_pair(user, db, family_id=record.family_id)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(body: RefreshRequest, db: Session = Depends(get_db)):
    """Revoke the session lineage this refresh token belongs to.

    Always 204, even for a token we can't resolve: logout must not become an
    oracle for whether a token is valid, and the client's local state is cleared
    either way.
    """
    claims = decode_refresh_claims(body.refresh_token)
    if claims is None:
        return None
    jti = parse_subject_uuid(claims.get("jti"))
    if jti is None:
        return None
    record = db.query(RefreshToken).filter(RefreshToken.id == jti).first()
    if record is not None:
        _revoke_family(db, record.family_id)
    return None


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserOut, dependencies=[Depends(_update_me_limit)])
def update_me(
    body: UserOnboarding,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # exclude_unset → apply only the fields the client actually sent. An omitted
    # field is left untouched; a field sent explicitly as null clears that value.
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(current_user, field, value)
    try:
        db.commit()
    except IntegrityError:
        # Only FK can fire here: a well-formed but unknown country code.
        db.rollback()
        raise HTTPException(status_code=422, detail="Unknown country code.")
    db.refresh(current_user)
    return current_user


# ── Password reset (emailed 8-digit code) ─────────────────────────────────────
#
# A code rather than a link: the app has no web page or deep link to land on,
# and typing digits into the app keeps the whole flow inside it. Eight digits
# (10^8) with RESET_MAX_ATTEMPTS guesses per code, at most 3 codes per email per
# hour and per-IP limits, puts a year of sustained guessing at about 0.1%.
RESET_CODE_DIGITS = 8
RESET_CODE_MINUTES = 15
RESET_MAX_ATTEMPTS = 5
_RESET_REJECTED = HTTPException(status_code=400, detail="That code is wrong or has expired. Request a new one.")


def _hash_code(code: str) -> str:
    # Keyed: an 8-digit code hashed without a key is reversible offline from a
    # leaked table or backup in milliseconds.
    return hmac.new(settings.SECRET_KEY.encode(), code.encode(), hashlib.sha256).hexdigest()


def _aware(dt: datetime) -> datetime:
    # SQLite (tests) returns naive datetimes; Postgres returns aware ones.
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@router.post(
    "/password/forgot",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(_forgot_limit)],
)
def password_forgot(body: PasswordForgotRequest, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Email a reset code if the account exists. The answer is the same 202
    either way, and the email is sent after the response, so neither the body
    nor the timing reveals whether an email is registered."""
    enforce_limit(f"rl:auth_pw_forgot_email:{body.email}", limit=3, window_seconds=3600)
    user = db.query(User).filter(User.email == body.email).first()
    if user:
        now = datetime.now(timezone.utc)
        # One live code per account: a new request kills any older one.
        db.query(PasswordReset).filter(
            PasswordReset.user_id == user.id, PasswordReset.used_at.is_(None)
        ).update({"used_at": now}, synchronize_session=False)
        code = f"{secrets.randbelow(10**RESET_CODE_DIGITS):0{RESET_CODE_DIGITS}d}"
        db.add(PasswordReset(user_id=user.id, code_hash=_hash_code(code), expires_at=now + timedelta(minutes=RESET_CODE_MINUTES)))
        db.commit()
        background.add_task(
            send_mail,
            user.email,
            "Your LandHere password reset code",
            f"Your code is {code}\n\nEnter it in the LandHere app within {RESET_CODE_MINUTES} minutes to choose a new password.\n"
            "If you did not ask for this, ignore this email: your password has not changed.",
        )
    return {"detail": "If that email has an account, a code is on its way."}


@router.post(
    "/password/reset",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(_reset_limit)],
)
def password_reset(body: PasswordResetRequest, db: Session = Depends(get_db)):
    """Set a new password with a valid code, then sign out every device."""
    # No per-email bucket here: it let anyone block a victim's reset with junk
    # codes. Guessing is already capped per code (5 attempts) and new codes per
    # email (3 an hour at /password/forgot), so at most ~15 guesses an hour.
    user = db.query(User).filter(User.email == body.email).first()
    record = None
    if user:
        record = (
            db.query(PasswordReset)
            .filter(PasswordReset.user_id == user.id, PasswordReset.used_at.is_(None))
            .order_by(PasswordReset.created_at.desc())
            .first()
        )
    now = datetime.now(timezone.utc)
    if record is None or _aware(record.expires_at) <= now:
        raise _RESET_REJECTED
    # Count the guess before checking it, in one conditional UPDATE, so parallel
    # requests cannot get more than RESET_MAX_ATTEMPTS guesses at one code.
    live = (PasswordReset.id == record.id, PasswordReset.used_at.is_(None))
    counted = db.query(PasswordReset).filter(*live, PasswordReset.attempts < RESET_MAX_ATTEMPTS).update(
        {"attempts": PasswordReset.attempts + 1}, synchronize_session=False
    )
    db.commit()
    if not counted:
        raise _RESET_REJECTED
    if not hmac.compare_digest(record.code_hash, _hash_code(body.code)):
        db.query(PasswordReset).filter(*live, PasswordReset.attempts >= RESET_MAX_ATTEMPTS).update(
            {"used_at": now}, synchronize_session=False
        )
        db.commit()
        raise _RESET_REJECTED
    # Spend the code exactly once, even if two correct requests race.
    if not db.query(PasswordReset).filter(*live).update({"used_at": now}, synchronize_session=False):
        db.rollback()
        raise _RESET_REJECTED
    user.hashed_password = hash_password(body.new_password)
    # Kills every access token issued before now (checked in app/core/deps.py).
    user.token_version = (user.token_version or 0) + 1
    # A reset usually means the password may be known to someone else: end
    # every session, on every device.
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None)
    ).update({"revoked_at": now}, synchronize_session=False)
    db.commit()
    return None
