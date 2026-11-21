import { getLocale } from "next-intl/server";
import { APK_DOWNLOAD_PATH } from "@/lib/apkRelease";
import { DownloadIcon } from "./icons";
import { ApkVersion } from "./ApkVersion";
import { getContent } from "../content";

/**
 * Landing səhifəsində Android tətbiqi üçün ayrıca bölmə.
 *
 * Yükləmə öz domenimizdən gedir (`/api/apk`) — xarici ünvan görünmür.
 */
export async function AndroidApp() {
  const locale = await getLocale();
  const c = getContent(locale).android;

  return (
    <section className="c-android" id="android">
      <div className="c-wrap">
        <div className="c-android-card">
          <div className="c-android-inner">
            <div className="c-android-copy">
              <span className="c-badge">{c.badge}</span>
              <h2>
                {c.title1}
                <br />
                <span>{c.title2}</span>
              </h2>
              <p>{c.text}</p>
              <div className="c-android-actions">
                <a className="c-btn c-btn-orange" href={APK_DOWNLOAD_PATH} download>
                  <DownloadIcon size={17} />
                  {c.download}
                </a>
                <ApkVersion />
              </div>
              <ul className="c-android-points">
                {c.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="c-android-visual">
              <div className="c-phone">
                <span className="c-phone-key c-phone-key--vol" aria-hidden="true" />
                <span className="c-phone-key c-phone-key--pwr" aria-hidden="true" />
                <div className="c-phone-screen">
                  {/* Real cihazdan götürülmüş ekran görüntüsü (S23) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/app/mtk-app-s23.webp"
                    alt={c.imageAlt}
                    width={760}
                    height={1689}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="c-phone-glare" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
