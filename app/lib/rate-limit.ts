import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

const redis = Redis.fromEnv();

export const siweNonceLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.fixedWindow(30, "5 m"),
  prefix: "rl:siwe:nonce",
  analytics: true,
});

export const siweVerifyIpLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.fixedWindow(20, "5 m"),
  prefix: "rl:siwe:verify:ip",
  analytics: true,
});

export const siweVerifyWalletLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.fixedWindow(10, "5 m"),
  prefix: "rl:siwe:verify:wallet",
  analytics: true,
});
