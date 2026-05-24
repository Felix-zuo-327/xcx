export function money(value: number) {
  return `￥${value.toFixed(2)}`
}

export function toNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0
}
