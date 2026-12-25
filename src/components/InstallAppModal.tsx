import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { NinuLogo } from './NinuLogo';

interface InstallAppModalProps {
  onClose: () => void;
  onToast?: (msg: string) => void;
}

export function InstallAppModal({ onClose, onToast }: InstallAppModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleInstall = async () => {
    const accepted = await install();
    if (accepted) {
      onToast?.('NINU installed to your device');
      onClose();
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      onToast?.('App URL copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast?.('Could not copy URL');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install NINU App"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-[#191015] border-t sm:border border-[#F2DFE6] dark:border-[#34212C] rounded-t-3xl sm:rounded-3xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#E8D2DB] dark:bg-[#49303C] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="px-5 py-4 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
          <NinuLogo size="sm" />
          <button
            onClick={onClose}
            aria-label="Close install guide"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6B515C] dark:text-[#CFAEB9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#24161D] dark:text-[#FDF2F6] mb-1">
              Get NINU on your phone
            </h2>
            <p className="text-sm text-[#6B515C] dark:text-[#CFAEB9]">
              Install NINU directly to your home screen for full-screen app launch with no browser bar.
            </p>
          </div>

          {isInstalled ? (
            <div className="p-4 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] border border-[#F2DFE6] dark:border-[#4A2637] flex items-center gap-3">
              <Check className="w-5 h-5 text-[#E83E79] shrink-0" />
              <p className="text-sm font-medium text-[#24161D] dark:text-[#FDF2F6]">
                NINU is already installed and running as an app.
              </p>
            </div>
          ) : isInstallable ? (
            <button
              onClick={() => void handleInstall()}
              className="w-full h-12 rounded-2xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install NINU App Now</span>
            </button>
          ) : (
            <div className="p-4 rounded-2xl bg-[#FFF5F9] dark:bg-[#24161D] border border-[#F2DFE6] dark:border-[#3A2430] space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
                {isIOS ? <Share2 className="w-4 h-4 text-[#E83E79]" /> : <Smartphone className="w-4 h-4 text-[#E83E79]" />}
                <span>{isIOS ? 'Install on iPhone / iPad' : 'Install on Android (Chrome)'}</span>
              </div>
              {isIOS ? (
                <ol className="text-xs text-[#6B515C] dark:text-[#CFAEB9] space-y-1.5 list-decimal list-inside">
                  <li>Open this page in Safari.</li>
                  <li>Tap the Share button in the toolbar.</li>
                  <li>Choose Add to Home Screen, then tap Add.</li>
                </ol>
              ) : (
                <ol className="text-xs text-[#6B515C] dark:text-[#CFAEB9] space-y-1.5 list-decimal list-inside">
                  <li>Open the live NINU link in Chrome on Android.</li>
                  <li>Tap the three-dot menu in the top-right corner.</li>
                  <li>Tap Install app (or Add to Home screen) to launch full-screen.</li>
                </ol>
              )}
            </div>
          )}

          {/* APK Packaging Guide */}
          <div className="pt-4 border-t border-[#F2DFE6] dark:border-[#34212C] space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] mb-1">
                Need a standalone .apk file?
              </h3>
              <p className="text-xs text-[#6B515C] dark:text-[#CFAEB9] leading-relaxed">
                This web preview does not compile binary Android APK files directly. Copy your live NINU URL below and package it into a signed Android APK or Play Store bundle using PWABuilder (pwabuilder.com) — the manifest and icons are already configured.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={appUrl}
                aria-label="NINU app URL"
                className="flex-1 h-10 px-3 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] text-xs text-[#24161D] dark:text-[#FDF2F6] truncate focus:outline-none"
              />
              <button
                onClick={() => void handleCopyUrl()}
                className="h-10 px-3.5 rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
