import { createHash, timingSafeEqual } from "crypto";

// SHA-256 digest of the host passcode (stored as a one-way hash rather than plaintext)
const HOST_PASSCODE_SHA256 =
  "fcb1030a56a4b53d7297a4f8ee3088adf3b5b0771bc9490bdb64d2ec25d1e158";

export function verifyHostPasscode(candidate: string | null | undefined): boolean {
  if (!candidate) {
    return false;
  }

  const candidateHash = createHash("sha256")
    .update(String(candidate).trim(), "utf8")
    .digest("hex");

  const expectedBuffer = Buffer.from(HOST_PASSCODE_SHA256, "utf8");
  const candidateBuffer = Buffer.from(candidateHash, "utf8");

  if (expectedBuffer.length !== candidateBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, candidateBuffer);
}

export function isAuthorizedHostRequest(request: Request): boolean {
  const headerCode = request.headers.get("x-host-passcode");
  if (verifyHostPasscode(headerCode)) {
    return true;
  }

  const { searchParams } = new URL(request.url);
  const queryCode = searchParams.get("code");
  return verifyHostPasscode(queryCode);
}
