"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale } from "next-intl";
import { SiteVideoPlayer } from "./SiteVideoPlayer";
import {
  PROMO_VIDEO_DURATION,
  PROMO_VIDEO_DURATION_SECONDS,
  PROMO_VIDEO_POSTER,
  PROMO_VIDEO_YOUTUBE_ID,
  getVideoMeta,
} from "../video";
import { getContent } from "../content";

export function PromoVideo() {
  const locale = useLocale();
  const c = getContent(locale).video;
  const meta = getVideoMeta(locale);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="c-section">
      <div className="c-wrap">
        {isOpen ? (
          <div className="c-promo-open">
            <div className="c-video-frame c-video-frame-native">
              <SiteVideoPlayer
                youtubeId={PROMO_VIDEO_YOUTUBE_ID}
                poster={PROMO_VIDEO_POSTER}
                title={meta.promoTitle}
                duration={PROMO_VIDEO_DURATION_SECONDS}
                autoPlay
              />
            </div>
          </div>
        ) : (
          <div className="c-video-feature c-promo-card">
            <div className="c-video-feature-copy">
              <span className="c-video-feature-eyebrow">
                {c.promoEyebrow} · {PROMO_VIDEO_DURATION}
              </span>
              <h2>{c.promoTitle}</h2>
              <p>{c.promoText}</p>
              <ul className="c-promo-facts">
                {c.promoFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
              <span className="c-video-feature-cta">
                {c.featureCta}
                <span aria-hidden="true">→</span>
              </span>
            </div>

            <div className="c-video-feature-media" aria-hidden="true">
              <Image
                src={PROMO_VIDEO_POSTER}
                alt=""
                fill
                sizes="(max-width: 820px) 100vw, 420px"
              />
              <span className="c-video-feature-play c-promo-play">▶</span>
              <span className="c-video-feature-time">
                {PROMO_VIDEO_DURATION}
              </span>
            </div>

            <button
              type="button"
              className="c-video-feature-trigger"
              onClick={() => setIsOpen(true)}
              aria-label={c.promoAria}
            />
          </div>
        )}
      </div>
    </section>
  );
}
