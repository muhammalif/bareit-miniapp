"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSocialShare } from "@/app/hooks/useSocialShare";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  shareText: string;
}

/**
 * ShareDrawer - Mobile-first sharing component
 *
 * Phase 3 Migration: Replaces sdk.actions.composeCast()
 *
 * Mobile (canNativeShare=true):
 *   - Primary CTA: "Share Your Proof" button using navigator.share()
 *   - Opens native OS share sheet (works reliably in WebView)
 *   - Secondary: Platform-specific buttons (X, Warpcast, Copy)
 *
 * Desktop (canNativeShare=false):
 *   - Primary CTAs: Platform buttons (X, Warpcast)
 *   - Copy as fallback
 */
export function ShareDrawer({ isOpen, onClose, shareText }: Props) {
  const { shareToPlatform, canNativeShare } = useSocialShare();

  // Prevent scrolling when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  const handleNativeShare = async () => {
    await shareToPlatform("native", shareText);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-50 flex justify-center"
            style={{ pointerEvents: 'none' }}
          >
            <div
              className="bg-black border border-white/10 rounded-t-3xl p-6 w-full max-w-[480px] shadow-2xl"
              style={{ pointerEvents: 'auto' }}
            >
              <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-6" />

              <h3 className="text-xl font-bold text-white mb-2 text-center">
                {canNativeShare ? "Challenge Complete!" : "Share the Fun!"}
              </h3>
              <p className="text-white/60 text-sm mb-6 text-center">
                {canNativeShare
                  ? "Share your proof with the world"
                  : "Let others know what you just did on BareIt."}
              </p>

              <div className="flex flex-col gap-3">
                {/* Mobile Primary CTA: Native Share */}
                {canNativeShare && (
                  <button
                    onClick={handleNativeShare}
                    className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-bold py-4 px-4 rounded-xl transition-all shadow-lg"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    Share Your Proof
                  </button>
                )}

                {/* Platform buttons - shown on all devices */}
                {/* On mobile: secondary; on desktop: primary */}
                <div className={`grid gap-3 ${canNativeShare ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <button
                    onClick={() => {
                      shareToPlatform("x", shareText);
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-[#1DA1F2] hover:bg-[#1a91da] text-white font-semibold py-3.5 px-4 rounded-xl transition-colors"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 22.95H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.008 3.82H5.078z" />
                    </svg>
                    {canNativeShare ? "X" : "Share to X"}
                  </button>

                  <button
                    onClick={() => {
                      shareToPlatform("warpcast", shareText);
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-[#8A63D2] hover:bg-[#7952c1] text-white font-semibold py-3.5 px-4 rounded-xl transition-colors"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M23.2 5.4c-.8-.2-1.7-.1-2.4.2L12 9.4 3.2 5.6c-.7-.3-1.6-.4-2.4-.2-.8.2-1.4.8-1.7 1.6L2.3 14c-.6 2.1.8 4.2 2.9 4.8l2 .6-1 3.5c-.3 1 .3 2.1 1.3 2.4l.6.2c1 .3 2.1-.3 2.4-1.3l1-3.5 8.9 2.7 1.2 4.1c.3 1 1.4 1.6 2.4 1.3l.6-.2c1-.3 1.6-1.4 1.3-2.4l-1.2-4.1 2-.6c2.1-.6 3.4-2.8 2.8-4.9l-3.2-11c-.3-.8-1-1.4-1.8-1.6z" />
                    </svg>
                    {canNativeShare ? "Warp" : "Share to Warpcast"}
                  </button>
                </div>

                {/* Copy button - always available */}
                <button
                  onClick={() => {
                    shareToPlatform("copy", shareText);
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-white font-medium py-3 px-4 rounded-xl transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy Text
                </button>

                <button
                  onClick={onClose}
                  className="w-full mt-2 text-white/50 hover:text-white/80 py-2 transition-colors font-medium"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
