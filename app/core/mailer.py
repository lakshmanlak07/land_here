"""Outgoing email over SMTP (stdlib only).

Any provider works (Postmark, SES, Resend, Mailgun all offer SMTP). Configure
SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD / MAIL_FROM. With SMTP_HOST
empty, email is "not configured": in development the message is logged so the
flow can be tested locally; in production nothing is logged (it holds a code).
"""

import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("landhere.mail")


def mail_configured() -> bool:
    return bool(settings.SMTP_HOST and settings.MAIL_FROM)


def send_mail(to: str, subject: str, body: str) -> None:
    """Send one plain-text email. Never raises: called from background tasks,
    where an exception would only be logged anyway."""
    if not mail_configured():
        if settings.is_production:
            # Loud: a production reset email that silently never sends locks
            # users out of recovery. Set SMTP_HOST and MAIL_FROM.
            logger.error("Email not configured in production; message not sent: %s", subject)
        else:
            logger.warning("Email not configured; would send to %s: %s\n%s", to, subject, body)
        return
    msg = EmailMessage()
    msg["From"] = settings.MAIL_FROM
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as smtp:
            # Without an explicit context, smtplib does not verify the server certificate.
            smtp.starttls(context=ssl.create_default_context())
            if settings.SMTP_USER:
                smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.send_message(msg)
    except Exception:  # noqa: BLE001 - logged, not re-raised (see docstring)
        logger.exception("Sending email failed")
