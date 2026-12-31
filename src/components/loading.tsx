"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/*
 * Aviso de carregamento da loja inteira.
 * Só aparece quando algo demora de verdade (SHOW_AFTER). No painel não aparece: os botões já avisam.
 */
const SHOW_AFTER = 1500;
const MIN_VISIBLE = 600;
const GIVE_UP = 25_000;

type Ctx = { begin: (label?: string) => () => void; startNav: () => void; endNav: () => void };
const LoadingCtx = createContext<Ctx | null>(null);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<{ id: number; label: string }[]>([]);
  const admin = usePathname().startsWith("/admin");
  const nextId = useRef(1);
  const navEnd = useRef<(() => void) | null>(null);

  const begin = useCallback((label = "Carregando") => {
    const id = nextId.current++;
    setJobs((j) => [...j, { id, label }]);
    const end = () => {
      clearTimeout(t);
      setJobs((j) => j.filter((x) => x.id !== id));
    };
    const t = setTimeout(end, GIVE_UP);
    return end;
  }, []);

  const endNav = useCallback(() => {
    navEnd.current?.();
    navEnd.current = null;
  }, []);
  const startNav = useCallback(() => {
    endNav();
    navEnd.current = begin();
  }, [begin, endNav]);

  const ctx = useMemo(() => ({ begin, startNav, endNav }), [begin, startNav, endNav]);

  return (
    <LoadingCtx.Provider value={ctx}>
      {children}
      <Suspense>
        <NavWatcher />
      </Suspense>
      <Overlay active={jobs.length > 0 && !admin} label={jobs[jobs.length - 1]?.label} />
    </LoadingCtx.Provider>
  );
}

function useLoading() {
  const c = useContext(LoadingCtx);
  if (!c) throw new Error("useLoading fora do LoadingProvider");
  return c;
}

/** Mostra o aviso de carregamento enquanto `busy` for verdadeiro (envio de formulário, por exemplo). */
export function useBusy(busy: boolean, label?: string) {
  const { begin } = useLoading();
  useEffect(() => (busy ? begin(label) : undefined), [busy, label, begin]);
}

/** Navega por código avisando o carregamento, como um clique em link. */
export function useGo() {
  const router = useRouter();
  const { startNav } = useLoading();
  return useCallback(
    (href: string) => {
      const u = new URL(href, location.href);
      if (u.pathname + u.search !== location.pathname + location.search) startNav();
      router.push(href);
    },
    [router, startNav],
  );
}

/** Percebe cliques em links e buscas, e encerra o aviso quando a página nova chega. */
function NavWatcher() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const { startNav, endNav } = useLoading();
  const go = useGo();

  useEffect(() => endNav(), [path, search, endNav]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname + u.search === location.pathname + location.search) return;
      startNav();
    };
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      if (!f.matches("form.search")) return;
      e.preventDefault();
      const q = String(new FormData(f).get("q") ?? "").trim();
      (document.activeElement as HTMLElement | null)?.blur();
      go(q ? `/busca?q=${encodeURIComponent(q)}` : "/busca");
    };
    // Voltar do WhatsApp ou de outra página pelo cache do navegador
    const onShow = () => endNav();
    window.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("popstate", onShow);
    return () => {
      window.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("popstate", onShow);
    };
  }, [startNav, endNav, go]);

  return null;
}

function Overlay({ active, label = "Carregando" }: { active: boolean; label?: string }) {
  const [visible, setVisible] = useState(false);
  const [pct, setPct] = useState(0);
  const [text, setText] = useState(label);
  const shownAt = useRef(0);

  useEffect(() => {
    if (active) setText(label);
  }, [active, label]);

  useEffect(() => {
    if (active && !visible) {
      const t = setTimeout(() => {
        shownAt.current = Date.now();
        setPct(12);
        setVisible(true);
      }, SHOW_AFTER);
      return () => clearTimeout(t);
    }
    if (active && visible) {
      // O navegador não informa o progresso real: a barra avança cada vez mais devagar e só completa no fim.
      const t = setInterval(() => setPct((p) => p + (94 - p) * 0.09), 220);
      return () => clearInterval(t);
    }
    if (!active && visible) {
      const wait = Math.max(0, MIN_VISIBLE - (Date.now() - shownAt.current));
      const a = setTimeout(() => setPct(100), wait);
      const b = setTimeout(() => setVisible(false), wait + 260);
      return () => {
        clearTimeout(a);
        clearTimeout(b);
      };
    }
  }, [active, visible]);

  if (!visible) return null;
  return (
    <div className="load" role="status">
      <div className="load-box">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.jpg" alt="" width={96} height={96} />
        <div className="load-bar" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>
        <span className="sr-only">{text}</span>
      </div>
    </div>
  );
}
