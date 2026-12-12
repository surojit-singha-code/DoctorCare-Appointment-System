import { useEffect, useRef, useState } from "react";

function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Enter reason...",
  busy = false,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    setReason("");
    onClose();
  };

  const handleConfirm = () => {
    const val = reason.trim();
    setReason("");
    onConfirm(val);
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) handleClose();
      }}
    >
      <h2 id="dialog-title">{title}</h2>
      <p>{text}</p>
      {requireReason && (
        <div className="field" style={{ marginTop: "1rem" }}>
          <label htmlFor="confirm-reason">{reasonLabel}</label>
          <textarea
            id="confirm-reason"
            rows={2}
            value={reason}
            placeholder={reasonPlaceholder}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      )}
      <div className="dialog-actions">
        <button type="button" className="btn btn-outline" onClick={handleClose} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${tone === "primary" ? "btn-primary" : "btn-danger"}`}
          onClick={handleConfirm}
          disabled={busy || (requireReason && !reason.trim())}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

export default ConfirmDialog;
