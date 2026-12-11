import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { WorkspaceShell } from './components/WorkspaceShell.tsx';
import { FindIQProvider, useFindIQ } from './lib/store.tsx';

function FindIQRoot() {
  const { showWorkspace } = useFindIQ();
  return showWorkspace ? <WorkspaceShell /> : <LandingPage />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <FindIQProvider>
        <FindIQRoot />
      </FindIQProvider>
    </ErrorBoundary>
  );
}
