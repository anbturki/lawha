"use client";
import { useCopy, type CopyState } from "~/components/use-copy";
import { VISIT_EVENTS, track, type Place } from "~/lib/visits";
import styles from "./home.module.css";

const LABEL: Record<CopyState, string> = { idle: "Copy", copied: "Copied", failed: "Not copied" };

export function Command({ text, place }: { text: string; place: Place }) {
  const { state, copy } = useCopy(text);
  const onCopy = () => {
    track(VISIT_EVENTS.installCopied, place, {});
    void copy();
  };
  return (
    <div className={styles.command}>
      <code>{text}</code>
      <button type="button" onClick={onCopy}>
        <span aria-live="polite">{LABEL[state]}</span>
        <span className="sr-only"> {text}</span>
      </button>
    </div>
  );
}
