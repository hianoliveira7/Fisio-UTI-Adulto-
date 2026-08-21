import React from 'react';
import VentilatorAppView from '../src/components/VentilatorAppView';

interface VMSimulatorViewProps {
  onBack: () => void;
}

export const VMSimulatorView: React.FC<VMSimulatorViewProps> = ({ onBack }) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col">
      <VentilatorAppView onBack={onBack} />
    </div>
  );
};

export default VMSimulatorView;
