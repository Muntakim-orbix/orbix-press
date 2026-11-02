"use client";
import { Modal, text } from "@/components/erp/ui";

const roles = [
  ["client", "Client · designs and orders their own prints"],
  ["designer", "Designer · studio and artwork approval"],
  ["production", "Production · press, stock and equipment"],
  ["accounts", "Accounts · invoices, expenses, payroll approval"],
  ["hr", "HR · employees, leave and payroll"],
  ["admin", "Administrator · everything"],
] as const;

/** Adds a team member or client; they appear in the "View as" menu straight away. */
export function InviteDialog({ busy, act, onClose, notify }: {
  busy: boolean;
  act: (payload: object) => Promise<unknown>;
  onClose: () => void;
  notify: (message: string) => void;
}) {
  return (
    <Modal eyebrow="TEAM" title="Add someone." onClose={onClose} onSubmit={async (f) => {
      const name = text(f, "name");
      if (await act({ action: "user.create", name, email: text(f, "email"), role: text(f, "role") })) {
        notify(`${name} added. Choose them under “View as” to see their workspace.`);
        onClose();
      }
    }}>
      <label>Full name<input name="name" required maxLength={100} data-autofocus /></label>
      <label>Email<input name="email" type="email" required maxLength={150} /></label>
      <label>Role
        <select name="role" defaultValue="designer">{roles.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
      </label>
      <p className="muted small-text">The role decides which screens and actions this person can use.</p>
      <button className="primary wide" disabled={busy}>Add person</button>
    </Modal>
  );
}
