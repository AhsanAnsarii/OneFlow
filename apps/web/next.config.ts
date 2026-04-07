import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@oneflow/core', '@oneflow/db'],
};

export default nextConfig;
