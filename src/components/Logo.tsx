import React from 'react';

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-center gap-2">
        {/* Colorful drops icon */}
        <div className="flex -space-x-1">
          <div className="w-4 h-4 rounded-full rounded-tr-none bg-[#00A3E0] rotate-45 transform" />
          <div className="w-4 h-4 rounded-full rounded-tr-none bg-[#E2007A] rotate-45 transform" />
          <div className="w-4 h-4 rounded-full rounded-tr-none bg-[#FFED00] rotate-45 transform" />
        </div>
        <h1 className="text-3xl font-light tracking-tight text-slate-900">
          Imprim<span className="font-semibold text-slate-900">éo</span>
        </h1>
      </div>
      <span className="text-[10px] text-slate-500 tracking-[0.2em] uppercase pl-8 -mt-1">
        ... a better way to print
      </span>
    </div>
  );
}
