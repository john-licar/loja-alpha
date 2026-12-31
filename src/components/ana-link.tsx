"use client";

export const ANA_EVENT = "alphastore:ana";

/** Abre o chat da Ana; com `text`, já envia a pergunta. */
export function openAna(text?: string) {
  window.dispatchEvent(new CustomEvent(ANA_EVENT, { detail: { text } }));
}

export function AnaButton({ text, className = "btn btn-outline", children }: { text?: string; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => openAna(text)}>
      {children}
    </button>
  );
}

export function AnaAvatar({ size = 40 }: { size?: number }) {
  return (
    <svg className="ana-avatar" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="#fdecec" />
      <path d="M11 25C11 13 16 8 24 8s13 5 13 17v11H11z" fill="#2b1a14" />
      <path d="M8 48c1-9 7-12 16-12s15 3 16 12z" fill="#e0000f" />
      <path d="M20 31h8v6a4 4 0 0 1-8 0z" fill="#c98a66" />
      <ellipse cx="24" cy="24.5" rx="8.6" ry="10" fill="#dda07b" />
      <path d="M15 23c0-8 4-11 9-11s9 3 9 11c-3-1-6-3-8-6-2 3-6 5-10 6z" fill="#2b1a14" />
      <circle cx="20.6" cy="25" r="1.2" fill="#161514" />
      <circle cx="27.4" cy="25" r="1.2" fill="#161514" />
      <path d="M20.8 29.2c1.8 1.9 4.6 1.9 6.4 0" fill="none" stroke="#8d2f22" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M14 25v-2a10 10 0 0 1 20 0v2" fill="none" stroke="#161514" strokeWidth="1.8" />
      <rect x="12.4" y="23" width="3.6" height="6.4" rx="1.8" fill="#161514" />
      <rect x="32" y="23" width="3.6" height="6.4" rx="1.8" fill="#161514" />
      <path d="M33.8 29c0 3-2.4 4.4-5.4 4.6" fill="none" stroke="#161514" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
