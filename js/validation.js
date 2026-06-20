/* ============================================================
   validation.js — Pure client-side validation helpers
   ------------------------------------------------------------
   Each validator returns { valid: boolean, message: string }.
   Also includes an image compression helper that converts an
   uploaded file into a small Base64 data URI (Browser APIs:
   FileReader + Canvas) so Firestore documents stay under 1MB.
   ============================================================ */

/* ---------- Field validators ---------- */

export function isRequired(value, label = "This field") {
  const ok = value != null && String(value).trim().length > 0;
  return { valid: ok, message: ok ? "" : `${label} is required.` };
}

export function isEmail(value) {
  const v = String(value).trim();
  if (!v) return { valid: false, message: "Email is required." };
  // Practical email pattern — good enough for client-side checks.
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return re.test(v)
    ? { valid: true, message: "" }
    : { valid: false, message: "Enter a valid email address." };
}

export function maxLen(value, limit, label = "This field") {
  const len = String(value).trim().length;
  return len <= limit
    ? { valid: true, message: "" }
    : { valid: false, message: `${label} must be ${limit} characters or fewer.` };
}

export function minLen(value, limit, label = "This field") {
  const len = String(value).trim().length;
  return len >= limit
    ? { valid: true, message: "" }
    : { valid: false, message: `${label} must be at least ${limit} characters.` };
}

export function notFutureDate(value, label = "Date") {
  if (!value) return { valid: false, message: `${label} is required.` };
  const picked = new Date(value);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return picked <= today
    ? { valid: true, message: "" }
    : { valid: false, message: `${label} cannot be in the future.` };
}

/* ---------- Image compression (FileReader + Canvas) ---------- */

const MAX_DIMENSION = 800;   // longest edge in px
const JPEG_QUALITY = 0.72;
const MAX_FILE_MB = 8;       // reject absurdly large originals

export function validateImageFile(file) {
  if (!file) return { valid: true, message: "" }; // optional field
  if (!file.type.startsWith("image/")) {
    return { valid: false, message: "Please choose an image file." };
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return { valid: false, message: `Image must be smaller than ${MAX_FILE_MB} MB.` };
  }
  return { valid: true, message: "" };
}

/**
 * Reads an image File, scales it down, and returns a compressed
 * Base64 JPEG data URI. Resolves to "" if no file is given.
 */
export function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not load the image."));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > MAX_DIMENSION) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else if (height > MAX_DIMENSION) {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
