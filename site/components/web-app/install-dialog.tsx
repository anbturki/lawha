"use client";
import { useEffect, useRef } from "react";
import { Command } from "~/components/home/command";
import styles from "./web-app.module.css";

export function InstallDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!isOpen) dialog.current?.close();
    else if (!dialog.current?.open) dialog.current?.showModal();
  }, [isOpen]);

  return (
    <dialog ref={dialog} className={styles.install} aria-labelledby="install-title" onClose={() => isOpen && onClose()}>
      <h2 id="install-title">Make a video with Lawha</h2>
      <p>Videos need a reciter and a program that joins sound and pictures, so they are made on a computer. With Node.js 22 or newer, run:</p>
      <Command text="npx @aliturki/lawha" place="web-app" />
      <p>
        It is free. You also need ffmpeg and your own free keys for the recitations. <a href="/docs/get-started">How to start</a>
      </p>
      <button type="button" onClick={() => dialog.current?.close()}>
        Close
      </button>
    </dialog>
  );
}
