export const MAX_INVITES_AT_ONCE = 10;
const GMAIL = /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/;

export function normalizeGmail(email) {
  const [local, domain] = email.trim().toLowerCase().split("@");
  if (!domain) return email.trim().toLowerCase();
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.split("+")[0].replace(/\./g, "")}@gmail.com`;
  }
  return `${local}@${domain}`;
}

export function parseGmailList(text) {
  const valid = [];
  const invalid = [];
  const seen = new Set();
  text
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .forEach((address) => {
      if (!GMAIL.test(address)) {
        invalid.push(address);
        return;
      }
      const key = normalizeGmail(address);
      if (seen.has(key)) return; 
      seen.add(key);
      valid.push(address);
    });
  return { valid, invalid };
}