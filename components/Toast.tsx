"use client";
import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  type: "error" | "warning" | "success" | "info";
  title: string;
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export default function ToastContainer({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const typeConfig = {
    error: {
      icon: AlertCircle,
      bg: "bg-red-200 border-black text-black",
      badgeBg: "bg-red-500 text-white",
    },
    warning: {
      icon: AlertTriangle,
      bg: "bg-amber-200 border-black text-black",
      badgeBg: "bg-amber-500 text-black",
    },
    success: {
      icon: CheckCircle2,
      bg: "bg-emerald-200 border-black text-black",
      badgeBg: "bg-emerald-500 text-black",
    },
    info: {
      icon: Info,
      bg: "bg-cyan-200 border-black text-black",
      badgeBg: "bg-cyan-500 text-black",
    },
  };

  const config = typeConfig[toast.type] || typeConfig.info;
  const Icon = config.icon;

  return (
    <div
      className={`pointer-events-auto rounded-xl p-3.5 border-2 border-black shadow-[4px_4px_0px_#000000] flex items-start gap-3 bg-white text-black transition-transform duration-100 ${config.bg}`}
    >
      <div className="w-7 h-7 rounded-lg border-2 border-black flex items-center justify-center shrink-0 mt-0.5 bg-white text-black shadow-[1.5px_1.5px_0px_#000]">
        <Icon className="w-4 h-4 stroke-[2.5]" />
      </div>
      <div className="flex-1 min-w-0 pr-1">
        <h4 className="text-[13px] font-black text-black tracking-tight leading-none mb-1 uppercase">
          {toast.title}
        </h4>
        <p className="text-[12px] text-zinc-900 leading-snug font-semibold">
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-black hover:bg-black/10 transition p-1 rounded-md border border-black/40"
      >
        <X className="w-3.5 h-3.5 stroke-[2.5]" />
      </button>
    </div>
  );
}
