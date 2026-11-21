import { getLocale } from "next-intl/server";
import {
  VIDEO_DURATION_SECONDS,
  VIDEO_POSTER,
  VIDEO_YOUTUBE_ID,
  getVideoMeta,
} from "../video";
import { SiteVideoPlayer } from "./SiteVideoPlayer";

export async function VideoExperience() {
  const locale = await getLocale();
  const meta = getVideoMeta(locale);

  return (
    <div className="c-video-full">
      <div className="c-video-frame c-video-frame-native">
        <SiteVideoPlayer
          youtubeId={VIDEO_YOUTUBE_ID}
          poster={VIDEO_POSTER}
          title={meta.title}
          duration={VIDEO_DURATION_SECONDS}
        />
      </div>
    </div>
  );
}
