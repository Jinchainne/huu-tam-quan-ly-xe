"use client";

import { useActionState } from "react";
import { signInAction, type FormState } from "./actions";

const initialState: FormState = {};

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(signInAction, initialState);

  return (
    <form action={action} className="stack-form">
      <label>
        Mật khẩu quản trị
        <input
          autoComplete="current-password"
          name="password"
          required
          type="password"
          maxLength={256}
          placeholder="Nhập mật khẩu"
        />
      </label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <button className="button button-primary button-full" disabled={pending}>
        {pending ? "Đang xác thực..." : "Vào khu quản trị"}
      </button>
    </form>
  );
}
