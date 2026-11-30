import Image from 'next/image';

export default function Loading() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#060608] p-6 select-none">
      <div className="relative w-32 h-32 flex items-center justify-center">
        {/* Outer Spinning RPM Ring */}
        <div className="absolute inset-0 rounded-full border-4 border-white/10" />
        <div className="absolute inset-0 rounded-full border-4 border-t-ssr-red border-r-cyan-400 border-b-transparent border-l-transparent animate-spin" />

        {/* Inner Logo & Speed Readout */}
        <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-ssr-red/60 shadow-[0_0_25px_rgba(227,30,36,0.5)]">
          <Image
            src="/assets/logo.jpg"
            alt="SSR Loading"
            fill
            className="object-cover"
            priority
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col items-center gap-1 font-mono">
        <span className="text-xs font-black tracking-[0.25em] text-white uppercase animate-pulse">
          SOUTHERN <span className="text-ssr-red">SUPER RIDERS</span>
        </span>
        <span className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">
          ENGAGING TELEMETRY...
        </span>
      </div>
    </div>
  );
}
