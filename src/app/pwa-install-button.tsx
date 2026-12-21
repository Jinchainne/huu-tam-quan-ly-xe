"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function subscribeToNothing() {
  return () => {};
}

function isIosDevice() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function subscribeToInstalled(callback: () => void) {
  window.addEventListener("appinstalled", callback);
  return () => window.removeEventListener("appinstalled", callback);
}

function isInStandaloneMode() {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const isIos = useSyncExternalStore(subscribeToNothing, isIosDevice, () => false);
  const isInstalled = useSyncExternalStore(
    subscribeToInstalled,
    isInStandaloneMode,
    () => false,
  );

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPrompt);
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
  }, []);

  async function handleInstall() {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    if (isIos) setShowIosHelp(true);
  }

  if (isInstalled || (!installPrompt && !isIos)) return null;

  return (
    <>
      <button
        className="install-app-button"
        onClick={handleInstall}
        type="button"
      >
        <span aria-hidden="true">↓</span>
        <span>Cài ứng dụng</span>
      </button>
      {showIosHelp ? (
        <div
          className="install-dialog-backdrop"
          onClick={() => setShowIosHelp(false)}
          role="presentation"
        >
          <section
            aria-labelledby="install-dialog-title"
            aria-modal="true"
            className="install-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button
              aria-label="Đóng hướng dẫn"
              className="install-dialog-close"
              onClick={() => setShowIosHelp(false)}
              type="button"
            >
              ×
            </button>
            <p className="section-eyebrow">CÀI TRÊN IPHONE / IPAD</p>
            <h2 id="install-dialog-title">Thêm Hữu Tâm vào màn hình chính</h2>
            <ol>
              <li>Chạm nút Chia sẻ ở thanh công cụ Safari.</li>
              <li>Chọn “Thêm vào màn hình chính”.</li>
              <li>Chạm “Thêm” để hoàn tất.</li>
            </ol>
          </section>
        </div>
      ) : null}
    </>
  );
}
