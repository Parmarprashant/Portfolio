import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import useDialog from '../hooks/useDialog';

function DialogPanel({ onClose, labelledBy, children, maxWidth }) {
  const panelRef = useDialog(onClose);

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`modal-panel relative max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-[24px] border border-line bg-paper text-ink shadow-[0_40px_90px_-30px_rgba(0,0,0,0.65)]`}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          aria-label="Close dialog"
          className="absolute right-4 top-4 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
        >
          <X size={18} aria-hidden="true" />
        </button>

        {children}
      </div>
    </div>
  );
}

export default function Modal({
  open,
  onClose,
  labelledBy,
  children,
  maxWidth = 'max-w-3xl',
}) {
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <DialogPanel onClose={onClose} labelledBy={labelledBy} maxWidth={maxWidth}>
      {children}
    </DialogPanel>,
    document.body
  );
}
