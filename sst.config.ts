/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "easyslr",
      removal: input?.stage === "production" ? "retain" : "remove",
      home: "aws",
    };
  },
  async run() {
    new sst.aws.Nextjs("MyWeb", {
      environment: {
        DATABASE_URL: process.env.DATABASE_URL!,
        AUTH_SECRET: process.env.AUTH_SECRET!,
        AUTH_URL: "https://d35s270qlgjufl.cloudfront.net",
        AUTH_TRUST_HOST: "true",
        AUTH_DISCORD_ID: process.env.AUTH_DISCORD_ID || "",
        AUTH_DISCORD_SECRET: process.env.AUTH_DISCORD_SECRET || "",
      },
    });
  },
});
