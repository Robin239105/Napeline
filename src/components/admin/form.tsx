"use client";

import Image from "next/image";
import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Check } from "lucide-react";
import { Dropdown, type DropdownProps } from "@/components/dropdown";
import { DatePicker, TimeSelect, type DatePickerProps } from "./date-time";
import type { FormAction, FormState } from "./form-state";

const FormContext = createContext<FormState>({});
export const useFormState = () => useContext(FormContext);

/**
 * Submits through onSubmit rather than leaving it to React's form action, because React clears
 * uncontrolled inputs after an action. This way whatever was typed stays put after an error.
 */
export function ActionForm({
  action,
  children,
  submit = "Save",
  className = "",
  clearOnSuccess = false,
}: {
  action: FormAction;
  children: ReactNode;
  submit?: string;
  className?: string;
  clearOnSuccess?: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [state, run, pending] = useActionState(action, {});
  const [edited, setEdited] = useState(false);

  useEffect(() => {
    if (state.fields) form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input')?.focus();
    if (state.ok && clearOnSuccess) form.current?.reset();
  }, [state, clearOnSuccess]);

  return (
    <form
      ref={form}
      action={run}
      noValidate
      className={className}
      onInput={() => setEdited(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setEdited(false);
        startTransition(() => run(data));
      }}
    >
      <FormContext value={state}>{children}</FormContext>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className="btn btn-red" disabled={pending}>
          {pending ? "One moment…" : submit}
        </button>
        <p role="status" className="flex items-center gap-1.5 font-medium">
          {!pending && !edited && state.ok && (
            <>
              <Check aria-hidden size={18} /> {state.ok}
            </>
          )}
        </p>
        <p role="alert" className="font-medium text-red">
          {!pending && state.error}
        </p>
      </div>
    </form>
  );
}

type Common = { label: string; name: string; hint?: ReactNode; className?: string };

/** Ids and error text shared by every labelled control. */
function useField(name: string, hint: ReactNode) {
  const id = useId();
  const error = useFormState().fields?.[name];
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return { error, props: { id, name, "aria-invalid": error ? true as const : undefined, "aria-describedby": described } };
}

function Shell({ id, label, hint, error, className = "", children }: { id: string; label: string; hint?: ReactNode; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-mute">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red">
          {error}
        </p>
      )}
    </div>
  );
}

export function Field({ label, name, hint, className, ...input }: Common & Omit<ComponentProps<"input">, "name" | "className">) {
  const { error, props } = useField(name, hint);
  return (
    <Shell id={props.id} {...{ label, hint, error, className }}>
      <input {...input} {...props} className="field" />
    </Shell>
  );
}

export function TextArea({ label, name, hint, className, ...input }: Common & Omit<ComponentProps<"textarea">, "name" | "className">) {
  const { error, props } = useField(name, hint);
  return (
    <Shell id={props.id} {...{ label, hint, error, className }}>
      <textarea rows={4} {...input} {...props} className="field" />
    </Shell>
  );
}

export function Select({ label, name, hint, className, ...input }: Common & Omit<DropdownProps, "name" | "className">) {
  const { error, props } = useField(name, hint);
  return (
    <Shell id={props.id} {...{ label, hint, error, className }}>
      <Dropdown {...input} {...props} />
    </Shell>
  );
}

export function DateField({ label, name, hint, className, ...input }: Common & Omit<DatePickerProps, "name" | "className">) {
  const { error, props } = useField(name, hint);
  return (
    <Shell id={props.id} {...{ label, hint, error, className }}>
      <DatePicker {...input} {...props} />
    </Shell>
  );
}

export function TimeField({ label, name, hint, className, ...input }: Common & Omit<ComponentProps<typeof TimeSelect>, "name" | "className">) {
  const { error, props } = useField(name, hint);
  return (
    <Shell id={props.id} {...{ label, hint, error, className }}>
      <TimeSelect {...input} {...props} />
    </Shell>
  );
}

export function Checkbox({ label, hint, className = "", ...input }: { label: ReactNode; hint?: string; className?: string } & Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <label className={`flex min-h-11 items-start gap-3 py-2 ${className}`}>
      <input type="checkbox" {...input} className="mt-0.5 size-5 shrink-0 accent-oxblood" />
      <span>
        {label}
        {hint && <span className="block text-sm text-mute">{hint}</span>}
      </span>
    </label>
  );
}

