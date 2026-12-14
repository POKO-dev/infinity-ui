import { useEffect, useState } from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { cn } from "../utils";

export type ConfirmOptions = {
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
};

export type PromptOptions = ConfirmOptions & {
  placeholder?: string;
  defaultValue?: string;
  inputLabel?: string;
  multiline?: boolean;
  required?: boolean;
};

type Request =
  | { kind: "confirm"; opts: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: "prompt"; opts: PromptOptions; resolve: (value: string | null) => void };

type Listener = (req: Request) => void;
const listeners = new Set<Listener>();

function enqueue(req: Request) {
  if (listeners.size === 0) {
    if (req.kind === "confirm") {
      req.resolve(window.confirm(req.opts.description ?? req.opts.title ?? "Confirm action?"));
    } else {
      req.resolve(
        window.prompt(req.opts.description ?? req.opts.title ?? "", req.opts.defaultValue ?? ""),
      );
    }
    return;
  }
  listeners.forEach((listener) => listener(req));
}

export function uiConfirm(input: string | ConfirmOptions = {}): Promise<boolean> {
  const opts = typeof input === "string" ? { description: input } : input;
  return new Promise((resolve) => enqueue({ kind: "confirm", opts, resolve }));
}

export function uiPrompt(
  input: string | PromptOptions = {},
  defaultValue?: string,
): Promise<string | null> {
  const opts = typeof input === "string" ? { description: input, defaultValue } : input;
  return new Promise((resolve) => enqueue({ kind: "prompt", opts, resolve }));
}

/** Mount once at app root to render `uiConfirm()` and `uiPrompt()` dialogs with Infinity UI surfaces. */
export function ConfirmProvider() {
  const [req, setReq] = useState<Request | null>(null);
  const [value, setValue] = useState("");

  useEffect(() => {
    const listener: Listener = (next) => {
      setReq(next);
      setValue(next.kind === "prompt" ? (next.opts.defaultValue ?? "") : "");
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  function close(result: boolean | string | null) {
    if (!req) return;
    if (req.kind === "confirm") req.resolve(result as boolean);
    else req.resolve(result as string | null);
    setReq(null);
  }

  const opts = req?.opts ?? {};
  const isPrompt = req?.kind === "prompt";
  const pOpts = (isPrompt ? opts : {}) as PromptOptions;
  const canSubmit = !isPrompt || !pOpts.required || value.trim().length > 0;

  return (
    <AlertDialogPrimitive.Root
      open={Boolean(req)}
      onOpenChange={(open) => {
        if (!open) close(isPrompt ? null : false);
      }}
    >
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
          <AlertDialogPrimitive.Content
            className={cn(
              "pointer-events-auto w-[min(92vw,26rem)]",
              "inf-surface-sheet inf-dialog-motion rounded-[24px] p-5 space-y-4 border border-[var(--inf-border-strong)]",
            )}
          >
          <div className="space-y-1.5">
            <AlertDialogPrimitive.Title className="text-base font-semibold tracking-tight text-foreground">
              {opts.title ?? (isPrompt ? "Enter value" : "Confirm action")}
            </AlertDialogPrimitive.Title>
            {opts.description ? (
              <AlertDialogPrimitive.Description className="whitespace-pre-line text-sm text-muted-foreground">
                {opts.description}
              </AlertDialogPrimitive.Description>
            ) : null}
          </div>

          {isPrompt ? (
            <div className="space-y-1.5">
              {pOpts.inputLabel ? (
                <label className="block text-xs font-medium text-muted-foreground">
                  {pOpts.inputLabel}
                </label>
              ) : null}
              {pOpts.multiline ? (
                <textarea
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={pOpts.placeholder}
                  rows={3}
                  autoFocus
                  className="w-full rounded-xl border border-[var(--inf-border-strong)] bg-background/40 px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
                />
              ) : (
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={pOpts.placeholder}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && canSubmit) {
                      e.preventDefault();
                      close(value);
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-[var(--inf-border-strong)] bg-background/40 px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
                />
              )}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <AlertDialogPrimitive.Cancel asChild>
              <button
                type="button"
                onClick={() => close(isPrompt ? null : false)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-foreground/10 px-4 text-xs font-semibold text-foreground hover:bg-foreground/15 inf-press inf-focus"
              >
                {opts.cancelText ?? "Cancel"}
              </button>
            </AlertDialogPrimitive.Cancel>
            <AlertDialogPrimitive.Action asChild>
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => close(isPrompt ? value : true)}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-xs font-semibold inf-press inf-focus disabled:opacity-45",
                  opts.destructive
                    ? "bg-destructive text-white hover:opacity-90"
                    : "bg-primary text-primary-foreground hover:opacity-90",
                )}
              >
                {opts.confirmText ?? (isPrompt ? "Continue" : "Confirm")}
              </button>
            </AlertDialogPrimitive.Action>
          </div>
          </AlertDialogPrimitive.Content>
        </div>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
