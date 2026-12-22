import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from "react";

const TELAS = ["resumo", "fila", "nova", "fases", "custo"] as const;
export type Tela = (typeof TELAS)[number];
export type Rota = { tela: Tela } | { tela: "projeto"; id: string };

const PROJETO = "#/projeto/";
export const linkDoProjeto = (id: string) => PROJETO + id;

export function lerRota(hash: string): Rota {
  if (hash.startsWith(PROJETO)) return { tela: "projeto", id: hash.slice(PROJETO.length) };
  return { tela: TELAS.find((tela) => hash === `#/${tela}`) ?? "resumo" };
}

function assinar(avisar: () => void) {
  addEventListener("hashchange", avisar);
  return () => removeEventListener("hashchange", avisar);
}

export const useHash = () => useSyncExternalStore(assinar, () => location.hash);

/** Tela nova abre no topo. Quem volta de um projeto encontra a lista onde a deixou. */
export function useRolagem(hash: string, conteudo: RefObject<HTMLElement | null>) {
  const anterior = useRef(hash);
  const alturas = useRef(new Map<string, number>());

  useEffect(() => {
    const guardar = () => alturas.current.set(hash, scrollY);
    addEventListener("scroll", guardar, { passive: true });
    return () => removeEventListener("scroll", guardar);
  }, [hash]);

  useLayoutEffect(() => {
    if (anterior.current === hash) return;
    const voltou = anterior.current.startsWith(PROJETO) && !hash.startsWith(PROJETO);
    anterior.current = hash;
    scrollTo(0, voltou ? (alturas.current.get(hash) ?? 0) : 0);
    conteudo.current?.focus({ preventScroll: true });
  }, [hash, conteudo]);
}
