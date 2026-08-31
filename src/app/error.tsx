"use client";

export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="grid min-h-screen place-items-center bg-[#F4F5F1] p-6 text-center text-[#1C2922]"><div><p className="text-sm font-bold uppercase tracking-[0.18em] text-[#D95B3E]">FitCanvas</p><h1 className="mt-3 text-3xl font-bold">Something needs a refresh</h1><p className="mt-3 max-w-md text-sm leading-6 opacity-65">The page could not be loaded right now. Try again once the development server has finished rebuilding.</p><button onClick={reset} className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-[#1C2922] px-5 text-sm font-bold text-white">Try again</button></div></main>;
}
