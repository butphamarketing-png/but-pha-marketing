/** @type {import('next').NextConfig} */
import { buildLocalSeoNextRedirects } from './lib/local-seo-redirects.mjs';

const nextConfig = {
  serverExternalPackages: ["pg", "express"],
  images: {
    // Vercel Image Optimization trả 402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED
    // khi hết hạn mức — serve ảnh gốc trực tiếp để logo/ảnh không gãy.
    // Bật lại (xoá unoptimized) sau khi xử lý billing/quota trên Vercel.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "www.butphamarketing.com" },
      { protocol: "https", hostname: "butphamarketing.com" },
      { protocol: "https", hostname: "ogfiaimloatwttcrwmub.supabase.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async redirects() {
    return [
      ...buildLocalSeoNextRedirects(),
      { source: '/admin', destination: '/adminbp', permanent: true },
      { source: '/cms', destination: '/quanlykhachhang', permanent: false },
      { source: '/cms/', destination: '/quanlykhachhang', permanent: false },
      { source: '/cms/khach-hang', destination: '/quanlykhachhang', permanent: false },
      { source: '/cms/khach-hang/:path*', destination: '/quanlykhachhang', permanent: false },
      { source: '/khachhang', destination: '/quanlykhachhang', permanent: false },
      { source: '/khachhang/:path*', destination: '/quanlykhachhang', permanent: false },
      { source: '/adminbp/khachhang', destination: '/quanlykhachhang', permanent: false },
      { source: '/adminbp/khachhang/:path*', destination: '/quanlykhachhang', permanent: false },
      { source: '/cms/khachhang', destination: '/quanlykhachhang', permanent: false },
      { source: '/cms/khachhang/:path*', destination: '/quanlykhachhang', permanent: false },
      { source: '/cms/cms/:path*', destination: '/cms/:path*', permanent: false },
      {
        source: '/website/thiet-ke-website',
        destination: '/website',
        permanent: true,
      },
      {
        source: '/website/van-hanh',
        destination: '/website/van-hanh-website',
        permanent: true,
      },
      // Phase 1 SEO — intent báo giá / case study hay gõ sai
      { source: '/bao-gia', destination: '/banggia', permanent: true },
      { source: '/bao-gia/:path*', destination: '/banggia', permanent: true },
      { source: '/website/bao-gia', destination: '/banggia', permanent: true },
      { source: '/bang-gia', destination: '/banggia', permanent: true },
      { source: '/case-study', destination: '/du-an', permanent: true },
      { source: '/case-study/:path*', destination: '/du-an/:path*', permanent: true },
      { source: '/casestudy', destination: '/du-an', permanent: true },
      // Phase 3 — gom intent TPHCM / giá địa phương (tránh cannibalize money)
      {
        source: '/blog/bao-gia-thiet-ke-website-tp-hcm',
        destination: '/banggia',
        permanent: true,
      },
      // GSC 404 — bài cũ đã gỡ; 301 về bài sống cùng intent
      {
        source: '/blog/chien-luoc-quang-cao-google-ads-hieu-qua-nhat-cho-nam-2023',
        destination: '/blog/google-ads-la-gi',
        permanent: true,
      },
      {
        source: '/blog/tao-chien-luoc-cham-soc-fanpage-facebook-tang-tuong-tac-tuc-thi',
        destination: '/blog/cham-soc-fanpage',
        permanent: true,
      },
      {
        source: '/blog/chien-luoc-content-marketing-cho-doanh-nghiep-nho-tiet-kiem-ng',
        destination: '/blog/content-marketing-la-gi',
        permanent: true,
      },
      {
        source: '/blog/chien-luoc-content-marketing-cho-doanh-nghiep-nho-tiet-kiem-ngan-sach',
        destination: '/blog/content-marketing-la-gi',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      { source: '/cms', destination: '/cms/index.html' },
      {
        source: '/cms/:path((?!api/|assets/|index.html|tax).*)',
        destination: '/cms/index.html',
      },
    ];
  },
};

export default nextConfig;
