import { describe, expect, it } from "vitest";

import { pickBannerVideoSource } from "./use-banner-video-source";

const sources = { videoSrc: "/v.mp4", videoSrcMobile: "/v-square.mp4", videoSrcHevc: "/v.hevc.mp4" };

describe("pickBannerVideoSource", () => {
  it("no celular usa o quadrado, mesmo onde o HEVC toca", () => {
    expect(pickBannerVideoSource(sources, { isMobile: true, canPlayHevc: true })).toBe("/v-square.mp4");
  });

  it("no desktop usa o HEVC só onde o navegador decodifica", () => {
    expect(pickBannerVideoSource(sources, { isMobile: false, canPlayHevc: true })).toBe("/v.hevc.mp4");
    expect(pickBannerVideoSource(sources, { isMobile: false, canPlayHevc: false })).toBe("/v.mp4");
  });

  it("sem as variantes, cai no vídeo principal", () => {
    const only = { videoSrc: "/v.mp4" };
    expect(pickBannerVideoSource(only, { isMobile: true, canPlayHevc: true })).toBe("/v.mp4");
  });
});
