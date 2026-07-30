"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client-api";

type TriviaItem = { id: string; prompt: string; choices: string[] };
type EitherItem = {
  id: string;
  prompt: string;
  optionA: string;
  optionB: string;
};
type ClubDnaItem = {
  id: string;
  names: string[];
  puzzleType: "who_out" | "what_links";
};

type PlayItem = TriviaItem | EitherItem | ClubDnaItem;

type StartPayload = {
  sessionId: string;
  gameSlug: string;
  endsAt: string;
  items: PlayItem[];
};

type Answer = {
  itemId: string;
  choiceIndex?: number;
  choice?: "A" | "B";
  answerText?: string;
};

type SoloPlayProps = {
  mode: "practice" | "daily";
  gameSlug?: string;
};

function isTriviaItem(item: PlayItem): item is TriviaItem {
  return "choices" in item;
}
function isEitherItem(item: PlayItem): item is EitherItem {
  return "optionA" in item;
}
function isClubDnaItem(item: PlayItem): item is ClubDnaItem {
  return "names" in item && "puzzleType" in item;
}

export function SoloPlay({ mode, gameSlug }: SoloPlayProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<StartPayload | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [clubDraft, setClubDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const answersRef = useRef<Answer[]>([]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const start = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data =
        mode === "daily"
          ? await api<StartPayload>("/api/solo/daily/start", { method: "POST" })
          : await api<StartPayload>("/api/solo/practice/start", {
              method: "POST",
              body: JSON.stringify({ gameSlug }),
            });
      setSession(data);
      setIndex(0);
      setAnswers([]);
      setClubDraft("");
      submittingRef.current = false;
      setSubmitting(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar");
    } finally {
      setLoading(false);
    }
  }, [mode, gameSlug]);

  useEffect(() => {
    void start();
  }, [start]);

  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [session]);

  const remainingMs = useMemo(() => {
    if (!session) return 0;
    return Math.max(0, new Date(session.endsAt).getTime() - now);
  }, [session, now]);

  const submit = useCallback(
    async (finalAnswers: Answer[]) => {
      if (!session || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const result = await api<{
          score: number;
          durationMs: number;
          breakdown: { correct: number; total: number };
          showSaveCta: boolean;
          mode: string;
          gameSlug: string;
          bestScoreToday: number | null;
        }>("/api/solo/submit", {
          method: "POST",
          body: JSON.stringify({
            sessionId: session.sessionId,
            answers: finalAnswers,
          }),
        });
        sessionStorage.setItem("hh_solo_result", JSON.stringify(result));
        router.push("/solo/result");
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo enviar");
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [session, router],
  );

  useEffect(() => {
    if (!session || remainingMs > 0 || submittingRef.current) return;
    void submit(answersRef.current);
  }, [remainingMs, session, submit]);

  function pickTrivia(choiceIndex: number) {
    if (!session) return;
    const item = session.items[index] as TriviaItem;
    const nextAnswers = [
      ...answers.filter((a) => a.itemId !== item.id),
      { itemId: item.id, choiceIndex },
    ];
    setAnswers(nextAnswers);
    if (index + 1 >= session.items.length) {
      void submit(nextAnswers);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function pickEither(choice: "A" | "B") {
    if (!session) return;
    const item = session.items[index] as EitherItem;
    const nextAnswers = [
      ...answers.filter((a) => a.itemId !== item.id),
      { itemId: item.id, choice },
    ];
    setAnswers(nextAnswers);
    if (index + 1 >= session.items.length) {
      void submit(nextAnswers);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function submitClubDna() {
    if (!session) return;
    const item = session.items[index] as ClubDnaItem;
    const nextAnswers = [
      ...answers.filter((a) => a.itemId !== item.id),
      { itemId: item.id, answerText: clubDraft },
    ];
    setAnswers(nextAnswers);
    void submit(nextAnswers);
  }

  if (loading) {
    return <p className="text-[var(--hh-muted)]">Preparando partida…</p>;
  }

  if (error && !session) {
    return (
      <div className="space-y-4">
        <p className="text-[var(--hh-danger)]">{error}</p>
        <button type="button" className="hh-btn-secondary" onClick={() => void start()}>
          Reintentar
        </button>
      </div>
    );
  }

  if (!session) return null;

  const item = session.items[index];
  const secs = Math.ceil(remainingMs / 1000);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-sm text-[var(--hh-muted)]">
        <span className="hh-font-mono text-lg text-[var(--hh-warm)]">
          {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
        </span>
        <span>
          {index + 1}/{session.items.length}
        </span>
      </div>

      {error ? <p className="text-sm text-[var(--hh-danger)]">{error}</p> : null}

      {isClubDnaItem(item) ? (
        <>
          <h2 className="text-xl font-semibold text-[var(--hh-text)]">
            {item.puzzleType === "who_out" ? "¿Quién sobra?" : "¿Qué los une?"}
          </h2>
          <ul className="space-y-2">
            {item.names.map((n) => (
              <li key={n} className="rounded-xl bg-[var(--hh-surface)] px-4 py-3">
                {n}
              </li>
            ))}
          </ul>
          <input
            className="w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3"
            value={clubDraft}
            onChange={(e) => setClubDraft(e.target.value)}
            placeholder="Escribí tu respuesta"
          />
          <button
            type="button"
            className="hh-btn-primary w-full"
            disabled={submitting || !clubDraft.trim()}
            onClick={submitClubDna}
          >
            Enviar
          </button>
        </>
      ) : (
        <>
          <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
            {"prompt" in item ? item.prompt : ""}
          </h2>
          <div className="flex flex-col gap-3">
            {isTriviaItem(item)
              ? item.choices.map((choice, i) => (
                  <button
                    key={`${item.id}-${i}`}
                    type="button"
                    className="hh-btn-secondary"
                    disabled={submitting}
                    onClick={() => pickTrivia(i)}
                  >
                    {choice}
                  </button>
                ))
              : isEitherItem(item) ? (
                  <>
                    <button
                      type="button"
                      className="hh-btn-secondary"
                      disabled={submitting}
                      onClick={() => pickEither("A")}
                    >
                      {item.optionA}
                    </button>
                    <button
                      type="button"
                      className="hh-btn-secondary"
                      disabled={submitting}
                      onClick={() => pickEither("B")}
                    >
                      {item.optionB}
                    </button>
                  </>
                ) : null}
          </div>
        </>
      )}

      {submitting ? (
        <p className="text-sm text-[var(--hh-muted)]">Calculando score…</p>
      ) : null}
    </div>
  );
}
