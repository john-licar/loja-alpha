import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar no painel", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="login">
      <div>
        <div className="login-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" />
          <span className="brand-name">
            Alpha<b>Store</b>
          </span>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
