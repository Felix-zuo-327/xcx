export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function currentMonth() {
  return today().slice(0, 7)
}

export function formatDateLabel(date: string) {
  const [year, month, day] = date.split('-')
  return `${year}年${Number(month)}月${Number(day)}日`
}
