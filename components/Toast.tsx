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
      accent: "#ef4444",
      bg: "bg-red-500/10 border-red-500/30 text-red-700",
      badge: "bg-red-500 text-white",
    },
    warning: {
      icon: AlertTriangle,
      accent: "#f59e0b",
      bg: "bg-amber-500/10 border-amber-500/30 text-amber-700",
      badge: "bg-amber-500 text-white",
    },
    success: {
      icon: CheckCircle2,
      accent: "#10b981",
      bg: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700",
      badge: "bg-emerald-500 text-white",
    },
    info: {
      icon: Info,
      accent: "#3b82f6",
      bg: "bg-blue-500/10 border-blue-500/30 text-blue-700",
      badge: "bg-blue-500 text-white",
    },
  };

  const config = typeConfig[toast.type] || typeConfig.info;
  const Icon = config.icon;

  return (
    <div
      className={`pointer-events-auto rounded-2xl p-3.5 backdrop-blur-2xl border shadow-xl flex items-start gap-3 transition-all duration-300 animate-in slide-in-from-top-3 fade-in ${config.bg} bg-white/90`}
      style={{
        boxShadow: `0 10px 25px -5px ${config.accent}25, 0 4px 6px -2px rgba(0, 0, 0, 0.05)`,
      }}
    >
      <div
        className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
        style={{ backgroundColor: `${config.accent}20`, color: config.accent }}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0 pr-1">
        <h4 className="text-[12px] font-bold text-gray-900 tracking-tight leading-none mb-1">
          {toast.title}
        </h4>
        <p className="text-[11px] text-gray-600 leading-snug font-medium">
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-gray-400 hover:text-gray-700 transition p-1 rounded-lg hover:bg-black/5"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
