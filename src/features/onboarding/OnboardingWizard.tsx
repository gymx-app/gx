import { useCallback, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { supabase } from '../../lib/supabase'
import { colors } from '../../styles/tokens'
import { useWizardState } from './useWizardState'
import ProgrammeUpload from '../programme/ProgrammeUpload'
import { Screen1Hook } from './screens/Screen1Hook'
import { Screen2Identity } from './screens/Screen2Identity'
import { Screen3BodyBaseline } from './screens/Screen3BodyBaseline'
import { Screen4Capability } from './screens/Screen4Capability'
import { Screen5Commitment } from './screens/Screen5Commitment'
import { Screen7Logistics } from './screens/Screen7Logistics'
import { Screen9Constraints } from './screens/Screen9Constraints'

const TOTAL_STEPS = 8

export default function OnboardingWizard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const {
    wizardState,
    loadingInitial,
    setField,
    setInbodyData,
    overrideInbodyField,
    advanceStep,
    goToStep,
    markStepSaved,
  } = useWizardState()

  const appliedStepParamRef = useRef(false)

  // Backward-compat entry point for the old "goal-only" gate redirect.
  useEffect(() => {
    if (appliedStepParamRef.current || loadingInitial) return
    appliedStepParamRef.current = true
    const stepParam = searchParams.get('step')
    const mode = searchParams.get('mode')
    if (mode === 'complete') goToStep(5)
    else if (stepParam) {
      const n = parseInt(stepParam, 10)
      if (n >= 1 && n <= TOTAL_STEPS) goToStep(n)
    }
  }, [loadingInitial, searchParams, goToStep])

  const handleSaved = useCallback(
    (step: number) => {
      markStepSaved(step)
      advanceStep()
    },
    [markStepSaved, advanceStep]
  )

  const handleUploaded = useCallback(async () => {
    if (!user) return
    const { error } = await supabase
      .from('user_profiles')
      .update({ onboarding_completed: true })
      .eq('user_id', user.id)
    if (error) throw new Error('Saved your programme, but not your progress. Please try again.')
    void navigate('/', { replace: true })
  }, [user, navigate])

  const handlePregnancySaved = useCallback(() => {
    void navigate('/', { replace: true })
  }, [navigate])

  const handleBack = useCallback(() => {
    goToStep(wizardState.current_step - 1)
  }, [wizardState.current_step, goToStep])

  if (!user || loadingInitial) {
    return (
      <div
        className="flex items-center justify-center"
        style={{ background: colors.bg, height: '100dvh' }}
      >
        <Loader2 size={28} color={colors.accent} className="animate-spin" />
      </div>
    )
  }

  const step = wizardState.current_step

  return (
    <div className="flex flex-col" style={{ background: colors.bg, height: '100dvh' }}>
      {step > 1 && (
        <div className="px-4 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-3 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="font-['Bebas_Neue'] text-[18px] tracking-[2px] text-text">
              G<span style={{ color: colors.accent }}>x</span>
            </span>
            <span className="text-[12px] font-['DM_Sans']" style={{ color: colors.muted }}>
              Step {step} of {TOTAL_STEPS}
            </span>
          </div>

          <button
            onClick={handleBack}
            className="flex items-center gap-1 mb-3 active:opacity-60"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <ChevronLeft size={18} color={colors.muted} />
            <span className="text-[13px] font-['DM_Sans']" style={{ color: colors.muted }}>
              Back
            </span>
          </button>

          <div className="h-[2px] rounded-full overflow-hidden bg-surface-3">
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div
        className={`flex-1 overflow-y-auto pb-32 ${step === 1 || step === 8 ? '' : 'px-5 pt-2'}`}
      >
        {step === 1 && <Screen1Hook onContinue={advanceStep} />}
        {step === 2 && (
          <Screen2Identity
            wizardState={wizardState}
            setField={setField}
            userId={user.id}
            onSaved={handleSaved}
          />
        )}
        {step === 3 && (
          <Screen3BodyBaseline
            wizardState={wizardState}
            setField={setField}
            setInbodyData={setInbodyData}
            overrideInbodyField={overrideInbodyField}
            userId={user.id}
            onSaved={handleSaved}
          />
        )}
        {step === 4 && (
          <Screen4Capability
            wizardState={wizardState}
            setField={setField}
            userId={user.id}
            onSaved={handleSaved}
          />
        )}
        {step === 5 && (
          <Screen5Commitment
            wizardState={wizardState}
            setField={setField}
            onContinue={advanceStep}
          />
        )}
        {step === 6 && (
          <Screen7Logistics
            wizardState={wizardState}
            setField={setField}
            onContinue={advanceStep}
          />
        )}
        {step === 7 && (
          <Screen9Constraints
            wizardState={wizardState}
            setField={setField}
            userId={user.id}
            onSaved={handleSaved}
            onPregnancySaved={handlePregnancySaved}
          />
        )}
        {step === 8 && <ProgrammeUpload onSaved={handleUploaded} />}
      </div>
    </div>
  )
}