/** Uploads straight away and keeps only the resulting path in the form. */
export function ImageField({ label, name, altName, value, alt }: { label: string; name: string; altName: string; value: string; alt: string }) {
  const [path, setPath] = useState(value);
  const [status, setStatus] = useState<{ busy?: boolean; error?: string }>({});
  const { error, props } = useField(name, true);

  async function upload(file: File) {
    if (file.size > 8 * 1024 * 1024) return setStatus({ error: "That photo is over 8 MB. Please choose a smaller one." });
    setStatus({ busy: true });
    try {
      const response = await fetch("/admin/upload", { method: "POST", body: file, headers: { "Content-Type": "application/octet-stream" } });
      const result: { path?: string; error?: string } = await response.json();
      if (!result.path) throw new Error(result.error);
      setPath(result.path);
      setStatus({});
    } catch (reason) {
      setStatus({ error: (reason instanceof Error && reason.message) || "The upload didn't finish. Please try again." });
    }
  }

  return (
    <fieldset className="grid min-w-0 gap-4 sm:grid-cols-[10rem_1fr]">
      <legend className="sr-only">{label}</legend>
      <div className="relative aspect-4/5 w-40 overflow-hidden border border-line bg-porcelain">
        {path ? (
          <Image src={path} alt="" fill sizes="160px" className="object-cover" />
        ) : (
          <span className="grid h-full place-items-center text-sm text-mute">No photo yet</span>
        )}
      </div>
      <div className="min-w-0 space-y-4">
        <div>
          <label htmlFor={props.id} className="mb-1.5 block text-sm">
            {path ? "Replace photo" : "Choose a photo"}
          </label>
          <input
            id={props.id}
            aria-invalid={props["aria-invalid"]}
            aria-describedby={props["aria-describedby"]}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={status.busy}
            onChange={(event) => event.target.files?.[0] && upload(event.target.files[0])}
            className="field text-sm file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-ink"
          />
          <p id={`${props.id}-hint`} className="mt-1.5 text-sm text-mute">
            JPG, PNG, WebP or AVIF, up to 8 MB.
          </p>
          <p role="status" className="text-sm">
            {status.busy && "Uploading…"}
          </p>
          {(status.error || error) && (
            <p id={`${props.id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red">
              {status.error ?? error}
            </p>
          )}
        </div>
        <input type="hidden" name={name} value={path} />
        <Field label="Photo description" name={altName} defaultValue={alt} hint="Read aloud to people who can't see the photo. Say what it shows." />
        {path && (
          <button type="button" className="link min-h-11 text-sm" onClick={() => setPath("")}>
            Remove photo
          </button>
        )}
      </div>
    </fieldset>
  );
}

/** One-tap change with no inputs, such as approve or mark as read. */
export function ActionButton({ action, children, className = "btn btn-line min-h-11 px-4 py-2 text-sm", ...rest }: { action: FormAction; children: ReactNode; className?: string; "aria-label"?: string; disabled?: boolean }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="inline-block">
      <button {...rest} className={className} disabled={pending || rest.disabled}>
        {children}
      </button>
      {state.error && (
        <p role="alert" className="mt-1 text-sm font-medium text-red">
          {state.error}
        </p>
      )}
    </form>
  );
}

/** Asks first, in a native dialog, before anything that can't be undone. */
export function ConfirmButton({
  action,
  label,
  title,
  confirm,
  keep = "Go back",
  children,
  className = "btn btn-line min-h-11 px-4 py-2 text-sm",
}: {
  action: FormAction;
  label: string;
  title: string;
  confirm: string;
  keep?: string;
  children: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, run, pending] = useActionState(action, {});

  useEffect(() => {
    if (state.ok) dialog.current?.close();
  }, [state]);

  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[min(30rem,calc(100vw-2rem))] bg-white p-6 text-left text-base font-normal text-ink backdrop:bg-ink/60"
      >
        <h2 id={titleId} className="display text-2xl">
          {title}
        </h2>
        <div className="mt-3 space-y-3">{children}</div>
        <form action={run} className="mt-6 flex flex-wrap gap-3">
          <button className="btn btn-red" disabled={pending}>
            {pending ? "One moment…" : confirm}
          </button>
          <button type="button" className="btn btn-line" onClick={() => dialog.current?.close()}>
            {keep}
          </button>
        </form>
        <p role="alert" className="mt-3 font-medium text-red">
          {state.error}
        </p>
      </dialog>
    </>
  );
}
