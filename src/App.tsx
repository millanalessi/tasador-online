import { Header } from './components/Header';
import { StepProperty } from './components/StepProperty';
import { StepComparables } from './components/StepComparables';
import { StepPricing } from './components/StepPricing';
import { StepOutputs } from './components/StepOutputs';

export default function App() {
  return (
    <div className="min-h-screen bg-arena text-petroleo">
      <Header />
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <StepProperty />
        <StepComparables />
        <StepPricing />
        <StepOutputs />
        <footer className="pb-8 pt-4 text-center text-xs italic text-terracota">
          Porque detrás de cada propiedad hay una historia.
        </footer>
      </main>
    </div>
  );
}
