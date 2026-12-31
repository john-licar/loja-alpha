"use client";

import { useActionState } from "react";
import { CircleAlert } from "lucide-react";
import { login, type FormState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="panel">
      <div className="panel-head">
        <h1>Área do lojista</h1>
      </div>
      <div className="panel-body form">
        <label className="field">
          <span>Senha</span>
          <input type="password" name="password" autoComplete="current-password" autoFocus required />
        </label>
        {state.error && (
          <div className="alert alert-error" role="alert">
            <CircleAlert aria-hidden="true" /> {state.error}
          </div>
        )}
        <button className="btn btn-primary btn-block" disabled={pending}>
          {pending ? "Entrando..." : "Entrar"}
        </button>
      </div>
    </form>
  );
}
