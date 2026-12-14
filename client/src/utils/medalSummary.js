export function getMedalSummary(medals) {
  const medalCounts = medals.reduce(
    (counts, medal) => {
      if (Object.prototype.hasOwnProperty.call(counts, medal.medalType)) {
        counts[medal.medalType] += 1
      }
      return counts
    },
    { Gold: 0, Silver: 0, Bronze: 0 },
  )
  const competitionSummaries = Array.from(
    medals
      .reduce((groups, medal) => {
        const current = groups.get(medal.competitionName) || {
          name: medal.competitionName,
          Gold: 0,
          Silver: 0,
          Bronze: 0,
        }
        if (Object.prototype.hasOwnProperty.call(current, medal.medalType)) {
          current[medal.medalType] += 1
        }
        groups.set(medal.competitionName, current)
        return groups
      }, new Map())
      .values(),
  )

  return { medalCounts, competitionSummaries }
}
