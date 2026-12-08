export type IOSVersion = {
  major: number;
  minor: number;
  patch: number;
};

export function getIOSVersion(userAgent: string): IOSVersion | null {
  const isIOSDevice = /iPhone|iPad|iPod/i.test(userAgent)
    || (/Macintosh/i.test(userAgent) && /Mobile\//i.test(userAgent));
  if (!isIOSDevice) return null;

  const osMatch = userAgent.match(/OS (\d+)[._](\d+)(?:[._](\d+))?/i);
  const versionMatch = userAgent.match(/Version\/(\d+)\.(\d+)(?:\.(\d+))?/i);
  const match = osMatch ?? versionMatch;
  if (!match) return null;

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3] ?? 0),
  };
}

export function requiresTextOnlyCompatibility(userAgent: string) {
  const version = getIOSVersion(userAgent);
  if (!version) return false;
  return version.major < 16 || (version.major === 16 && version.minor < 4);
}
