import { appConfig } from "../../../app.config";

export async function GET() {
  const farcasterManifest = {
    accountAssociation: {
      header: "eyJmaWQiOjEwNjc3NzcsInR5cGUiOiJjdXN0b2R5Iiwia2V5IjoiMHg1Y2Y4M0RDQzRCQzYxMTgyNWUzZDI1MzNBMTE0MDQ0NjczZDcxYjE4In0",
      payload: "eyJkb21haW4iOiJiYXJlaXQtbWluaWFwcC52ZXJjZWwuYXBwIn0",
      signature: "ttm1lXQKaeYN5ayvYUvSQfqAx+9vyoaMKWrw5l1YATAOaj/KWaZBQ2/2Qi/gAamJ3vF3xjZhk10VSodkJ7hSvBw="
    },
    frame: {
      version: appConfig.version,
      name: appConfig.name,
      iconUrl: appConfig.iconUrl,
      splashImageUrl: appConfig.splashImageUrl,
      splashBackgroundColor: appConfig.splashBackgroundColor,
      homeUrl: appConfig.homeUrl
    }
  };

  return Response.json(farcasterManifest);
}
