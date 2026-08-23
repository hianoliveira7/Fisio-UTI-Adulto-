import React from 'react';
import VentilatorAppView from '../src/components/VentilatorAppView';
import { ThemeProvider } from '../src/context/ThemeContext';

interface VMSimulatorViewProps {
  onBack: () => void;
}

export const VMSimulatorView: React.FC<VMSimulatorViewProps> = ({ onBack }) => {
  return (
    <ThemeProvider>
      <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col">
        <VentilatorAppView onBack={onBack} />
      </div>
    </ThemeProvider>
  );
};

export default VMSimulatorView;
