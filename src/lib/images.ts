// Brand imagery. Self-hosted files live in /public/images/brand (Unsplash
// licence) so they can't disappear; most of the original z-cdn.chatglm.cn
// links now return 404.

export const images = {
  hero:   [
    "/images/brand/red-gown-twirl.jpg",
    "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/23c94288ae47.jpg",
    "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/16618dc84c57.jpg",
  ],
  editorial:   [
    "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/fa72a08d55a5.jpg",
    "/images/brand/blush-ruffle-dress.jpg",
  ],
  products: {
    slipDresses:     [
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/539fae62859c.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/fd44570dd438.jpeg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/c340e7d960d0.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/1b496c415338.jpg",
    ],
    midiDresses:     [
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/ad156a5ea48b.webp",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e1b999d72800.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/9fafbfe9db67.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/bd4ff4324db0.jpg",
    ],
    evening:     [
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/6683cdf2c945.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/462e8c5f8013.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e04fff0b7bde.jpg",
    ],
    basics:     [
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/05b0e81e385b.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/2e99d4a8b72f.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e17cb5d7ce07.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/0bf84617e4e4.jpg",
    ],
    bottoms:     [
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/274fe897b6dc.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/8372c43f2c47.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/226bc6e7f133.jpg",
    ],
    accessories:     [
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/a5a4b3babb7b.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e1183ce16b25.jpg",
      "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/359b301ef889.jpg",
    ],
  },
  lifestyle:   [
    "/images/brand/plum-evening-dress.jpg",
    "/images/brand/atelier-knitwear-rail.jpg",
  ],
  lookbook:   [
    "/images/brand/floral-wrap-dress.jpg",
    "/images/brand/linen-rail.jpg",
    "/images/brand/blush-ruffle-dress.jpg",
  ],
} as const;

export type ImageLibrary = typeof images;
