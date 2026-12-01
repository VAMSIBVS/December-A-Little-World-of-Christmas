import React from 'react';
import { WorldProvider, useWorld } from './store/worldStore';
import { WorldCanvas } from './scene/WorldCanvas';
import { EntryOverlay } from './components/EntryOverlay';
import { HoverLabel } from './components/HoverLabel';
import { HUD } from './components/HUD';
import { WelcomeLetter } from './components/WelcomeLetter';
import { CinematicOverlay } from './components/CinematicOverlay';
import { JustStayHereOverlay } from './components/JustStayHereOverlay';
import { DiscoveryNoteModal } from './components/DiscoveryNoteModal';
import { QuietMomentToast } from './components/QuietMomentToast';
import { PerfOverlay } from './components/PerfOverlay';
import { FireplacePanel } from './components/panels/FireplacePanel';
import { TreeStudioPanel } from './components/panels/TreeStudioPanel';
import { CountdownModal } from './components/panels/CountdownModal';
import { NotesPanel } from './components/panels/NotesPanel';
import { FocusPanel } from './components/panels/FocusPanel';
import { RadioPanel } from './components/panels/RadioPanel';
import { AdventModal } from './components/panels/AdventModal';
import { GiftRevealModal } from './components/panels/GiftRevealModal';
import { SettingsPanel } from './components/panels/SettingsPanel';
import { WishModal } from './components/panels/WishModal';
import { LockedDoorModal } from './components/panels/LockedDoorModal';

const ActivePanelView: React.FC = () => {
  const { activePanel } = useWorld();

  switch (activePanel) {
    case 'fireplace':
      return <FireplacePanel />;
    case 'tree':
      return <TreeStudioPanel />;
    case 'countdown':
      return <CountdownModal />;
    case 'notes':
      return <NotesPanel />;
    case 'focus':
      return <FocusPanel />;
    case 'radio':
      return <RadioPanel />;
    case 'advent':
      return <AdventModal />;
    case 'gift':
      return <GiftRevealModal />;
    case 'settings':
      return <SettingsPanel />;
    case 'wish':
      return <WishModal />;
    case 'lockedDoor':
      return <LockedDoorModal />;
    default:
      return null;
  }
};

const TransitionVeil: React.FC = () => {
  const { transitionFade } = useWorld();
  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 bg-[#050810] transition-opacity duration-300"
      style={{ opacity: transitionFade }}
    />
  );
};

export const App: React.FC = () => {
  return (
    <WorldProvider>
      <main className="relative w-screen h-screen overflow-hidden bg-[#050a14]">
        <WorldCanvas />
        {/* Zero-cost CSS vignette overlay replacing EffectComposer Vignette */}
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(5,10,20,0) 56%, rgba(4,8,16,0.48) 100%)',
          }}
        />
        <EntryOverlay />
        <WelcomeLetter />
        <HoverLabel />
        <HUD />
        <CinematicOverlay />
        <JustStayHereOverlay />
        <QuietMomentToast />
        <DiscoveryNoteModal />
        <PerfOverlay />
        <ActivePanelView />
        <TransitionVeil />
      </main>
    </WorldProvider>
  );
};

export default App;
