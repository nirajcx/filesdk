import { useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";

export default function Dialog({
  title,
  description,
  children,
  submitLabel,
  disabled,
  destructive = false,
  onSubmit,
  onDismiss,
}) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    if (destructive) cancel.current.focus();
    return () => element.close();
  }, [destructive]);

  function submit(event) {
    event.preventDefault();
    if (disabled) return;
    try {
      onSubmit();
    } catch (err) {
      setError(err.message);
      dialog.current.querySelector("input")?.focus();
      return;
    }
    onDismiss();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
      onCancel={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <form onSubmit={submit} onInput={() => setError("")}>
        <div className="row">
          <h2 id="dialog-title">{title}</h2>
          <button type="button" aria-label="Close dialog" onClick={onDismiss}>
            <X size={18} />
          </button>
        </div>
        <p id="dialog-description">{description}</p>
        {children}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" ref={cancel} onClick={onDismiss}>
            Cancel
          </button>
          <button className={destructive ? "primary danger" : "primary"} disabled={disabled}>
            {submitLabel}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
