import React from 'react';

interface OverlayProps {
  onStart: () => void;
}

const Overlay: React.FC<OverlayProps> = ({ onStart }) => {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 text-center p-6">
      <div className="max-w-2xl w-full border border-stone-600 p-12 rounded-sm bg-stone-900/50 backdrop-blur-md">
        <h1 className="text-4xl md:text-6xl font-serif text-amber-100 mb-4 tracking-widest">
          韩熙载夜宴图
        </h1>
        <h2 className="text-xl md:text-2xl text-stone-400 mb-8 font-light italic">
          The Night Revels of Han Xizai — Interactive Audio
        </h2>
        
        <div className="space-y-4 text-stone-300 mb-10 text-sm md:text-base leading-relaxed">
          <p>This experience uses your camera and hand gestures to play instruments within the painting.</p>
          <ul className="list-none space-y-2 text-amber-200/80">
            <li><span className="font-bold text-amber-500">Left Side:</span> Pluck the Pipa with your right hand.</li>
            <li><span className="font-bold text-amber-500">Center:</span> Play the Flute with your left hand (move up/down for pitch).</li>
            <li><span className="font-bold text-amber-500">Right Side:</span> Strike the Drum with a downward motion.</li>
          </ul>
        </div>

        <button
          onClick={onStart}
          className="group relative px-8 py-3 bg-transparent overflow-hidden rounded-sm transition-all hover:bg-amber-900/30"
        >
          <div className="absolute inset-0 w-full h-full border border-amber-600 group-hover:border-amber-400 transition-colors"></div>
          <span className="relative text-amber-500 group-hover:text-amber-200 font-serif tracking-widest uppercase text-lg">
            Enter the Revels
          </span>
        </button>
        
        <p className="mt-6 text-xs text-stone-600">
          Requires Camera & Audio permissions. Computed locally via MediaPipe & Tone.js.
        </p>
      </div>
    </div>
  );
};

export default Overlay;