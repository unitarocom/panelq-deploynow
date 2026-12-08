import { networkInterfaces } from "node:os";

function isPrivateLanAddress(address: string) {
  if (address.startsWith("10.") || address.startsWith("192.168.")) return true;
  const match = /^172\.(\d+)\./.exec(address);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const requestOrigin = requestUrl.origin;
  if (process.env.NODE_ENV === "production") {
    return Response.json({ preferredOrigin: requestOrigin, origins: [requestOrigin] });
  }

  const port = requestUrl.port || "3000";
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter((network) => network?.family === "IPv4" && !network.internal)
    .map((network) => network?.address)
    .filter((address): address is string => Boolean(address));
  const sortedAddresses = [...new Set(addresses)].sort((left, right) =>
    Number(isPrivateLanAddress(right)) - Number(isPrivateLanAddress(left)),
  );
  const origins = sortedAddresses.map((address) => `http://${address}:${port}`);

  return Response.json(
    {
      preferredOrigin: origins[0] ?? requestOrigin,
      origins: origins.length ? origins : [requestOrigin],
    },
    { headers: { "cache-control": "no-store" } },
  );
}
