// Turns an uploaded programme.json into the shape hydrateProgramme loads.
// Workouts keep the file's day_of_week when every one has a distinct weekday,
// otherwise they are spread over the week. Every other day is a recovery day.
const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

// Which WEEK_DAYS indexes to train on, by number of workouts
const SPREAD: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any

export function parseProgrammeJson(text: string, daysPerWeek: number) {
  let file: Json
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error('programme.json is not valid JSON.')
  }

  const root = file?.programme ?? file
  if (!Array.isArray(root?.phases) || root.phases.length === 0) {
    throw new Error('programme.json needs at least one phase.')
  }

  const phases = root.phases.map((phase: Json, p: number) => {
    const days: Json[] = phase?.weeks?.[0]?.days ?? []
    const sessions = days.filter(
      (d) => (d?.exercises?.length ?? 0) + (d?.conditioning?.length ?? 0) > 0
    )
    if (sessions.length !== daysPerWeek) {
      throw new Error(
        `Phase ${p + 1} has ${sessions.length} workouts, but you chose ${daysPerWeek} days per week.`
      )
    }
    for (const day of sessions) {
      for (const ex of day.exercises ?? []) {
        if (!ex?.exercise_name || !Array.isArray(ex.sets) || ex.sets.length === 0) {
          throw new Error(`Phase ${p + 1}: every exercise needs an exercise_name and a sets list.`)
        }
      }
    }

    const named = sessions.map((d) => String(d.day_of_week ?? '').toLowerCase())
    const useNamed =
      named.every((d) => WEEK_DAYS.includes(d)) && new Set(named).size === named.length
    const workoutDays = useNamed
      ? named
      : WEEK_DAYS.filter((_, i) => SPREAD[daysPerWeek]?.includes(i))

    let next = 0
    const week = WEEK_DAYS.map((weekday) => {
      const session = useNamed
        ? sessions[named.indexOf(weekday)]
        : workoutDays.includes(weekday)
          ? sessions[next++]
          : undefined
      return session
        ? { day_type: 'strength', ...session, day_of_week: weekday }
        : { day_of_week: weekday, day_type: 'rest', title: 'Recovery' }
    })
    return { ...phase, weeks_count: phase.weeks_count ?? 4, weeks: [{ days: week }] }
  })

  return { programme: { ...root, phases } }
}
