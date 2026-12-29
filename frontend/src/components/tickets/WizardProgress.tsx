import { Check } from 'lucide-react';

interface WizardProgressProps {
  steps: string[];
  currentStep: number; // 1-indexed
}

export function WizardProgress({ steps, currentStep }: WizardProgressProps) {
  return (
    <nav aria-label="Tahap pengajuan" className="w-full">
      <p className="text-xs font-semibold text-[#0F3D6E] mb-2 sm:hidden tabular">
        Langkah {currentStep} dari {steps.length}: {steps[currentStep - 1]}
      </p>

      <ol className="flex items-center gap-2 sm:gap-3">
        {steps.map((label, idx) => {
          const stepNum = idx + 1;
          const isDone = stepNum < currentStep;
          const isActive = stepNum === currentStep;
          return (
            <li key={label} className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 tabular transition-colors ${
                    isDone
                      ? 'bg-[#047857] text-white'
                      : isActive
                        ? 'bg-[#0F3D6E] text-white ring-4 ring-[#EAF1F8]'
                        : 'bg-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : stepNum}
                </span>
                <span
                  className={`hidden sm:inline text-xs font-semibold truncate ${
                    isActive ? 'text-[#0F3D6E]' : isDone ? 'text-[#047857]' : 'text-[#64748B]'
                  }`}
                >
                  {label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`h-0.5 flex-1 rounded-full ${
                    isDone ? 'bg-[#047857]' : 'bg-[#DCE1E7]'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

