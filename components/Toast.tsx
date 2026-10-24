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
      iconBox: "bg-red-400 text-black border-2 border-black",
      cardBg: "bg-white",
    },
    warning: {
      icon: AlertTriangle,
      iconBox: "bg-yellow-400 text-black border-2 border-black",
      cardBg: "bg-white",
    },
    success: {
      icon: CheckCircle2,
      iconBox: "bg-emerald-400 text-black border-2 border-black",
      cardBg: "bg-white",
    },
    info: {
      icon: Info,
      iconBox: "bg-cyan-400 text-black border-2 border-black",
      cardBg: "bg-white",
    },
  };

  const config = typeConfig[toast.type] || typeConfig.info;
  const Icon = config.icon;

  return (
    <div
      className={`pointer-events-auto rounded-xl p-3.5 border-2.5 border-black bg-white text-black flex items-start gap-3 transition-all shadow-[4px_4px_0px_#000]`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${config.iconBox}`}>
        <Icon className="w-4 h-4 stroke-[2.5]" />
      </div>
      <div className="flex-1 min-w-0 pr-1 text-left">
        <h4 className="text-[12px] font-black text-black tracking-wider leading-none mb-1 uppercase">
          {toast.title}
        </h4>
        <p className="text-[12px] text-zinc-700 leading-snug font-semibold">
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-black hover:bg-zinc-100 transition p-1 rounded-md border border-black cursor-pointer shadow-[1px_1px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
      >
        <X className="w-3.5 h-3.5 stroke-[2.5]" />
      </button>
    </div>
  );
}
