"use client";

import { useState } from "react";
import { ShareDrawer } from "@/app/components/ShareDrawer";
import styles from "./page.module.css";

export default function Success() {
  const [shareText, setShareText] = useState<string | null>(null);

  const handleShare = () => {
    const text = `Yay! I just joined BareIt! Dare to play? ${process.env.NEXT_PUBLIC_URL || ""}`;
    setShareText(text);
  };

  return (
    <div className={styles.container}>
      <button className={styles.closeButton} type="button">
        ✕
      </button>

      <div className={styles.content}>
        <div className={styles.successMessage}>
          <div className={styles.checkmark}>
            <div className={styles.checkmarkCircle}>
              <div className={styles.checkmarkStem}></div>
              <div className={styles.checkmarkKick}></div>
            </div>
          </div>

          <h1 className={styles.title}>Welcome to BareIt!</h1>

          <p className={styles.subtitle}>
            You&apos;re in! Get ready for the ultimate Truth or Dare experience on Base.
          </p>

          <button onClick={handleShare} className={styles.shareButton}>
            SHARE
          </button>
        </div>
      </div>

      <ShareDrawer 
        isOpen={!!shareText} 
        onClose={() => setShareText(null)} 
        shareText={shareText || ""} 
      />
    </div>
  );
}
