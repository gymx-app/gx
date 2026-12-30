import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { useSaveProgramme } from '../../hooks/useSaveProgramme'
import { supabase } from '../../lib/supabase'
import { getISTTodayStr } from '../../utils/dateUtils'
import { colors, radius } from '../../styles/tokens'
import { Button } from '../../components/ui'
import { parseProgrammeJson } from './parseProgrammeJson'

const boxStyle = {
  background: colors.surface2,
  border: `1.5px solid ${colors.border}`,
  borderRadius: radius.input,
  color: colors.text,
}

export default function ProgrammeUpload({ onSaved }: { onSaved: () => void | Promise<void> }) {
  const { user } = useAuth()
  const { save } = useSaveProgramme()
  const [startDate, setStartDate] = useState(getISTTodayStr)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!user || !file) return
    setError(null)
    setSaving(true)
    try {
      const { data: health } = await supabase
        .from('user_health')
        .select('goal, equipment, available_days_per_week')
        .eq('user_id', user.id)
        .maybeSingle()
      const programme = parseProgrammeJson(await file.text(), health?.available_days_per_week ?? 4)
      const { success } = await save({
        programmeJson: programme,
        userId: user.id,
        goal: health?.goal ?? 'general_fitness',
        equipment: health?.equipment ?? 'full_gym',
        startDate,
      })
      if (!success) throw new Error('Could not save your programme. Please try again.')
      await onSaved()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-5 pt-2 pb-8 overflow-y-auto">
      <h1 className="font-['Bebas_Neue'] text-[32px] tracking-[2px] text-text leading-none">
        GENERATE PROGRAMME
      </h1>
      <p className="text-[14px] mt-2 mb-6 text-muted">
        Pick a start date, then add programme.json.
      </p>

      <label className="block mb-6 text-[10px] font-bold tracking-[2px] uppercase text-muted">
        Start date
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="block w-full h-[48px] mt-2 px-[14px] text-[16px] font-normal tracking-normal"
          style={boxStyle}
        />
      </label>

      <label className="block mb-2 text-[10px] font-bold tracking-[2px] uppercase text-muted">
        programme.json
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null)
            setError(null)
          }}
          className="block w-full mt-2 p-3 text-[13px] font-normal normal-case tracking-normal"
          style={boxStyle}
        />
      </label>
      <a
        href={`${import.meta.env.BASE_URL}programme.sample.json`}
        download="programme.json"
        className="text-[12px] font-bold text-accent"
      >
        Download a sample programme.json
      </a>

      {error && (
        <p className="text-[13px] mt-4" style={{ color: colors.error }} role="alert">
          {error}
        </p>
      )}

      <div className="mt-6">
        <Button
          label="Generate Programme"
          onPress={() => void submit()}
          disabled={!startDate || !file}
          loading={saving}
        />
      </div>
    </div>
  )
}
