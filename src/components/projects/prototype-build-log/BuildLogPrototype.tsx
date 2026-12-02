"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import * as thread from "./VariantThread";
import * as branches from "./VariantBranches";
import * as journal from "./VariantJournal";
import styles from "./PrototypeSwitcher.module.css";

const variants = {
  A: { name: thread.name, View: thread.VariantThread },
  B: { name: branches.name, View: branches.VariantBranches },
  C: { name: journal.name, View: journal.VariantJournal },
};

type Key = keyof typeof variants;
const keys = Object.keys(variants) as Key[];

function isKey(value: string | null): value is Key {
  return value !== null && value in variants;
}

function Switcher() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requested = params.get("variant");
  const current: Key = isKey(requested) ? requested : "A";
  const { name, View } = variants[current];

  useEffect(() => {
    const go = (step: number) => {
      const next = keys[(keys.indexOf(current) + step + keys.length) % keys.length];
      router.replace(`${pathname}?variant=${next}`, { scroll: false });
    };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [current, pathname, router]);

  const href = (step: number) =>
    `${pathname}?variant=${keys[(keys.indexOf(current) + step + keys.length) % keys.length]}`;

  return (
    <>
      <View />
      <nav className={styles.bar} aria-label="Prototype variants">
        <button
          type="button"
          className={styles.arrow}
          aria-label="Previous variant"
          onClick={() => router.replace(href(-1), { scroll: false })}
        >
          ←
        </button>
        <span className={styles.name}>
          {current} ({name})
        </span>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Next variant"
          onClick={() => router.replace(href(1), { scroll: false })}
        >
          →
        </button>
      </nav>
    </>
  );
}

export function BuildLogPrototype() {
  if (process.env.NODE_ENV === "production") return null;
  return (
    <Suspense>
      <Switcher />
    </Suspense>
  );
}
