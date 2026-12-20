"use client";

import { useActionState } from "react";
import { changePasswordAction, type FormState } from "./actions";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, {} satisfies FormState);

  return (
    <form action={action} className="stack-form">
      <label>Mật khẩu mới<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
      <label>Nhập lại mật khẩu<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
      <p className="form-note">Mật khẩu cần có ít nhất 12 ký tự.</p>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <button className="button button-primary button-full" disabled={pending}>
        {pending ? "Đang cập nhật..." : "Đổi mật khẩu"}
      </button>
    </form>
  );
}
