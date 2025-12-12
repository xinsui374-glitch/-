import React, { useState } from 'react';
import SceneController from './components/SceneController';
import Overlay from './components/Overlay';
import { InstrumentZone } from './types';

const App: React.FC = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [activeInstruments, setActiveInstruments] = useState<InstrumentZone[]>([]);

  const handleStart = () => {
    setHasStarted(true);
  };

  return (
    <div className="relative w-full h-screen bg-black">
      {hasStarted ? (
        <SceneController onActiveInstrumentsChange={setActiveInstruments} />
      ) : (
        <Overlay onStart={handleStart} />
      )}
      
      {/* HUD for active instruments */}
      {hasStarted && (
        <div className="absolute bottom-10 left-0 w-full flex justify-center space-x-8 pointer-events-none">
          <InstrumentLabel 
            label="琵琶 (Pipa)" 
            active={activeInstruments.includes(InstrumentZone.PIPA)} 
          />
          <InstrumentLabel 
            label="笛子 (Flute)" 
            active={activeInstruments.includes(InstrumentZone.FLUTE)} 
          />
          <InstrumentLabel 
            label="大鼓 (Drum)" 
            active={activeInstruments.includes(InstrumentZone.DRUM)} 
          />
        </div>
      )}
    </div>
  );
};

const InstrumentLabel: React.FC<{ label: string; active: boolean }> = ({ label, active }) => (
  <div className={`transition-all duration-300 px-4 py-2 rounded border ${
    active 
      ? 'bg-amber-900/50 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.5)]' 
      : 'bg-black/30 border-white/10 text-gray-500'
  }`}>
    <span className="font-serif tracking-widest text-sm uppercase">{label}</span>
  </div>
);

export default App;