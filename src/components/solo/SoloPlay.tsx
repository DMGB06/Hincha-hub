"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GAME_QUESTIONS, type AnswerInput } from "@/components/solo/games";
import { SoloIntro } from "@/components/solo/SoloIntro";
import { Skeleton, SkeletonRegion } from "@/components/ui/Skeleton";
import type { Difficulty } from "@/domain/solo/difficulty";
import { api } from "@/lib/client-api";

type PlayItem = { id: string };

type StartPayload = {
  sessionId: string;
  gameSlug: string;
  endsAt: string;
  items: PlayItem[];
};

type SoloPlayProps = {
  mode: "practice" | "daily";
  gameSlug?: string;
};

export function SoloPlay({ mode, gameSlug }: SoloPlayProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // En daily el juego del día se conoce recién al consultar la API.
  const [dailySlug, setDailySlug] = useState<string | null>(null);
  const [session, setSession] = useState<StartPayload | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerInput[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const answersRef = useRef<AnswerInput[]>([]);
  /** Último índice ya empujado por pushAnswer: bloquea el doble-tap sin
   * esperar al re-render (algunos GameQuestion no usan useCommitAnswer y
   * llaman onAnswer directo desde onClick). */
  const answeredIndexRef = useRef(-1);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const start = useCallback(async (difficulty: Difficulty = "medio") => {
    try {
      setLoading(true);
      setError(null);
      const data =
        mode === "daily"
          ? await api<StartPayload>("/api/solo/daily/start", { method: "POST" })
          : await api<StartPayload>("/api/solo/practice/start", {
              method: "POST",
              body: JSON.stringify({ gameSlug, difficulty }),
            });
      setSession(data);
      setIndex(0);
      setAnswers([]);
      answeredIndexRef.current = -1;
      submittingRef.current = false;
      setSubmitting(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar");
    } finally {
      setLoading(false);
    }
  }, [mode, gameSlug]);

  // Solo averigua qué juego toca hoy para mostrar la intro (no arranca la partida).
  useEffect(() => {
    if (mode !== "daily") return;
    let cancelled = false;
    api<{ gameSlug: string }>("/api/solo/daily")
      .then((d) => {
        if (!cancelled) setDailySlug(d.gameSlug);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "No se pudo cargar el daily");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mode]);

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
    async (finalAnswers: AnswerInput[]) => {
      if (!session || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const result = await api<{
          score: number;
          durationMs: number;
          breakdown: { correct: number; total: number };
          showSaveCta: boolean;
          profileActive: boolean;
          profileAlias: string | null;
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

  function pushAnswer(answer: AnswerInput) {
    if (!session) return;
    // Un doble-tap en el mismo ítem (dos onAnswer sincrónicos antes del
    // re-render que remonta el próximo Question por key) no debe avanzar
    // el índice dos veces: la segunda llamada se ignora silenciosamente.
    if (answeredIndexRef.current === index) return;
    answeredIndexRef.current = index;
    const nextAnswers = [
      ...answers.filter((a) => a.itemId !== answer.itemId),
      answer,
    ];
    setAnswers(nextAnswers);
    if (index + 1 >= session.items.length) {
      void submit(nextAnswers);
    } else {
      setIndex((i) => i + 1);
    }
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

  // Intro con explicación y ejemplo; el timer arranca al tocar ¡Jugar!.
  if (!session) {
    const introSlug = mode === "daily" ? dailySlug : gameSlug;
    if (!introSlug) {
      return (
        <SkeletonRegion
          label="Preparando partida…"
          className="hh-animate-in mx-auto w-full space-y-5"
        >
          <div className="overflow-hidden rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <Skeleton className="h-36 w-full md:h-full md:min-h-[320px]" />
            <div className="space-y-3 border-t border-[var(--hh-line)] p-5 md:border-l md:border-t-0 md:p-6">
              <Skeleton className="h-6 w-2/3 rounded-full" />
              <Skeleton className="h-4 w-1/2 rounded-full" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
        </SkeletonRegion>
      );
    }
    return (
      <SoloIntro
        slug={introSlug}
        mode={mode}
        starting={loading}
        onStart={(difficulty) => void start(difficulty)}
      />
    );
  }

  const item = session.items[index];
  const secs = Math.ceil(remainingMs / 1000);
  const Question = GAME_QUESTIONS[session.gameSlug];

  return (
    <div className="mx-auto w-full space-y-6 md:max-w-lg">
      <div className="flex items-center justify-between text-sm text-[var(--hh-muted)]">
        <span className="hh-font-mono text-lg text-[var(--hh-warm)]">
          {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
        </span>
        <span>
          {index + 1}/{session.items.length}
        </span>
      </div>

      {error ? <p className="text-sm text-[var(--hh-danger)]">{error}</p> : null}

      {Question && item ? (
        // key=item.id remonta el componente por ítem: su estado interno
        // (texto, slider, pistas, fase de memorización) arranca de cero.
        <Question
          key={item.id}
          item={item}
          submitting={submitting}
          onAnswer={pushAnswer}
        />
      ) : null}

      {submitting ? (
        <p
          role="status"
          aria-busy="true"
          className="flex items-center gap-2 text-sm text-[var(--hh-muted)]"
        >
          <Skeleton className="h-3 w-3 rounded-full" />
          Calculando score…
        </p>
      ) : null}
    </div>
  );
}
