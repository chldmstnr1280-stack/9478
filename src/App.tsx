import { useCallback, useState } from 'react';
import { ArtDefs, CornerDecor, LightMotes } from './components/Art';
import { useRoute } from './components/ui';
import { StoreProvider, useStore, type AddResult } from './lib/store';
import { Onboarding } from './screens/Onboarding';
import { Home, type SavedFlash } from './screens/Home';
import { Compose } from './screens/Compose';
import { Hatch } from './screens/Hatch';
import { Echo } from './screens/Echo';
import { Archive } from './screens/Archive';
import { HardDay } from './screens/HardDay';
import { Settings } from './screens/Settings';
import { DevPanel, devEnabled } from './screens/DevPanel';

function Screens() {
  const { state, update } = useStore();
  const [route, go, back] = useRoute();
  const [flash, setFlash] = useState<SavedFlash | null>(null);
  const clearFlash = useCallback(() => setFlash(null), []);

  if (!state.onboardingCompleted) {
    return (
      <Onboarding
        onStart={() => {
          update({ onboardingCompleted: true });
          go('compose', true);
        }}
      />
    );
  }

  if (state.petStage === 'hatching') return <Hatch onDone={() => go('home', true)} />;

  const onSaved = (r: AddResult) => {
    if (state.petStage === 'bird') {
      go(`echo/${r.entry.id}`, true);
    } else {
      setFlash({ grew: r.grew, stage: r.stage });
      go('home', true);
    }
  };

  switch (route.name) {
    case 'compose':
      return <Compose onBack={back} onSaved={onSaved} />;
    case 'archive':
      return <Archive onBack={back} />;
    case 'settings':
      return <Settings onBack={back} />;
    case 'hardday':
      return <HardDay onBack={back} />;
    case 'echo':
      return <Echo id={route.id} onHome={() => go('home', true)} />;
    default:
      return <Home flash={flash} clearFlash={clearFlash} go={go} />;
  }
}

export function App() {
  const [dev] = useState(devEnabled);
  return (
    <StoreProvider>
      <ArtDefs />
      <div className="paper" aria-hidden="true" />
      <div className="bokeh" aria-hidden="true" />
      <LightMotes />
      <div className="app">
        <CornerDecor />
        <Screens />
      </div>
      {dev && <DevPanel />}
    </StoreProvider>
  );
}

