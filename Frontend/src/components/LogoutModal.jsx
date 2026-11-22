import { useEffect, useState } from "react";
import { LogOut, X } from "lucide-react";

function LogoutModal({ open, onCancel, onConfirm }) {
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape" && !processing) onCancel();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, processing, onCancel]);

  if (!open) return null;

  async function handleConfirm() {
    if (processing) return;
    setProcessing(true);
    try {
      await onConfirm();
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div
      className="logout-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center px-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        aria-describedby="logout-modal-description"
        className="logout-modal w-full max-w-md rounded-2xl border border-gray-700/80 bg-[#151D30] p-6 shadow-[0_24px_80px_rgba(0,0,0,.55)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-400/15 bg-red-500/10 text-red-400">
            <LogOut className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close logout confirmation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 id="logout-modal-title" className="mt-5 text-xl font-bold text-white">
          Are you sure?
        </h2>
        <p id="logout-modal-description" className="mt-2 text-sm leading-6 text-gray-400">
          Are you sure you want to log out of your CollabHub account?
        </p>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="rounded-xl border border-gray-700 px-5 py-3 text-sm font-semibold text-gray-300 hover:border-gray-600 hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={processing}
            className="flex min-w-36 items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-500/10 hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {processing ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Logging out...
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" />
                Confirm Logout
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogoutModal;
