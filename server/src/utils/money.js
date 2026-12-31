export function pesosToCentavos(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;

  const text = String(value).trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)) return null;

  const [pesos, decimal = ""] = text.split(".");
  const centavos = Number(pesos) * 100 + Number(decimal.padEnd(2, "0"));
  if (!Number.isSafeInteger(centavos) || centavos < 0) return null;
  return centavos;
}

export function centavosToPesos(value) {
  return (value / 100).toFixed(2);
}
