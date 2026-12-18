"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Sparkles, Loader2, XCircle } from "lucide-react";
import { motion } from "framer-motion";

export type ResultReviewItem = {
  question_index: number;
  question_text: string;
  options: string[];
  selected_option_index?: number | null;
  selected_option_indices?: number[];
  is_correct: boolean | null;
};

function optionLabel(index: number): string {
  return String.fromCharCode(65 + index);
}

function formatMarks(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/0$/, "");
}

function ResultsView(props: {
  result: {
    correct: number;
    total: number;
    accuracy_pct: number;
    correct_marks?: number;
    total_marks?: number;
    ai_analysis?: string;
    topic_title: string;
  };
  videoUploadState?: "pending" | "uploading" | "done" | "failed";
  onGoDashboard: () => void;
  reviewItems?: ResultReviewItem[];
  isArchivedReview?: boolean;
  hideVideoStatus?: boolean;
}) {
  const {
    correct = 0,
    total = 0,
    accuracy_pct = 0,
    correct_marks,
    total_marks,
    ai_analysis,
    topic_title,
  } = props.result;
  const [reviewOpen, setReviewOpen] = useState(false);
  const videoUploadState = props.videoUploadState ?? "done";
  const hideVideoStatus = props.hideVideoStatus === true || props.isArchivedReview === true;
  const reviewItems = props.reviewItems ?? [];
  const answersMissing =
    reviewItems.length > 0 && reviewItems.every(
      (item) => item.selected_option_index == null
        && (!item.selected_option_indices || item.selected_option_indices.length === 0)
    );
  const pct = accuracy_pct;
  const accent = pct >= 75
    ? "text-emerald-600"
    : pct >= 50
      ? "text-amber-600"
      : "text-red-500";

  return (
    <div className="space-y-8 py-6 max-w-xl mx-auto">
      {/* ── Header ── */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-extrabold text-foreground">{topic_title}</h1>
        <p className="text-muted-foreground text-sm font-medium">Test results</p>
      </div>

      {/* ── Score card ── */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-white p-8 text-center shadow-lg shadow-indigo-500/30 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-24 h-24 bg-white rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl opacity-10 pointer-events-none" />
        <p className="text-indigo-200 uppercase tracking-[0.2em] text-[10px] font-bold mb-2">Your Score</p>
        {correct_marks != null && total_marks != null && (
          <p className={`text-5xl font-extrabold ${accent}`}>
            {formatMarks(correct_marks)} / {formatMarks(total_marks)} points
          </p>
        )}
        {correct_marks == null || total_marks == null ? (
          <p className={`text-6xl font-extrabold ${accent}`}>{correct} / {total}</p>
        ) : null}
        <p className="text-indigo-200 text-sm mt-1.5">{pct}% accuracy</p>
      </motion.div>

      {/* ── analysis ── */}
      {ai_analysis && (
        <div className="rounded-xl bg-indigo-50 dark:bg-slate-900/50 border-2 border-border p-5 space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-primary" />
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Insights</p>
          </div>
          <p className="text-sm text-indigo-900 dark:text-slate-200 leading-relaxed whitespace-pre-line font-medium">{ai_analysis}</p>
        </div>
      )}

      {/* ── Video upload status ── */}
      {!hideVideoStatus && videoUploadState === "uploading" && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/80 dark:bg-indigo-950/30 p-4 flex items-center gap-3 text-sm text-indigo-900 dark:text-indigo-200">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <p className="font-medium">Saving proctoring video… Please keep this page open.</p>
        </div>
      )}
      {!hideVideoStatus && videoUploadState === "done" && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/20 p-4 text-sm text-emerald-800 dark:text-emerald-300 font-medium">
          Proctoring video saved successfully.
        </div>
      )}
      {!hideVideoStatus && videoUploadState === "failed" && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/20 p-4 text-sm text-amber-900 dark:text-amber-200">
          Proctoring video could not be saved. Your score is already recorded.
        </div>
      )}

      {reviewItems.length > 0 && (
        <Button type="button" variant="outline" className="w-full" onClick={() => setReviewOpen((open) => !open)}>
          {reviewOpen ? "Hide review" : "Review answered questions"}
        </Button>
      )}

      {reviewOpen && reviewItems.length > 0 && (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Question review</p>
            <p className="text-sm text-muted-foreground mt-1">
              {answersMissing
                ? "The question paper and score are kept. Individual selected answers were not available for this archived attempt."
                : "Your selected answers are marked green when correct and red when incorrect."}
            </p>
          </div>
          {reviewItems.map((item) => {
            const mark =
              item.is_correct === true ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : item.is_correct === false ? (
                <XCircle className="w-4 h-4 text-red-500 shrink-0" />
              ) : null;
            return (
              <div
                key={`${item.question_index}-${item.question_text.slice(0, 24)}`}
                className="rounded-xl border border-border bg-card p-4 space-y-2"
              >
                <div className="flex items-start gap-2">
                  {mark}
                  <p className="text-sm font-semibold text-foreground">
                    {item.question_index + 1}. {item.question_text}
                  </p>
                </div>
                <ul className="space-y-1.5 pl-6">
                  {item.options.map((option, idx) => {
                    const isSelected = item.selected_option_indices
                      ? item.selected_option_indices.includes(idx)
                      : item.selected_option_index === idx;
                    const cls = isSelected && item.is_correct === true
                      ? "text-emerald-700 dark:text-emerald-300 font-medium"
                      : isSelected && item.is_correct === false
                        ? "text-red-600 dark:text-red-400 font-medium"
                        : "text-muted-foreground";
                    return (
                      <li key={idx} className={`text-sm ${cls}`}>
                        {optionLabel(idx)}) {option}
                        {isSelected
                          ? item.is_correct === true
                            ? " · your answer (correct)"
                            : item.is_correct === false
                              ? " · your answer (incorrect)"
                              : " · your answer"
                          : ""}
                      </li>
                    );
                  })}
                </ul>
                {item.selected_option_index == null
                  && (!item.selected_option_indices || item.selected_option_indices.length === 0) && (
                  <p className="text-xs text-muted-foreground pl-6">Not answered / selection not stored</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Actions ── */}
      <div className="space-y-3">
        <p className="text-center text-xs text-muted-foreground">
          Need to retake this assessment? Contact your administrator to reset it for you.
        </p>
        <Button
          variant="outline"
          className="w-full rounded-xl border-border text-indigo-700 dark:text-violet-450 hover:bg-secondary font-semibold"
          onClick={props.onGoDashboard}
          disabled={videoUploadState === "uploading"}
        >
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}

export { ResultsView };
