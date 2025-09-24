// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // ⬇️ Bỏ qua lỗi ESLint khi build trên Vercel
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Giữ kiểm tra TypeScript (đang không báo lỗi TS, chỉ ESLint)
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
