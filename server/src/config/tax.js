export function getVatRegistered() {
  const setting = process.env.VAT_REGISTERED;
  if (setting === undefined || setting.trim() === "") return false;

  const normalized = setting.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  throw new Error("VAT_REGISTERED must be true or false.");
}
