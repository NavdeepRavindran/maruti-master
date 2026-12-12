/**
 * General Email Validator
 * Validates standard email addresses across all valid domains (gmail.com, yahoo.com,
 * outlook.com, custom/corporate domains, etc.) and offers typo suggestions for common mistakes.
 */

export interface EmailValidationResult {
  isValid: boolean;
  error?: string;
  suggestion?: string;
}

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmil.com": "gmail.com",
  "gmeil.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
};

export function validateEmail(emailInput?: string | null): EmailValidationResult {
  if (!emailInput || !emailInput.trim()) {
    return { isValid: false, error: "Email address is required." };
  }

  const email = emailInput.trim().toLowerCase();

  // 1. Whitespace check
  if (/\s/.test(email)) {
    return { isValid: false, error: "Email address cannot contain spaces." };
  }

  // 2. Exactly one @ symbol
  const atParts = email.split("@");
  if (atParts.length !== 2) {
    return {
      isValid: false,
      error:
        atParts.length === 1
          ? "Email is missing '@' symbol (e.g. name@example.com)."
          : "Email cannot contain multiple '@' symbols.",
    };
  }

  const [localPart, domainPart] = atParts;

  // 3. Local part validation
  if (!localPart) {
    return { isValid: false, error: "Email username (before @) cannot be empty." };
  }

  if (localPart.startsWith(".") || localPart.endsWith(".")) {
    return { isValid: false, error: "Email username cannot start or end with a period." };
  }

  if (localPart.includes("..")) {
    return { isValid: false, error: "Email username cannot contain consecutive dots (..)." };
  }

  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(localPart)) {
    return {
      isValid: false,
      error: "Email username contains invalid characters.",
    };
  }

  // 4. Domain validation
  if (!domainPart || !domainPart.includes(".")) {
    return {
      isValid: false,
      error: "Please enter a valid email domain (e.g. @gmail.com, @yahoo.com).",
    };
  }

  if (domainPart.startsWith(".") || domainPart.endsWith(".") || domainPart.includes("..")) {
    return { isValid: false, error: "Invalid email domain format." };
  }

  if (DOMAIN_TYPOS[domainPart]) {
    const fixed = DOMAIN_TYPOS[domainPart];
    return {
      isValid: false,
      error: `Spelling typo in '@${domainPart}'. Did you mean '@${fixed}'?`,
      suggestion: `${localPart}@${fixed}`,
    };
  }

  const domainLabels = domainPart.split(".");
  const tld = domainLabels[domainLabels.length - 1];
  if (
    domainLabels.some((lbl) => !lbl || !/^[a-z0-9-]+$/.test(lbl) || lbl.startsWith("-") || lbl.endsWith("-")) ||
    !/^[a-z]{2,}$/.test(tld)
  ) {
    return { isValid: false, error: "Please enter a valid email domain." };
  }

  return { isValid: true };
}

export function isValidEmail(email?: string | null): boolean {
  return validateEmail(email).isValid;
}

export function getEmailError(email?: string | null): string | null {
  const res = validateEmail(email);
  return res.isValid ? null : res.error || "Invalid email address";
}
