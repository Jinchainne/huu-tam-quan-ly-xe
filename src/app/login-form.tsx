"use client";

import { useActionState } from "react";
import { signInAction, type FormState } from "./actions";

const initialState: FormState = {};

export function LoginForm({ expectedRole }: { expectedRole?: "manager" | "driver" }) {
  const [state, action, pending] = useActionState(signInAction, initialState);

  return (
    <form action={action} className="stack-form">
      <input type="hidden" name="expected_role" value={expectedRole ?? ""} />
      <label>
        Tên đăng nhập
        <input
          autoComplete="username"
          name="username"
          required
          minLength={3}
          maxLength={40}
          placeholder="Ví dụ: quanly"
        />
      </label>
      <label>
        Mật khẩu
        <input
          autoComplete="current-password"
          name="password"
          required
          type="password"
          maxLength={128}
          placeholder="Nhập mật khẩu"
        />
      </label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <button className="button button-primary button-full" disabled={pending}>
        {pending ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
    </form>
  );
}
