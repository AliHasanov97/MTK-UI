import Image from "next/image";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { VIDEO_DURATION, VIDEO_POSTER } from "../video";
import { getContent } from "../content";

export async function VideoFeature() {
  const locale = await getLocale();
  const c = getContent(locale).video;

  return (
    <Link className="c-video-feature" href="/presentation">
      <div className="c-video-feature-copy">
        <span className="c-video-feature-eyebrow">
          {c.featureEyebrow} · {VIDEO_DURATION}
        </span>
        <h2>{c.featureTitle}</h2>
        <p>{c.featureText}</p>
        <span className="c-video-feature-cta">
          {c.featureCta}
          <span aria-hidden="true">→</span>
        </span>
      </div>

      <div className="c-video-feature-media" aria-hidden="true">
        <Image
          src={VIDEO_POSTER}
          alt=""
          fill
          sizes="(max-width: 820px) 100vw, 420px"
        />
        <span className="c-video-feature-play">▶</span>
        <span className="c-video-feature-time">{VIDEO_DURATION}</span>
      </div>
    </Link>
  );
}
