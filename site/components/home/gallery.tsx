"use client";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { readPicture, withPicture } from "~/lib/view-params";
import { VISIT_EVENTS, track } from "~/lib/visits";
import styles from "./home.module.css";
import { PICTURES, type Picture } from "./pictures";

export function PictureWall({ onOpen }: { onOpen?: (picture: Picture) => void }) {
  return (
    <ul className={styles.gallery}>
      {PICTURES.map((picture) => (
        <li key={picture.id} style={{ aspectRatio: `${picture.image.width} / ${picture.image.height}` }}>
          <button type="button" onClick={() => onOpen?.(picture)}>
            <Image src={picture.image} alt={picture.alt} sizes="200px" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Gallery() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = PICTURES.find((picture) => picture.id === readPicture(params));

  useEffect(() => {
    if (shown === undefined) dialog.current?.close();
    else if (!dialog.current?.open) dialog.current?.showModal();
  }, [shown]);

  const open = (picture: Picture) => {
    track(VISIT_EVENTS.pictureOpened, "outputs", { picture: picture.id });
    router.push(withPicture(pathname, params, picture.id), { scroll: false });
  };
  const close = () => {
    if (shown !== undefined) router.replace(withPicture(pathname, params, null), { scroll: false });
  };

  return (
    <>
      <PictureWall onOpen={open} />
      <dialog ref={dialog} className={styles.viewer} onClose={close} onClick={() => dialog.current?.close()} aria-label="Picture">
        {shown === undefined ? null : <Image src={shown.image} alt={shown.alt} />}
        <button type="button">Close</button>
      </dialog>
    </>
  );
}
