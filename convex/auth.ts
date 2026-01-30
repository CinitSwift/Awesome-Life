import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Google],
  callbacks: {
    async redirect({ redirectTo }) {
      const allowedPatterns = [
        /^exp:\/\/[\d.]+:8081$/, // 匹配任意 exp://IP:8081
        /^http:\/\/localhost:\d+$/, // 匹配 localhost 任意端口
      ];

      const isAllowed = allowedPatterns.some((pattern) =>
        pattern.test(redirectTo),
      );

      if (!isAllowed) {
        throw new Error(`Invalid redirectTo URI ${redirectTo}`);
      }
      return redirectTo;
    },
  },
});
